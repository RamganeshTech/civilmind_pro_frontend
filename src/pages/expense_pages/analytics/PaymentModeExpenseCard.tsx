import { CreditCard } from "lucide-react";
import {
  useGetModeWiseExpenses,
  type IExpenseAnalyticsFilterParams,
} from "../../../api_service/expense_api/expenseAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import {
  EXPENSE_MODE_HEX,
  EXPENSE_MODE_LABEL,
  ExpenseCardState,
  formatCurrencyINR,
} from "./ExpenseAnalyticsPrimitives";

interface PaymentModeExpenseCardProps {
  filters: IExpenseAnalyticsFilterParams;
}

export function PaymentModeExpenseCard({ filters }: PaymentModeExpenseCardProps) {
  const { data, isLoading, isError, error } = useGetModeWiseExpenses(filters);

  const breakdown = data?.breakdown ?? [];
  const totalAmount = breakdown.reduce((sum, item) => sum + item.totalAmount, 0);

  return (
    <Card className="h-full">
      <CardHeader
        title="Payment Mode Breakdown"
        subtitle="Cash, Bank Transfer, Cheque & UPI"
        icon={<CreditCard className="size-4 text-[#5B50C8]" />}
      />
      <CardContent>
        <ExpenseCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={breakdown.length === 0}
          emptyMessage="No payment mode transactions recorded for this period."
        >
          <div className="flex flex-col gap-3.5">
            {breakdown.map((item) => {
              const pct =
                totalAmount > 0 ? Math.round((item.totalAmount / totalAmount) * 100) : 0;
              const barColor = EXPENSE_MODE_HEX[item.mode] ?? "#1C3F5F";
              return (
                <div key={item.mode} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-heading">
                      {EXPENSE_MODE_LABEL[item.mode] ?? item.mode}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-muted">{item.count} txns</span>
                      <span className="font-semibold text-heading">
                        {formatCurrencyINR(item.totalAmount)}
                      </span>
                      <span className="w-8 text-right text-[11px] text-muted">{pct}%</span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${item.totalAmount > 0 ? Math.max(4, pct) : 0}%`,
                        backgroundColor: barColor,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ExpenseCardState>
      </CardContent>
    </Card>
  );
}

