import { FolderKanban } from "lucide-react";
import {
  useGetProjectWiseExpenses,
  type IExpenseAnalyticsFilterParams,
} from "../../../api_service/expense_api/expenseAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { TableContainer, TBody, Td, Th, THead, Tr } from "../../../components/ui/Table";
import { ExpenseCardState, formatCurrencyINR } from "./ExpenseAnalyticsPrimitives";

interface ProjectWiseExpenseCardProps {
  filters: Omit<IExpenseAnalyticsFilterParams, "projectId">;
}

export function ProjectWiseExpenseCard({ filters }: ProjectWiseExpenseCardProps) {
  const { data, isLoading, isError, error } = useGetProjectWiseExpenses(filters);

  const breakdown = data?.breakdown ?? [];
  const totalOrgSpend = breakdown.reduce((sum, p) => sum + p.totalAmount, 0);

  return (
    <Card className="h-full">
      <CardHeader
        title="Project-wise Spend (Organization)"
        subtitle={`${breakdown.length} project${breakdown.length === 1 ? "" : "s"} · ${formatCurrencyINR(totalOrgSpend)} total`}
        icon={<FolderKanban className="size-4 text-[#0369A1]" />}
      />
      <CardContent className="p-0">
        <div className="p-4 sm:p-6">
          <ExpenseCardState
            isLoading={isLoading}
            isError={isError}
            error={error}
            isEmpty={breakdown.length === 0}
            emptyMessage="No project spend recorded across the organization for this period."
          >
            <div className="hidden sm:block">
              <TableContainer
                ariaLabel="Project-wise expense spend"
                caption="Organization spend distribution across projects"
                className="border-0 shadow-none"
              >
                <THead>
                  <tr>
                    <Th>Project</Th>
                    <Th>Code</Th>
                    <Th>Count</Th>
                    <Th>Share</Th>
                    <Th className="text-right">Total Spend</Th>
                  </tr>
                </THead>
                <TBody>
                  {breakdown.map((p) => {
                    const sharePct =
                      totalOrgSpend > 0
                        ? Math.round((p.totalAmount / totalOrgSpend) * 100)
                        : 0;
                    return (
                      <Tr key={p.projectId}>
                        <Td className="font-semibold text-heading">{p.projectName}</Td>
                        <Td className="font-mono text-xs text-muted">
                          {p.projectCode ?? "—"}
                        </Td>
                        <Td>{p.count}</Td>
                        <Td className="w-40">
                          <div className="flex items-center gap-2">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-hover">
                              <div
                                className="h-full rounded-full bg-primary transition-all duration-500"
                                style={{ width: `${sharePct}%` }}
                              />
                            </div>
                            <span className="w-8 text-right text-[11px] text-muted">
                              {sharePct}%
                            </span>
                          </div>
                        </Td>
                        <Td className="text-right font-semibold text-heading">
                          {formatCurrencyINR(p.totalAmount)}
                        </Td>
                      </Tr>
                    );
                  })}
                </TBody>
              </TableContainer>
            </div>

            <div className="flex flex-col gap-2.5 sm:hidden">
              {breakdown.map((p) => {
                const sharePct =
                  totalOrgSpend > 0
                    ? Math.round((p.totalAmount / totalOrgSpend) * 100)
                    : 0;
                return (
                  <div
                    key={p.projectId}
                    className="rounded-lg border border-border bg-page/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-heading">
                        {p.projectName}
                      </span>
                      <span className="text-xs font-semibold text-heading">
                        {formatCurrencyINR(p.totalAmount)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-muted">
                      <span>{p.projectCode ?? "No code"}</span>
                      <span>
                        {p.count} items · {sharePct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </ExpenseCardState>
        </div>
      </CardContent>
    </Card>
  );
}

