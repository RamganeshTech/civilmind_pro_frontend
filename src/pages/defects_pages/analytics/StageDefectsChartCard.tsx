import { Layers } from "lucide-react";
import { useGetDefectsByStage } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { AnalyticsCardState, SEVERITY_HEX } from "./AnalyticsCardPrimitives";

interface StageDefectsChartCardProps {
  projectId?: string;
}

export function StageDefectsChartCard({ projectId }: StageDefectsChartCardProps) {
  const { data, isLoading, isError, error } = useGetDefectsByStage(projectId);

  const stages = data?.stages ?? [];
  const maxTotal = Math.max(...stages.map((s) => s.total), 1);

  return (
    <Card className="h-full">
      <CardHeader
        title="Defects per Construction Stage"
        subtitle="Stacked by severity"
        icon={<Layers className="size-4 text-[#1D9E75]" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={stages.length === 0}
          emptyMessage="No stage defect data recorded yet."
        >
          <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-body">
            {(["Critical", "Major", "Minor"] as const).map((sev) => (
              <div key={sev} className="flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-sm"
                  style={{ backgroundColor: SEVERITY_HEX[sev] }}
                  aria-hidden="true"
                />
                <span>{sev}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {stages.map((row) => {
              const rowWidthPct = Math.max(12, Math.round((row.total / maxTotal) * 100));
              const critPct = row.total > 0 ? (row.Critical / row.total) * 100 : 0;
              const majPct = row.total > 0 ? (row.Major / row.total) * 100 : 0;
              const minPct = row.total > 0 ? (row.Minor / row.total) * 100 : 0;

              return (
                <div key={row.stage} className="flex items-center gap-3">
                  <span
                    className="w-28 shrink-0 truncate text-xs font-medium text-heading"
                    title={row.stage}
                  >
                    {row.stage}
                  </span>
                  <div className="flex-1">
                    <div
                      className="flex h-5 gap-0.5 overflow-hidden rounded"
                      style={{ width: `${rowWidthPct}%` }}
                    >
                      {row.Critical > 0 && (
                        <div
                          title={`Critical: ${row.Critical}`}
                          className="flex items-center justify-center overflow-hidden rounded-sm text-[10px] font-semibold text-white"
                          style={{ width: `${critPct}%`, backgroundColor: SEVERITY_HEX.Critical }}
                        >
                          {row.Critical}C
                        </div>
                      )}
                      {row.Major > 0 && (
                        <div
                          title={`Major: ${row.Major}`}
                          className="flex items-center justify-center overflow-hidden rounded-sm text-[10px] font-semibold text-white"
                          style={{ width: `${majPct}%`, backgroundColor: SEVERITY_HEX.Major }}
                        >
                          {row.Major}M
                        </div>
                      )}
                      {row.Minor > 0 && (
                        <div
                          title={`Minor: ${row.Minor}`}
                          className="flex items-center justify-center overflow-hidden rounded-sm text-[10px] font-semibold text-heading"
                          style={{ width: `${minPct}%`, backgroundColor: SEVERITY_HEX.Minor }}
                        >
                          {row.Minor}m
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="w-7 shrink-0 text-right text-xs font-bold text-heading">
                    {row.total}
                  </span>
                </div>
              );
            })}
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

