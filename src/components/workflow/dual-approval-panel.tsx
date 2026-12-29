import { CheckCircle2, Clock } from "lucide-react";
import type { ApprovalSignature, UserRole } from "@/types/domain";
import { cn, formatDateTime } from "@/lib/utils";

export function DualApprovalTracker({
  versionLabel,
  signatures,
  proName,
  clientName,
  currentUserRole,
}: {
  versionLabel: string;
  signatures: ApprovalSignature[];
  proName: string;
  clientName?: string;
  currentUserRole: UserRole;
}) {
  const proSig = signatures.find((s) => s.signerRole === "pro");
  const clientSig = signatures.find((s) => s.signerRole === "client");

  const items = [
    { role: "pro" as const, name: proName, label: "Creative Professional", sig: proSig },
    { role: "client" as const, name: clientName ?? "Invited Client", label: "Client", sig: clientSig },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {items.map((item) => {
        const signed = Boolean(item.sig);
        return (
          <div
            key={item.role}
            className={cn(
              "rounded-xl border p-4 transition-colors",
              signed
                ? "border-[#c6ebd8] bg-success-bg/70"
                : "border-border bg-ivory-soft"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-ink-secondary">
                  {item.label} {currentUserRole === item.role ? "(You)" : ""}
                </p>
                <p className="text-sm font-semibold text-ink truncate mt-0.5">{item.name}</p>
              </div>
              {signed ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-success px-2 py-0.5 text-[11px] font-semibold text-white shrink-0">
                  <CheckCircle2 className="h-3 w-3" />
                  Approved
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning-bg border border-[#f6dfb5] px-2 py-0.5 text-[11px] font-medium text-warning-ink shrink-0">
                  <Clock className="h-3 w-3" />
                  Pending
                </span>
              )}
            </div>
            {item.sig ? (
              <div className="mt-2.5 text-xs text-success-ink space-y-0.5">
                <p>Signed {versionLabel} · {formatDateTime(item.sig.signedAt)}</p>
                {item.sig.note && <p className="italic opacity-90">&ldquo;{item.sig.note}&rdquo;</p>}
              </div>
            ) : (
              <p className="mt-2.5 text-xs text-ink-muted">
                Waiting for sign-off on {versionLabel}.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
