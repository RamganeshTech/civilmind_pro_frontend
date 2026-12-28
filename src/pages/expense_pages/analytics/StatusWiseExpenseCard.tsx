import { CheckCircle2 } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  useGetStatusWiseExpenses,
  type IExpenseAnalyticsFilterParams,
} from "../../../api_service/expense_api/expenseAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import {
  EXPENSE_STATUS_HEX,
  EXPENSE_STATUS_LABEL,
  ExpenseCardState,
  formatCurrencyINR,
} from "./ExpenseAnalyticsPrimitives";

interface StatusWiseExpenseCardProps {
  filters: IExpenseAnalyticsFilterParams;
}

export function StatusWiseExpenseCard({ filters }: StatusWiseExpenseCardProps) {
  const { data, isLoading, isError, error } = useGetStatusWiseExpenses(filters);

  const breakdown = data?.breakdown ?? [];
  const totalAmount = breakdown.reduce((sum, s) => sum + s.totalAmount, 0);
  const totalCount = breakdown.reduce((sum, s) => sum + s.count, 0);

  return (
    <Card className="h-full">
      <CardHeader
        title="Payment Status Breakdown"
        subtitle="Paid vs Pending vs Committed"
        icon={<CheckCircle2 className="size-4 text-success" />}
      />
      <CardContent>
        <ExpenseCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={breakdown.length === 0}
          emptyMessage="No status data found for this period."
        >
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-40 w-40 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={breakdown}
                    dataKey="totalAmount"
                    nameKey="status"
                    innerRadius={44}
                    outerRadius={62}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {breakdown.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={EXPENSE_STATUS_HEX[entry.status] ?? "#1C3F5F"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      formatCurrencyINR(Number(value)),
                      EXPENSE_STATUS_LABEL[
                        String(name) as keyof typeof EXPENSE_STATUS_LABEL
                      ] ?? String(name),
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-base font-bold text-heading">{totalCount}</span>
                <span className="text-[10px] text-muted">entries</span>
              </div>
            </div>

            <div className="w-full flex-1 divide-y divide-border">
              {breakdown.map((item) => {
                const pct =
                  totalAmount > 0 ? Math.round((item.totalAmount / totalAmount) * 100) : 0;
                return (
                  <div
                    key={item.status}
                    className="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: EXPENSE_STATUS_HEX[item.status] ?? "#1C3F5F" }}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="text-xs font-semibold text-heading">
                          {EXPENSE_STATUS_LABEL[item.status] ?? item.status}
                        </div>
                        <div className="text-[10px] text-muted">{item.count} expenses</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs font-semibold text-heading">
                        {formatCurrencyINR(item.totalAmount)}
                      </div>
                      <div className="text-[10px] text-muted">{pct}%</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </ExpenseCardState>
      </CardContent>
    </Card>
  );
}

