import { useGetDefectKpiSummary } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Notice } from "../../../components/ui/Notice";
import { Skeleton } from "../../../components/ui/Skeleton";
import { cn } from "../../../lib/cn";

interface DefectKpiStripProps {
  projectId?: string;
  stage?: string;
}

interface KpiCardConfig {
  label: string;
  value: string | number;
  sub: string;
  accentClass: string;
  trendText?: string;
  trendTone?: "danger" | "success" | "neutral";
}

export function DefectKpiStrip({ projectId, stage }: DefectKpiStripProps) {
  const { data, isLoading, isError, error } = useGetDefectKpiSummary(projectId, stage);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        {Array.from({ length: 8 }).map((_, idx) => (
          <Skeleton key={idx} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <Notice tone="danger" title="Failed to load KPI summary">
        <span>{error?.message || "Unable to fetch defect KPIs."}</span>
      </Notice>
    );
  }

  const total = data?.totalDefects ?? 0;
  const open = data?.open ?? 0;
  const inprogress = data?.inprogress ?? 0;
  const rectified = data?.rectified ?? 0;
  const closed = data?.closed ?? 0;
  const overdue = data?.overdue ?? 0;
  const avgDays = data?.avgResolutionDays ?? 0;
  const targetDays = data?.targetResolutionDays ?? 5;
  const compliancePct = data?.photoCompliance?.percentage ?? 0;
  const compliantCount = data?.photoCompliance?.compliantCount ?? 0;
  const totalCount = data?.photoCompliance?.totalCount ?? 0;
  const deltaDays = avgDays - targetDays;

  const cards: KpiCardConfig[] = [
    {
      label: "Total Defects",
      value: total,
      sub: projectId === "all" ? "All projects" : "This project",
      accentClass: "bg-[#D94040]",
      trendText: data?.raisedThisWeek ? `+${data.raisedThisWeek} this week` : undefined,
      trendTone: "danger",
    },
    {
      label: "Open",
      value: open,
      sub: "Needs action",
      accentClass: "bg-[#D94040]",
    },
    {
      label: "In Progress",
      value: inprogress,
      sub: "Being fixed",
      accentClass: "bg-[#EF9F27]",
    },
    {
      label: "Rectified",
      value: rectified,
      sub: "Pending verify",
      accentClass: "bg-[#5B50C8]",
    },
    {
      label: "Closed",
      value: closed,
      sub: "With proof photo",
      accentClass: "bg-[#2EA84A]",
    },
    {
      label: "Overdue",
      value: overdue,
      sub: "Past due date",
      accentClass: "bg-[#E07B20]",
      trendText: overdue > 0 ? "Critical" : "On track",
      trendTone: overdue > 0 ? "danger" : "success",
    },
    {
      label: "Avg Resolution",
      value: `${avgDays}d`,
      sub: `Target: ${targetDays} days`,
      accentClass: "bg-primary",
      trendText:
        avgDays === 0
          ? undefined
          : deltaDays > 0
            ? `+${deltaDays}d over`
            : "Within SLA",
      trendTone: deltaDays > 0 ? "danger" : "success",
    },
    {
      label: "Photo Compliance",
      value: `${compliancePct}%`,
      sub: `${compliantCount} of ${totalCount} complete`,
      accentClass: "bg-[#1D9E75]",
      trendText: compliancePct >= 80 ? "Good" : compliancePct >= 50 ? "Fair" : "Low",
      trendTone: compliancePct >= 80 ? "success" : "danger",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
      {cards.map((card) => (
        <div
          key={card.label}
          className="relative overflow-hidden rounded-xl border border-border bg-surface p-3.5 shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              {card.label}
            </span>
            {card.trendText && (
              <span
                className={cn(
                  "shrink-0 text-[10px] font-semibold",
                  card.trendTone === "danger"
                    ? "text-danger"
                    : card.trendTone === "success"
                      ? "text-success"
                      : "text-muted"
                )}
              >
                {card.trendText}
              </span>
            )}
          </div>
          <div className="mt-1.5 text-2xl font-bold leading-none text-heading">
            {card.value}
          </div>
          <p className="mt-1.5 text-[11px] text-muted">{card.sub}</p>
          <span
            aria-hidden="true"
            className={cn("absolute inset-x-0 bottom-0 h-[3px]", card.accentClass)}
          />
        </div>
      ))}
    </div>
  );
}

