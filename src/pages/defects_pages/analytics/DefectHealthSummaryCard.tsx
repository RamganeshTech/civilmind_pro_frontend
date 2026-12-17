import { ShieldAlert } from "lucide-react";
import { useGetDefectHealthSummary } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState } from "./AnalyticsCardPrimitives";

interface DefectHealthSummaryCardProps {
  projectId?: string;
  stage?: string;
}

const GRADE_COLOR: Record<"A" | "B" | "C" | "D+" | "F", string> = {
  A: "text-[#2EA84A]",
  B: "text-[#1D9E75]",
  C: "text-[#EF9F27]",
  "D+": "text-[#D94040]",
  F: "text-[#D94040]",
};

export function DefectHealthSummaryCard({ projectId, stage }: DefectHealthSummaryCardProps) {
  const { data, isLoading, isError, error } = useGetDefectHealthSummary(projectId, stage);

  const grade = data?.grade ?? "A";
  const closeRate = data?.closeRate ?? 0;
  const targetCloseRate = data?.targetCloseRate ?? 70;
  const criticalOpenCount = data?.criticalOpenCount ?? 0;
  const overdueCount = data?.overdueCount ?? 0;
  const photoCompliancePct = data?.photoCompliancePercentage ?? 0;

  const indicators = [
    {
      label:
        criticalOpenCount > 0
          ? `${criticalOpenCount} critical defect${criticalOpenCount === 1 ? "" : "s"} unresolved`
          : "All critical defects resolved",
      tag: criticalOpenCount > 0 ? "URGENT" : "CLEAR",
      dotClass: criticalOpenCount > 0 ? "bg-[#D94040]" : "bg-[#2EA84A]",
      tagClass: criticalOpenCount > 0 ? "text-[#FF8A8A]" : "text-[#6EE7B7]",
    },
    {
      label:
        overdueCount > 0
          ? `${overdueCount} defect${overdueCount === 1 ? "" : "s"} past due date`
          : "Zero overdue defects",
      tag: overdueCount > 0 ? "OVERDUE" : "ON TIME",
      dotClass: overdueCount > 0 ? "bg-[#D94040]" : "bg-[#2EA84A]",
      tagClass: overdueCount > 0 ? "text-[#FF8A8A]" : "text-[#6EE7B7]",
    },
    {
      label: `Close rate at ${closeRate}% (Target: >= ${targetCloseRate}%)`,
      tag: closeRate >= targetCloseRate ? "TARGET MET" : "BELOW TARGET",
      dotClass: closeRate >= targetCloseRate ? "bg-[#2EA84A]" : "bg-[#EF9F27]",
      tagClass: closeRate >= targetCloseRate ? "text-[#6EE7B7]" : "text-[#FCD34D]",
    },
    {
      label: `Photo evidence compliance at ${photoCompliancePct}%`,
      tag: photoCompliancePct >= 80 ? "GOOD" : photoCompliancePct >= 50 ? "FAIR" : "LOW",
      dotClass:
        photoCompliancePct >= 80
          ? "bg-[#2EA84A]"
          : photoCompliancePct >= 50
            ? "bg-[#EF9F27]"
            : "bg-[#D94040]",
      tagClass:
        photoCompliancePct >= 80
          ? "text-[#6EE7B7]"
          : photoCompliancePct >= 50
            ? "text-[#FCD34D]"
            : "text-[#FF8A8A]",
    },
  ];

  return (
    <Card className="h-full overflow-hidden">
      <CardHeader
        title="Defect Quality Health Score"
        subtitle={`Target close rate >= ${targetCloseRate}%`}
        icon={<ShieldAlert className="size-4 text-primary" />}
      />
      <CardContent className="bg-[#0F2540] text-white">
        <AnalyticsCardState isLoading={isLoading} isError={isError} error={error}>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-white/10 p-4 text-center">
              <div className={cn("text-3xl font-bold", GRADE_COLOR[grade])}>{grade}</div>
              <div className="mt-1 text-xs text-white/70">Overall Grade</div>
              <div className="mt-0.5 text-[11px] text-white/50">
                {criticalOpenCount} critical open
              </div>
            </div>
            <div className="rounded-lg bg-white/10 p-4 text-center">
              <div
                className={cn(
                  "text-3xl font-bold",
                  closeRate >= targetCloseRate ? "text-[#2EA84A]" : "text-[#EF9F27]"
                )}
              >
                {closeRate}%
              </div>
              <div className="mt-1 text-xs text-white/70">Close Rate</div>
              <div className="mt-0.5 text-[11px] text-white/50">
                Target: &ge;{targetCloseRate}%
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5">
            {indicators.map((ind) => (
              <div key={ind.label} className="flex items-center gap-2.5 text-xs">
                <span className={cn("size-2 shrink-0 rounded-full", ind.dotClass)} />
                <span className="min-w-0 flex-1 text-white/80">{ind.label}</span>
                <span className={cn("shrink-0 text-[11px] font-semibold", ind.tagClass)}>
                  {ind.tag}
                </span>
              </div>
            ))}
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

