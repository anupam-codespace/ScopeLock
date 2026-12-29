/**
 * Server-only Sarvam AI HTTP client.
 * Uses the officially documented `api-subscription-key` header and NEVER exposes,
 * logs, or returns SARVAM_API_KEY.
 */
export const SARVAM_BASE_URL = "https://api.sarvam.ai";

export class SarvamConfigError extends Error {
  constructor(message = "Sarvam AI is not configured on the server (missing SARVAM_API_KEY).") {
    super(message);
    this.name = "SarvamConfigError";
  }
}

export class SarvamApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "SarvamApiError";
    this.status = status;
  }
}

export function getSarvamApiKey(): string {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) {
    throw new SarvamConfigError();
  }
  return key;
}

export function isSarvamConfigured(): boolean {
  return Boolean(process.env.SARVAM_API_KEY?.trim());
}

interface FetchOptions {
  timeoutMs?: number;
  maxRetries?: number;
}

/**
 * Bounded retry wrapper for transient 429 / 5xx responses.
 * Never logs request headers or credential values.
 */
export async function sarvamFetch(
  path: string,
  init: RequestInit,
  options: FetchOptions = {}
): Promise<Response> {
  const apiKey = getSarvamApiKey();
  const timeoutMs = options.timeoutMs ?? 45_000;
  const maxRetries = options.maxRetries ?? 2;

  const headers = new Headers(init.headers);
  headers.set("api-subscription-key", apiKey);

  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(`${SARVAM_BASE_URL}${path}`, {
        ...init,
        headers,
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });

      if (response.ok) return response;

      if ((response.status === 429 || response.status >= 500) && attempt < maxRetries) {
        const waitMs = 600 * Math.pow(2, attempt);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }

      const safeText = await response.text().catch(() => "");
      const sanitized = safeText.replace(/sk_[A-Za-z0-9_-]+/g, "[REDACTED]").slice(0, 260);
      throw new SarvamApiError(
        response.status,
        `Sarvam API returned HTTP ${response.status}${sanitized ? `: ${sanitized}` : ""}`
      );
    } catch (err) {
      if (err instanceof SarvamApiError) throw err;
      lastError = err;
      if (attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 500 * Math.pow(2, attempt)));
        continue;
      }
    }
  }

  throw new SarvamApiError(
    504,
    lastError instanceof Error && lastError.name === "TimeoutError"
      ? "Sarvam AI request timed out. Please try again."
      : "Could not reach Sarvam AI right now."
  );
}
