import { Camera } from "lucide-react";
import { useGetPhotoCompliance } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState } from "./AnalyticsCardPrimitives";

interface PhotoComplianceCardProps {
  projectId?: string;
  stage?: string;
}

export function PhotoComplianceCard({ projectId, stage }: PhotoComplianceCardProps) {
  const { data, isLoading, isError, error } = useGetPhotoCompliance(projectId, stage);

  const totalDefects = data?.totalDefects ?? 0;
  const compliantCount = data?.compliantCount ?? 0;
  const compliancePct = data?.compliancePercentage ?? 0;
  const missingCodes = data?.missingGovtCodeDefectNos ?? [];
  const metrics = data?.metrics;

  const ringColor = compliancePct >= 80 ? "#2EA84A" : compliancePct >= 50 ? "#EF9F27" : "#D94040";

  const rows = metrics
    ? [
        {
          label: "Before photo uploaded",
          metric: metrics.beforeUploaded,
          barColor: "bg-[#1D9E75]",
          textColor: "text-[#0F6E56]",
        },
        {
          label: "After photo (closed)",
          metric: metrics.afterOnClosed,
          barColor: "bg-[#2EA84A]",
          textColor: "text-success",
        },
        {
          label: "IS / Govt code tagged",
          metric: metrics.govtCodeTagged,
          barColor: "bg-primary",
          textColor: "text-primary",
        },
        {
          label: "Multi-photo defects",
          metric: metrics.multiPhoto,
          barColor: "bg-[#5B50C8]",
          textColor: "text-[#3C3489]",
        },
      ]
    : [];

  return (
    <Card className="h-full">
      <CardHeader
        title="Photo Evidence Compliance"
        subtitle="Before + After proofs"
        icon={<Camera className="size-4 text-success" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={totalDefects === 0}
          emptyMessage="No defects found for photo compliance audit."
        >
          <div className="mb-4 flex flex-col items-center">
            <div className="relative grid size-24 place-items-center">
              <progress
                value={compliancePct}
                max={100}
                aria-label="Photo evidence compliance percentage"
                aria-valuetext={`${compliancePct}% compliant (${compliantCount} of ${totalDefects} defects)`}
                className="sr-only"
              />
              <div
                aria-hidden="true"
                className="grid size-24 place-items-center rounded-full p-2.5 transition-all duration-500"
                style={{
                  background: `conic-gradient(${ringColor} ${compliancePct}%, #EEF1F4 0)`,
                }}
              >
                <div className="flex size-full flex-col items-center justify-center rounded-full bg-surface">
                  <span className="text-lg font-bold leading-none text-heading">
                    {compliancePct}%
                  </span>
                  <span className="mt-0.5 text-[10px] text-muted">compliant</span>
                </div>
              </div>
            </div>
            <p className="mt-2 text-xs text-muted">
              {compliantCount} of {totalDefects} defect{totalDefects === 1 ? "" : "s"} have required photos
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            {rows.map((r) => (
              <div key={r.label} className="flex items-center gap-2.5">
                <span className="w-36 shrink-0 truncate text-xs text-body" title={r.label}>
                  {r.label}
                </span>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
                  <div
                    className={cn("h-full rounded-full transition-all duration-500", r.barColor)}
                    style={{ width: `${r.metric.percentage}%` }}
                  />
                </div>
                <span className={cn("w-12 shrink-0 text-right text-xs font-semibold", r.textColor)}>
                  {r.metric.count}/{r.metric.total}
                </span>
              </div>
            ))}
          </div>

          {missingCodes.length > 0 && (
            <div className="mt-4 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-warning">
              <strong>{missingCodes.slice(0, 4).join(", ")}</strong>
              {missingCodes.length > 4 ? ` +${missingCodes.length - 4} more` : ""} missing Govt / IS code tag.
            </div>
          )}
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

