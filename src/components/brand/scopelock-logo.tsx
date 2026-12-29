import { cn } from "@/lib/utils";

export function ScopeLockLogo({
  tone = "light",
  showTagline = false,
  compact = false,
  className,
}: {
  tone?: "light" | "dark";
  showTagline?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={compact ? 28 : 34}
        height={compact ? 28 : 34}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M18 2.5L31.5 10.2V25.8L18 33.5L4.5 25.8V10.2L18 2.5Z"
          fill="#6C63FF"
        />
        <path
          d="M18 5.2L29.1 11.6V24.4L18 30.8L6.9 24.4V11.6L18 5.2Z"
          fill="#554CE0"
        />
        <path
          d="M22.8 13.2C21.8 11.8 20.1 11.2 18 11.2C14.9 11.2 12.9 12.7 12.9 14.9C12.9 17.3 15.1 18.1 18 18.6C20.9 19.1 22.9 19.8 22.9 21.8C22.9 23.9 20.9 25.2 17.9 25.2C15.5 25.2 13.6 24.4 12.5 22.8"
          stroke="#FFFFFF"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <div className="flex flex-col leading-tight">
          <span
            className={cn(
              "text-[17px] font-bold tracking-tight",
              tone === "dark" ? "text-white" : "text-navy"
            )}
          >
            ScopeLock
          </span>
          {showTagline && (
            <span
              className={cn(
                "text-[11px] leading-tight",
                tone === "dark" ? "text-navy-muted" : "text-ink-muted"
              )}
            >
              Shared creative clarity
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export type IllustrationMotif =
  | "welcome"
  | "empty_projects"
  | "empty_invites"
  | "baseline_seal"
  | "archive_folder"
  | "auth_desk";

/**
 * Cohesive palette-locked editorial spot illustrations.
 * Strictly uses approved ScopeLock colors: #182B4D, #6C63FF, #EEECFF, #F4F2ED, #E7F6EE.
 */
export function EditorialSpot({
  motif,
  className,
}: {
  motif: IllustrationMotif;
  className?: string;
}) {
  if (motif === "welcome") {
    return (
      <svg
        viewBox="0 0 260 156"
        fill="none"
        aria-hidden="true"
        className={cn("w-full max-w-[260px] h-auto", className)}
      >
        <rect x="20" y="22" width="160" height="106" rx="14" fill="#FFFFFF" stroke="#E3DFD6" strokeWidth="1.5" />
        <rect x="34" y="38" width="66" height="8" rx="4" fill="#182B4D" opacity="0.9" />
        <rect x="34" y="54" width="112" height="5" rx="2.5" fill="#CBC5B8" />
        <rect x="34" y="65" width="92" height="5" rx="2.5" fill="#E3DFD6" />
        <rect x="34" y="84" width="44" height="28" rx="6" fill="#EEECFF" />
        <circle cx="56" cy="98" r="7" fill="#6C63FF" opacity="0.85" />
        <rect x="86" y="84" width="78" height="28" rx="6" fill="#F4F2ED" />
        <rect x="96" y="93" width="40" height="4" rx="2" fill="#182B4D" opacity="0.6" />
        <rect x="96" y="101" width="54" height="4" rx="2" fill="#CBC5B8" />
        {/* Floating voice card */}
        <rect x="148" y="68" width="94" height="62" rx="12" fill="#182B4D" />
        <rect x="164" y="92" width="4" height="14" rx="2" fill="#EEECFF" />
        <rect x="172" y="84" width="4" height="30" rx="2" fill="#6C63FF" />
        <rect x="180" y="89" width="4" height="20" rx="2" fill="#FFFFFF" />
        <rect x="188" y="81" width="4" height="36" rx="2" fill="#6C63FF" />
        <rect x="196" y="91" width="4" height="16" rx="2" fill="#EEECFF" />
        <rect x="204" y="95" width="4" height="8" rx="2" fill="#B7C4DC" />
        {/* Shield badge */}
        <circle cx="206" cy="36" r="20" fill="#E7F6EE" stroke="#FFFFFF" strokeWidth="3" />
        <path
          d="M206 26L214 29.5V35.5C214 40.3 210.6 44.3 206 46C201.4 44.3 198 40.3 198 35.5V29.5L206 26Z"
          fill="#1B8F58"
        />
        <path d="M202.8 36L205 38.2L209.6 33.6" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (motif === "empty_projects") {
    return (
      <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className={cn("w-28 h-auto", className)}>
        <circle cx="60" cy="48" r="40" fill="#EEECFF" />
        <rect x="28" y="26" width="64" height="48" rx="10" fill="#FFFFFF" stroke="#182B4D" strokeWidth="1.5" />
        <path d="M28 40H92" stroke="#E3DFD6" strokeWidth="1.5" />
        <rect x="38" y="49" width="26" height="6" rx="3" fill="#6C63FF" />
        <rect x="38" y="60" width="44" height="4" rx="2" fill="#CBC5B8" />
        <circle cx="88" cy="28" r="9" fill="#182B4D" />
        <path d="M88 24V32M84 28H92" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (motif === "empty_invites") {
    return (
      <svg viewBox="0 0 120 96" fill="none" aria-hidden="true" className={cn("w-28 h-auto", className)}>
        <circle cx="60" cy="48" r="40" fill="#F4F2ED" />
        <rect x="24" y="30" width="72" height="44" rx="9" fill="#FFFFFF" stroke="#182B4D" strokeWidth="1.5" />
        <path d="M26 33L60 56L94 33" stroke="#6C63FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="89" cy="30" r="8" fill="#E7F6EE" stroke="#1B8F58" strokeWidth="1.5" />
      </svg>
    );
  }

  if (motif === "baseline_seal" || motif === "archive_folder") {
    return (
      <svg viewBox="0 0 100 100" fill="none" aria-hidden="true" className={cn("w-20 h-20 shrink-0", className)}>
        <circle cx="50" cy="50" r="42" fill="#E7F6EE" />
        <circle cx="50" cy="50" r="31" fill="#FFFFFF" stroke="#1B8F58" strokeWidth="1.5" strokeDasharray="3 3" />
        <path
          d="M50 28L66 34.5V48C66 59 59.2 68.4 50 72C40.8 68.4 34 59 34 48V34.5L50 28Z"
          fill="#182B4D"
        />
        <path d="M43.5 50.5L48 55L57.5 45" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 280 210" fill="none" aria-hidden="true" className={cn("w-full max-w-[280px] h-auto", className)}>
      <rect x="20" y="20" width="210" height="145" rx="16" fill="#20375F" stroke="#2C4673" strokeWidth="1.5" />
      <rect x="38" y="40" width="84" height="10" rx="5" fill="#FFFFFF" opacity="0.9" />
      <rect x="38" y="60" width="144" height="6" rx="3" fill="#B7C4DC" opacity="0.5" />
      <rect x="38" y="73" width="118" height="6" rx="3" fill="#B7C4DC" opacity="0.35" />
      <rect x="38" y="96" width="174" height="50" rx="10" fill="#182B4D" stroke="#2C4673" />
      <rect x="52" y="110" width="54" height="22" rx="6" fill="#6C63FF" />
      <rect x="116" y="113" width="80" height="6" rx="3" fill="#FFFFFF" opacity="0.7" />
      <rect x="116" y="125" width="56" height="5" rx="2.5" fill="#B7C4DC" opacity="0.45" />
      {/* Overlapping sealed card */}
      <rect x="150" y="122" width="110" height="68" rx="14" fill="#F4F2ED" />
      <circle cx="174" cy="146" r="10" fill="#E7F6EE" />
      <path d="M170 146L173 149L178 143" stroke="#1B8F58" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="191" y="141" width="54" height="5" rx="2.5" fill="#182B4D" />
      <rect x="191" y="151" width="40" height="4" rx="2" fill="#5D6A80" opacity="0.6" />
      <rect x="164" y="168" width="82" height="8" rx="4" fill="#EEECFF" />
      <rect x="164" y="168" width="56" height="8" rx="4" fill="#6C63FF" />
    </svg>
  );
}
