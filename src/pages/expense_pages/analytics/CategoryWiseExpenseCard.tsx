import { PieChart as PieIcon } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  useGetCategoryWiseExpenses,
  type IExpenseAnalyticsFilterParams,
} from "../../../api_service/expense_api/expenseAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import {
  CATEGORY_COLORS,
  ExpenseCardState,
  formatCurrencyINR,
} from "./ExpenseAnalyticsPrimitives";

interface CategoryWiseExpenseCardProps {
  filters: IExpenseAnalyticsFilterParams;
}

export function CategoryWiseExpenseCard({ filters }: CategoryWiseExpenseCardProps) {
  const { data, isLoading, isError, error } = useGetCategoryWiseExpenses(filters);

  const breakdown = data?.breakdown ?? [];
  const totalAmount = breakdown.reduce((sum, item) => sum + item.totalAmount, 0);

  return (
    <Card className="h-full">
      <CardHeader
        title="Category-wise Spend"
        subtitle={`${breakdown.length} categor${breakdown.length === 1 ? "y" : "ies"}`}
        icon={<PieIcon className="size-4 text-primary" />}
      />
      <CardContent>
        <ExpenseCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={breakdown.length === 0}
          emptyMessage="No category spend recorded for this period."
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 10, fill: "#6B7280" }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "#6B7280" }}
                  tickLine={false}
                  tickFormatter={(v: number) =>
                    v >= 100000 ? `${Math.round(v / 1000)}k` : String(v)
                  }
                />
                <Tooltip
                  formatter={(value: unknown) => [
                    formatCurrencyINR(Number(value)),
                    "Total Spend",
                  ]}
                />
                <Bar dataKey="totalAmount" radius={[4, 4, 0, 0]}>
                  {breakdown.map((entry, idx) => (
                    <Cell
                      key={entry.category}
                      fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-border pt-3">
            {breakdown.map((item, idx) => {
              const pct =
                totalAmount > 0 ? Math.round((item.totalAmount / totalAmount) * 100) : 0;
              const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
              return (
                <div key={item.category} className="flex items-center gap-2.5 text-xs">
                  <span
                    className="size-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: color }}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate font-medium text-heading">
                    {item.category}
                  </span>
                  <span className="text-[11px] text-muted">{item.count} items</span>
                  <span className="w-24 text-right font-semibold text-heading">
                    {formatCurrencyINR(item.totalAmount)}
                  </span>
                  <span className="w-9 text-right text-[11px] text-muted">{pct}%</span>
                </div>
              );
            })}
          </div>
        </ExpenseCardState>
      </CardContent>
    </Card>
  );
}

