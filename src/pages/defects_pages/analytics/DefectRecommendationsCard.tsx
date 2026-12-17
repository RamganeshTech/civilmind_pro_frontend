import { CheckSquare } from "lucide-react";
import {
  useGetContractorPerformance,
  useGetDefectHealthSummary,
  useGetDefectStatusFunnel,
  useGetGovtCodeMatrix,
  useGetOverdueRiskRegister,
} from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState } from "./AnalyticsCardPrimitives";

interface DefectRecommendationsCardProps {
  projectId?: string;
  stage?: string;
}

interface ActionRecommendation {
  id: string;
  tone: "danger" | "warning" | "success";
  heading: string;
  detail: string;
}

export function DefectRecommendationsCard({
  projectId,
  stage,
}: DefectRecommendationsCardProps) {
  const healthQuery = useGetDefectHealthSummary(projectId, stage);
  const overdueQuery = useGetOverdueRiskRegister(projectId, stage);
  const funnelQuery = useGetDefectStatusFunnel(projectId, stage);
  const contractorQuery = useGetContractorPerformance(projectId, stage);
  const codeQuery = useGetGovtCodeMatrix(projectId, stage);

  const isLoading =
    healthQuery.isLoading ||
    overdueQuery.isLoading ||
    funnelQuery.isLoading ||
    contractorQuery.isLoading ||
    codeQuery.isLoading;

  const isError = healthQuery.isError;
  const error = healthQuery.error;

  const actions: ActionRecommendation[] = [];

  const worstOverdue = overdueQuery.data?.overdue?.[0];
  if (worstOverdue) {
    actions.push({
      id: "overdue",
      tone: "danger",
      heading: `URGENT — Follow up on ${worstOverdue.defectNo}`,
      detail: `${worstOverdue.defectNo} (${worstOverdue.description || worstOverdue.severity}) is ${worstOverdue.daysOverdue}d overdue${worstOverdue.assignedToName ? ` · Assigned to ${worstOverdue.assignedToName}` : ""}.`,
    });
  }

  const pendingVerify = funnelQuery.data?.pendingVerification;
  if (pendingVerify && pendingVerify.count > 0) {
    const sample = pendingVerify.defects
      .slice(0, 3)
      .map((d) => d.defectNo)
      .join(", ");
    actions.push({
      id: "verify",
      tone: "danger",
      heading: `VERIFY — ${pendingVerify.count} rectified defect${pendingVerify.count === 1 ? "" : "s"}`,
      detail: `Inspect and close ${sample} with after-proof photos to clear the verification backlog.`,
    });
  }

  const poorContractor = contractorQuery.data?.contractors?.find((c) => c.performance === "Poor");
  if (poorContractor) {
    actions.push({
      id: "contractor-poor",
      tone: "warning",
      heading: `REVIEW — ${poorContractor.contractorName} performance`,
      detail: `${poorContractor.total} defect(s), ${poorContractor.overdue} overdue${poorContractor.avgResolutionDays !== null ? `, ${poorContractor.avgResolutionDays}d avg resolution` : ""}.`,
    });
  }

  const topCode = codeQuery.data?.codes?.[0];
  if (topCode) {
    actions.push({
      id: "code-training",
      tone: "warning",
      heading: `TRAINING — ${topCode.govtCode} compliance`,
      detail: `Most violated standard (${topCode.total} defect${topCode.total === 1 ? "" : "s"}). Schedule a site toolbox talk on ${topCode.govtCode}.`,
    });
  }

  const goodContractor = contractorQuery.data?.contractors?.find(
    (c) => c.performance === "Good" && c.closed > 0
  );
  if (goodContractor) {
    actions.push({
      id: "contractor-good",
      tone: "success",
      heading: `RECOGNITION — ${goodContractor.contractorName} on track`,
      detail: `${goodContractor.closed} defect(s) closed with 0 overdue${goodContractor.avgResolutionDays !== null ? ` (${goodContractor.avgResolutionDays}d avg resolution)` : ""}.`,
    });
  }

  return (
    <Card className="h-full">
      <CardHeader
        title="Recommended Actions"
        subtitle="Derived from live defect metrics"
        icon={<CheckSquare className="size-4 text-[#0F6E56]" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={actions.length === 0}
          emptyMessage="All quality metrics look healthy — no urgent follow-ups required right now."
        >
          <div className="flex flex-col gap-2.5">
            {actions.map((item) => (
              <div
                key={item.id}
                className={cn(
                  "rounded-lg border border-l-4 px-3.5 py-2.5",
                  item.tone === "danger"
                    ? "border-danger/20 border-l-danger bg-danger/10"
                    : item.tone === "warning"
                      ? "border-warning/25 border-l-warning bg-warning/10"
                      : "border-success/25 border-l-success bg-success/10"
                )}
              >
                <div
                  className={cn(
                    "text-xs font-semibold",
                    item.tone === "danger"
                      ? "text-danger"
                      : item.tone === "warning"
                        ? "text-warning"
                        : "text-success"
                  )}
                >
                  {item.heading}
                </div>
                <p className="mt-1 text-xs text-body">{item.detail}</p>
              </div>
            ))}
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

