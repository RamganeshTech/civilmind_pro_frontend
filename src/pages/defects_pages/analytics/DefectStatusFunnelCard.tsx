import { AlertTriangle, ArrowDown, Filter } from "lucide-react";
import { useGetDefectStatusFunnel } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { AnalyticsCardState, STATUS_HEX } from "./AnalyticsCardPrimitives";

interface DefectStatusFunnelCardProps {
  projectId?: string;
  stage?: string;
}

export function DefectStatusFunnelCard({ projectId, stage }: DefectStatusFunnelCardProps) {
  const { data, isLoading, isError, error } = useGetDefectStatusFunnel(projectId, stage);

  const funnel = data?.funnel ?? [];
  const totalDefects = data?.totalDefects ?? 0;
  const pending = data?.pendingVerification;
  const maxCount = Math.max(...funnel.map((f) => f.count), 1);

  return (
    <Card className="h-full">
      <CardHeader
        title="Defect Status Funnel"
        subtitle={`All ${totalDefects} defect${totalDefects === 1 ? "" : "s"}`}
        icon={<Filter className="size-4 text-danger" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={totalDefects === 0}
          emptyMessage="No defects found to build the status funnel."
        >
          <div className="flex flex-col gap-1.5">
            {funnel.map((item, idx) => {
              const widthPct = item.count > 0 ? Math.max(18, Math.round((item.count / maxCount) * 100)) : 0;
              const barColor = STATUS_HEX[item.status] ?? "#1C3F5F";
              return (
                <div key={item.status} className="flex flex-col gap-1">
                  <div className="flex items-center gap-3">
                    <div className="relative h-8 flex-1 overflow-hidden rounded-md bg-surface-hover">
                      <div
                        className="flex h-full items-center rounded-md px-3 transition-all duration-500"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: barColor,
                        }}
                      >
                        <span className="truncate text-xs font-semibold text-white">
                          {item.label} — {item.description}
                        </span>
                      </div>
                      {item.count === 0 && (
                        <span className="absolute inset-y-0 left-3 flex items-center text-xs text-muted">
                          {item.label} — 0
                        </span>
                      )}
                    </div>
                    <div className="w-14 shrink-0 text-right">
                      <div className="text-sm font-bold text-heading">{item.count}</div>
                      <div className="text-[10px] text-muted">{item.percentage}%</div>
                    </div>
                  </div>
                  {idx < funnel.length - 1 && (
                    <div className="flex justify-center text-muted/40" aria-hidden="true">
                      <ArrowDown className="size-3.5" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {pending && pending.count > 0 && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2.5 text-xs text-warning">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <div>
                <strong>
                  {pending.count} defect{pending.count === 1 ? "" : "s"} in &ldquo;Rectified&rdquo; state
                </strong>{" "}
                awaiting verification:{" "}
                <span className="font-mono font-medium">
                  {pending.defects
                    .slice(0, 5)
                    .map((d) => d.defectNo)
                    .join(", ")}
                  {pending.defects.length > 5 ? ` +${pending.defects.length - 5} more` : ""}
                </span>
                .
              </div>
            </div>
          )}
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

