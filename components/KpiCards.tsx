import { ElectronicPart } from "@/types/part";
import { Cpu, AlertTriangle, Clock } from "lucide-react";

export function KpiCards({ parts }: { parts: ElectronicPart[] }) {
  const totalParts = parts.length;
  const activeCount = parts.filter((p) => p.LifecycleStatus === "Active").length;

  const highRiskLifecycleParts = parts.filter(
    (p) =>
      p.LifecycleStatus === "EOL" ||
      p.LifecycleStatus === "NRND" ||
      p.LifecycleStatus === "Obsolete"
  );
  const highRiskCount = highRiskLifecycleParts.length;
  const highRiskRatio =
    totalParts > 0 ? ((highRiskCount / totalParts) * 100).toFixed(1) : "0.0";

  const avgLeadTime =
    totalParts > 0
      ? (
          parts.reduce((acc, p) => acc + p.LeadTimeWeeks, 0) / totalParts
        ).toFixed(1)
      : "0.0";

  const cards = [
    {
      label: "Tổng số linh kiện theo dõi",
      value: totalParts.toString(),
      subtext: `${activeCount} mã đang hoạt động (Active)`,
      icon: Cpu,
      iconBg: "bg-navy-50 text-navy-900 border border-navy-100",
    },
    {
      label: "Tỷ lệ linh kiện rủi ro cao (EOL/NRND)",
      value: `${highRiskRatio}%`,
      subtext: `${highRiskCount}/${totalParts} mã cần phương án thay thế`,
      icon: AlertTriangle,
      iconBg: "bg-red-50 text-red-600 border border-red-100",
    },
    {
      label: "Thời gian giao hàng (Lead time) TB",
      value: `${avgLeadTime} tuần`,
      subtext: "Tính trung bình trên danh sách hiện tại",
      icon: Clock,
      iconBg: "bg-amber-50 text-amber-600 border border-amber-100",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="flex items-start justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {card.label}
              </p>
              <p className="mt-2 text-3xl font-bold tracking-tight text-navy-900">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.subtext}</p>
            </div>
            <div className={`rounded-lg p-2.5 ${card.iconBg}`}>
              <Icon className="h-5 w-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
