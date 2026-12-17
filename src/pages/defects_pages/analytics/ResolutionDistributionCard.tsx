import { Timer } from "lucide-react";
import { useGetResolutionDistribution } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState, SEVERITY_HEX } from "./AnalyticsCardPrimitives";

interface ResolutionDistributionCardProps {
  projectId?: string;
  stage?: string;
}

const BUCKET_COLORS: Record<string, string> = {
  "1-3 days": "#2EA84A",
  "4-7 days": "#1D9E75",
  "8-14 days": "#EF9F27",
  "15+ days": "#D94040",
};

export function ResolutionDistributionCard({
  projectId,
  stage,
}: ResolutionDistributionCardProps) {
  const { data, isLoading, isError, error } = useGetResolutionDistribution(projectId, stage);

  const resolvedCount = data?.resolvedCount ?? 0;
  const avgDays = data?.avgDays ?? 0;
  const targetDays = data?.targetDays ?? 5;
  const buckets = data?.buckets ?? [];
  const bySeverity = data?.bySeverity ?? [];
  const maxSevAvg = Math.max(...bySeverity.map((s) => s.avgDays), targetDays, 1);

  return (
    <Card className="h-full">
      <CardHeader
        title="Resolution Time Distribution"
        subtitle={`For ${resolvedCount} closed defect${resolvedCount === 1 ? "" : "s"}`}
        icon={<Timer className="size-4 text-[#0369A1]" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={resolvedCount === 0}
          emptyMessage="No closed defects with closure timestamps yet."
        >
          <div className="mb-4 text-center">
            <div className="text-3xl font-bold text-heading">{avgDays}d</div>
            <div className="text-xs text-muted">Average resolution time</div>
            <div
              className={cn(
                "mt-1 text-[11px] font-medium",
                avgDays > targetDays ? "text-danger" : "text-success"
              )}
            >
              {avgDays > targetDays
                ? `Over target (${targetDays} days)`
                : `Within target (${targetDays} days)`}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            {buckets.map((b) => (
              <div key={b.label} className="flex items-center gap-2.5">
                <span className="w-20 shrink-0 text-xs text-body">{b.label}</span>
                <div className="h-4 flex-1 overflow-hidden rounded bg-surface-hover">
                  <div
                    className="flex h-full items-center rounded px-2 text-[10px] font-semibold text-white transition-all duration-500"
                    style={{
                      width: `${b.count > 0 ? Math.max(12, b.percentage) : 0}%`,
                      backgroundColor: BUCKET_COLORS[b.label] ?? "#1C3F5F",
                    }}
                  >
                    {b.count > 0 ? b.count : ""}
                  </div>
                </div>
                <span className="w-6 shrink-0 text-right text-xs font-semibold text-heading">
                  {b.count}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 border-t border-border pt-3">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              By Severity
            </h3>
            <div className="flex flex-col gap-2">
              {bySeverity.map((s) => (
                <div key={s.severity} className="flex items-center gap-2.5">
                  <span className="w-16 shrink-0 text-xs text-body">{s.severity}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${s.avgDays > 0 ? Math.round((s.avgDays / maxSevAvg) * 100) : 0}%`,
                        backgroundColor: SEVERITY_HEX[s.severity],
                      }}
                    />
                  </div>
                  <span className="w-14 shrink-0 text-right text-[11px] font-semibold text-heading">
                    {s.count > 0 ? `${s.avgDays}d avg` : "—"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

