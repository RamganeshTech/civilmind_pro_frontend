import { BarChart3 } from "lucide-react";
import { useGetContractorPerformance } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { AnalyticsCardState, STATUS_HEX } from "./AnalyticsCardPrimitives";

interface ContractorVolumeCardProps {
  projectId?: string;
  stage?: string;
}

export function ContractorVolumeCard({ projectId, stage }: ContractorVolumeCardProps) {
  const { data, isLoading, isError, error } = useGetContractorPerformance(projectId, stage);
  const contractors = data?.contractors ?? [];

  return (
    <Card className="h-full">
      <CardHeader
        title="Defect Volume by Contractor"
        subtitle="Grouped by status"
        icon={<BarChart3 className="size-4 text-danger" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={contractors.length === 0}
          emptyMessage="No contractor defect volume to display."
        >
          <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-body">
            {[
              { label: "Open", color: STATUS_HEX.open },
              { label: "In Progress", color: STATUS_HEX.inprogress },
              { label: "Rectified", color: STATUS_HEX.rectified },
              { label: "Closed", color: STATUS_HEX.closed },
            ].map((leg) => (
              <div key={leg.label} className="flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-sm"
                  style={{ backgroundColor: leg.color }}
                  aria-hidden="true"
                />
                <span>{leg.label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3.5">
            {contractors.map((c) => {
              const total = c.total || 1;
              const segments = [
                { key: "open", count: c.open, short: "O", color: STATUS_HEX.open },
                { key: "inprogress", count: c.inprogress, short: "IP", color: STATUS_HEX.inprogress },
                { key: "rectified", count: c.rectified, short: "R", color: STATUS_HEX.rectified },
                { key: "closed", count: c.closed, short: "C", color: STATUS_HEX.closed },
              ].filter((seg) => seg.count > 0);

              return (
                <div key={c.userId ?? c.contractorName} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-heading">{c.contractorName}</span>
                    <span className="text-muted">
                      {c.total} defect{c.total === 1 ? "" : "s"}
                    </span>
                  </div>
                  <div className="flex h-5 w-full gap-0.5 overflow-hidden rounded bg-surface-hover">
                    {segments.map((seg) => (
                      <div
                        key={seg.key}
                        title={`${seg.key}: ${seg.count}`}
                        className="flex items-center justify-center overflow-hidden rounded-sm text-[10px] font-semibold text-white transition-all duration-500"
                        style={{
                          width: `${(seg.count / total) * 100}%`,
                          backgroundColor: seg.color,
                        }}
                      >
                        {seg.count} {seg.short}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

