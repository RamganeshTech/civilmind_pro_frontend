import { AlertTriangle } from "lucide-react";
import {
  useGetExpenseKpis,
  type IExpenseAnalyticsFilterParams,
} from "../../../api_service/expense_api/expenseAnalyticsApi";
import { Badge, type BadgeVariant } from "../../../components/ui/Badge";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import {
  EXPENSE_STATUS_LABEL,
  ExpenseCardState,
  formatCurrencyINR,
  formatExpenseDate,
} from "./ExpenseAnalyticsPrimitives";

interface ExpenseRiskFlagsCardProps {
  filters: IExpenseAnalyticsFilterParams;
}

const STATUS_VARIANT: Record<string, BadgeVariant> = {
  paid: "success",
  pending: "warning",
  committed: "accent",
};

export function ExpenseRiskFlagsCard({ filters }: ExpenseRiskFlagsCardProps) {
  const { data, isLoading, isError, error } = useGetExpenseKpis(filters);

  const risk = data?.riskFlags;
  const highest = risk?.highestSingleExpense;
  const missingDocs = risk?.missingDocumentationCount ?? 0;
  const stale = risk?.stalePendingExpenses;

  return (
    <Card className="h-full">
      <CardHeader
        title="Risk & Compliance Flags"
        subtitle="Documentation gaps, stale pending & outlier spend"
        icon={<AlertTriangle className="size-4 text-warning" />}
      />
      <CardContent>
        <ExpenseCardState isLoading={isLoading} isError={isError} error={error}>
          <div className="flex flex-col gap-3">
            {/* Highest Single Expense */}
            <div className="rounded-lg border border-border bg-page/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Highest Single Expense
                </span>
                {highest && (
                  <Badge size="sm" variant={STATUS_VARIANT[highest.status] ?? "default"}>
                    {EXPENSE_STATUS_LABEL[highest.status] ?? highest.status}
                  </Badge>
                )}
              </div>
              {highest ? (
                <div className="mt-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-lg font-bold text-heading">
                      {formatCurrencyINR(highest.amount)}
                    </span>
                    <span className="font-mono text-xs text-primary">{highest.expenseNo}</span>
                  </div>
                  <p className="mt-1 text-xs text-body">
                    {highest.category}
                    {highest.vendor ? ` · ${highest.vendor}` : ""} ·{" "}
                    {formatExpenseDate(highest.date)}
                  </p>
                </div>
              ) : (
                <p className="mt-1.5 text-xs text-muted">No expenses in selected window.</p>
              )}
            </div>

            {/* Missing Documentation */}
            <div
              className={
                missingDocs > 0
                  ? "rounded-lg border border-warning/30 bg-warning/10 p-3.5"
                  : "rounded-lg border border-success/25 bg-success/10 p-3.5"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-heading">
                  Missing Proof or Invoice
                </span>
                <span
                  className={
                    missingDocs > 0
                      ? "text-sm font-bold text-warning"
                      : "text-sm font-bold text-success"
                  }
                >
                  {missingDocs}
                </span>
              </div>
              <p className="mt-1 text-xs text-body">
                {missingDocs > 0
                  ? `${missingDocs} expense${missingDocs === 1 ? " is" : "s are"} missing proof attachments or invoice reference.`
                  : "All expenses in this period have proof attachments and invoice numbers."}
              </p>
            </div>

            {/* Stale Pending */}
            <div
              className={
                (stale?.count ?? 0) > 0
                  ? "rounded-lg border border-danger/25 bg-danger/10 p-3.5"
                  : "rounded-lg border border-success/25 bg-success/10 p-3.5"
              }
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-heading">
                  Stale Pending (&gt;{stale?.thresholdDays ?? 15} days)
                </span>
                <span
                  className={
                    (stale?.count ?? 0) > 0
                      ? "text-sm font-bold text-danger"
                      : "text-sm font-bold text-success"
                  }
                >
                  {stale?.count ?? 0} ({formatCurrencyINR(stale?.totalAmount ?? 0)})
                </span>
              </div>
              <p className="mt-1 text-xs text-body">
                {(stale?.count ?? 0) > 0
                  ? `${stale?.count} pending expense${stale?.count === 1 ? "" : "s"} older than ${stale?.thresholdDays} days need settlement or review.`
                  : `No pending expenses older than ${stale?.thresholdDays ?? 15} days.`}
              </p>
            </div>
          </div>
        </ExpenseCardState>
      </CardContent>
    </Card>
  );
}

