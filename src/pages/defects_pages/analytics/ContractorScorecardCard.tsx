import { Users } from "lucide-react";
import { useGetContractorPerformance } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Badge, type BadgeVariant } from "../../../components/ui/Badge";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { TableContainer, TBody, Td, Th, THead, Tr } from "../../../components/ui/Table";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState } from "./AnalyticsCardPrimitives";

interface ContractorScorecardCardProps {
  projectId?: string;
  stage?: string;
}

const PERF_BADGE_VARIANT: Record<"Good" | "Fair" | "Poor", BadgeVariant> = {
  Good: "success",
  Fair: "warning",
  Poor: "danger",
};

export function ContractorScorecardCard({ projectId, stage }: ContractorScorecardCardProps) {
  const { data, isLoading, isError, error } = useGetContractorPerformance(projectId, stage);
  const contractors = data?.contractors ?? [];

  return (
    <Card className="h-full">
      <CardHeader
        title="Contractor Defect Scorecard"
        subtitle={`${contractors.length} assignee${contractors.length === 1 ? "" : "s"}`}
        icon={<Users className="size-4 text-primary" />}
      />
      <CardContent className="p-0">
        <div className="p-4 sm:p-6">
          <AnalyticsCardState
            isLoading={isLoading}
            isError={isError}
            error={error}
            isEmpty={contractors.length === 0}
            emptyMessage="No contractor defect assignments found."
          >
            <div className="hidden sm:block">
              <TableContainer
                ariaLabel="Contractor defect scorecard"
                caption="Defect volume, overdue counts, resolution speed, and performance rating by contractor"
                className="border-0 shadow-none"
              >
                <THead>
                  <tr>
                    <Th>Contractor</Th>
                    <Th>Total</Th>
                    <Th>Open</Th>
                    <Th>Overdue</Th>
                    <Th>Closed</Th>
                    <Th>Avg Days</Th>
                    <Th>Performance</Th>
                  </tr>
                </THead>
                <TBody>
                  {contractors.map((c) => (
                    <Tr key={c.userId ?? c.contractorName}>
                      <Td className="font-semibold text-heading">{c.contractorName}</Td>
                      <Td className="font-bold text-heading">{c.total}</Td>
                      <Td>
                        <Badge size="sm" variant={c.open > 0 ? "danger" : "default"}>
                          {c.open}
                        </Badge>
                      </Td>
                      <Td>
                        <span
                          className={cn(
                            "text-xs font-semibold",
                            c.overdue > 0 ? "text-danger" : "text-muted"
                          )}
                        >
                          {c.overdue}
                        </span>
                      </Td>
                      <Td>
                        <Badge size="sm" variant="success">
                          {c.closed}
                        </Badge>
                      </Td>
                      <Td>
                        <span
                          className={cn(
                            "text-xs font-semibold",
                            c.avgResolutionDays === null
                              ? "text-muted"
                              : c.avgResolutionDays > 10
                                ? "text-danger"
                                : c.avgResolutionDays > 5
                                  ? "text-warning"
                                  : "text-success"
                          )}
                        >
                          {c.avgResolutionDays !== null ? `${c.avgResolutionDays}d` : "—"}
                        </span>
                      </Td>
                      <Td>
                        <Badge size="sm" variant={PERF_BADGE_VARIANT[c.performance]}>
                          {c.performance}
                        </Badge>
                      </Td>
                    </Tr>
                  ))}
                </TBody>
              </TableContainer>
            </div>

            <div className="flex flex-col gap-2.5 sm:hidden">
              {contractors.map((c) => (
                <div
                  key={c.userId ?? c.contractorName}
                  className="rounded-lg border border-border bg-page/40 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-heading">{c.contractorName}</span>
                    <Badge size="sm" variant={PERF_BADGE_VARIANT[c.performance]}>
                      {c.performance}
                    </Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-2 text-center text-xs">
                    <div>
                      <div className="font-bold text-heading">{c.total}</div>
                      <div className="text-[10px] text-muted">Total</div>
                    </div>
                    <div>
                      <div className="font-bold text-danger">{c.open}</div>
                      <div className="text-[10px] text-muted">Open</div>
                    </div>
                    <div>
                      <div className="font-bold text-warning">{c.overdue}</div>
                      <div className="text-[10px] text-muted">Overdue</div>
                    </div>
                    <div>
                      <div className="font-bold text-success">
                        {c.avgResolutionDays !== null ? `${c.avgResolutionDays}d` : "—"}
                      </div>
                      <div className="text-[10px] text-muted">Avg</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </AnalyticsCardState>
        </div>
      </CardContent>
    </Card>
  );
}

