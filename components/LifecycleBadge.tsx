import { LifecycleStatus } from "@/types/part";
import { CheckCircle2, AlertTriangle, AlertOctagon, XCircle } from "lucide-react";

const STATUS_STYLES: Record<
  LifecycleStatus,
  { bg: string; text: string; border: string; icon: typeof CheckCircle2 }
> = {
  Active: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    icon: CheckCircle2,
  },
  NRND: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-300",
    icon: AlertTriangle,
  },
  EOL: {
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
    icon: AlertOctagon,
  },
  Obsolete: {
    bg: "bg-red-100",
    text: "text-red-900",
    border: "border-red-300",
    icon: XCircle,
  },
};

export function LifecycleBadge({ status }: { status: LifecycleStatus }) {
  const style = STATUS_STYLES[status];
  const Icon = style.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.bg} ${style.text} ${style.border}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {status}
    </span>
  );
}
