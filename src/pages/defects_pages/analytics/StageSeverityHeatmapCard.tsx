import { Grid3X3 } from "lucide-react";
import { useGetDefectsByStage } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState } from "./AnalyticsCardPrimitives";

interface StageSeverityHeatmapCardProps {
  projectId?: string;
}

function getCellClass(count: number): string {
  if (count <= 0) return "bg-surface-hover text-muted/60";
  if (count === 1) return "bg-[#FFF0F0] text-[#D94040]";
  if (count === 2) return "bg-[#FFD9D9] text-[#B52E2E]";
  if (count === 3) return "bg-[#FFB3B3] text-[#8C2020]";
  if (count === 4) return "bg-[#FF8080] text-white";
  return "bg-[#D94040] text-white";
}

export function StageSeverityHeatmapCard({ projectId }: StageSeverityHeatmapCardProps) {
  const { data, isLoading, isError, error } = useGetDefectsByStage(projectId);
  const stages = data?.stages ?? [];

  return (
    <Card className="h-full">
      <CardHeader
        title="Stage × Severity Heatmap"
        subtitle="Defect intensity grid"
        icon={<Grid3X3 className="size-4 text-warning" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={stages.length === 0}
          emptyMessage="No stage intensity data available."
        >
          <p className="mb-3 text-[11px] text-muted">
            Darker red indicates higher defect concentration in that construction stage and severity.
          </p>

          <div className="overflow-x-auto">
            <div className="grid min-w-[320px] grid-cols-[minmax(90px,1.2fr)_repeat(4,minmax(56px,1fr))] gap-1">
              <div />
              <div className="py-1 text-center text-[10px] font-semibold uppercase text-danger">
                Critical
              </div>
              <div className="py-1 text-center text-[10px] font-semibold uppercase text-warning">
                Major
              </div>
              <div className="py-1 text-center text-[10px] font-semibold uppercase text-[#7a5600]">
                Minor
              </div>
              <div className="py-1 text-center text-[10px] font-semibold uppercase text-primary">
                Total
              </div>

              {stages.map((row) => (
                <div key={row.stage} className="contents">
                  <div
                    className="flex items-center truncate pr-2 text-xs font-medium text-heading"
                    title={row.stage}
                  >
                    {row.stage}
                  </div>
                  <div
                    title={`${row.stage} — ${row.Critical} Critical`}
                    className={cn(
                      "flex h-9 items-center justify-center rounded text-xs font-semibold transition-transform hover:scale-[1.03]",
                      getCellClass(row.Critical)
                    )}
                  >
                    {row.Critical > 0 ? row.Critical : "—"}
                  </div>
                  <div
                    title={`${row.stage} — ${row.Major} Major`}
                    className={cn(
                      "flex h-9 items-center justify-center rounded text-xs font-semibold transition-transform hover:scale-[1.03]",
                      getCellClass(row.Major)
                    )}
                  >
                    {row.Major > 0 ? row.Major : "—"}
                  </div>
                  <div
                    title={`${row.stage} — ${row.Minor} Minor`}
                    className={cn(
                      "flex h-9 items-center justify-center rounded text-xs font-semibold transition-transform hover:scale-[1.03]",
                      getCellClass(row.Minor)
                    )}
                  >
                    {row.Minor > 0 ? row.Minor : "—"}
                  </div>
                  <div
                    className={cn(
                      "flex h-9 items-center justify-center rounded text-xs font-bold",
                      row.total >= 2
                        ? "bg-primary text-white"
                        : "bg-border/70 text-heading"
                    )}
                  >
                    {row.total}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-muted">
            <span>Intensity:</span>
            <span className="inline-flex items-center gap-1">
              <span className="size-3 rounded-sm bg-surface-hover border border-border" /> 0
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-3 rounded-sm bg-[#FFF0F0]" /> 1
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-3 rounded-sm bg-[#FFD9D9]" /> 2
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-3 rounded-sm bg-[#FFB3B3]" /> 3+
            </span>
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

