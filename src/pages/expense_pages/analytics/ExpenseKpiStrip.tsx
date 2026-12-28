import {
  useGetExpenseKpis,
  useGetExpenseSummary,
  type IExpenseAnalyticsFilterParams,
} from "../../../api_service/expense_api/expenseAnalyticsApi";
import { Notice } from "../../../components/ui/Notice";
import { Skeleton } from "../../../components/ui/Skeleton";
import { cn } from "../../../lib/cn";
import { formatCurrencyINR } from "./ExpenseAnalyticsPrimitives";

interface ExpenseKpiStripProps {
  filters: IExpenseAnalyticsFilterParams;
}

interface KpiCardItem {
  label: string;
  value: string | number;
  sub: string;
  accentClass: string;
  trendText?: string;
  trendTone?: "danger" | "success" | "neutral";
}

export function ExpenseKpiStrip({ filters }: ExpenseKpiStripProps) {
  const summaryQuery = useGetExpenseSummary(filters);
  const kpisQuery = useGetExpenseKpis(filters);

  if (summaryQuery.isLoading || kpisQuery.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, idx) => (
          <Skeleton key={idx} className="h-24 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (summaryQuery.isError || kpisQuery.isError) {
    const err = summaryQuery.error || kpisQuery.error;
    return (
      <Notice tone="danger" title="Failed to load expense KPIs">
        <span>{err?.message || "Unable to load expense summary and KPIs."}</span>
      </Notice>
    );
  }

  const summary = summaryQuery.data;
  const kpis = kpisQuery.data;
  const pctChange = kpis?.spendOverview?.percentChangeVsPreviousPeriod;
  const topCat = kpis?.whereMoneyIsGoing?.topCategory;
  const topProj = kpis?.whereMoneyIsGoing?.topProject;
  const missingDocs = kpis?.riskFlags?.missingDocumentationCount ?? 0;
  const stale = kpis?.riskFlags?.stalePendingExpenses;
  const highest = kpis?.riskFlags?.highestSingleExpense;

  const cards: KpiCardItem[] = [
    {
      label: "Total Spend",
      value: formatCurrencyINR(summary?.totalAmount ?? 0),
      sub: `${summary?.totalCount ?? 0} expense${(summary?.totalCount ?? 0) === 1 ? "" : "s"}`,
      accentClass: "bg-primary",
      trendText:
        pctChange !== null && pctChange !== undefined
          ? `${pctChange > 0 ? "+" : ""}${pctChange}% vs prev`
          : undefined,
      trendTone: pctChange !== null && pctChange !== undefined && pctChange > 0 ? "danger" : "success",
    },
    {
      label: "Avg Expense",
      value: formatCurrencyINR(summary?.averageAmount ?? 0),
      sub: `Period: ${filters.period ?? "month"}`,
      accentClass: "bg-[#1D9E75]",
    },
    {
      label: "Top Category",
      value: topCat ? topCat.category : "—",
      sub: topCat
        ? `${formatCurrencyINR(topCat.totalAmount)} (${topCat.percentOfTotal}%)`
        : "No expenses in window",
      accentClass: "bg-[#5B50C8]",
    },
    {
      label: filters.projectId && filters.projectId !== "all" ? "Highest Single" : "Top Project",
      value:
        filters.projectId && filters.projectId !== "all"
          ? highest
            ? formatCurrencyINR(highest.amount)
            : "—"
          : topProj
            ? topProj.projectName
            : "—",
      sub:
        filters.projectId && filters.projectId !== "all"
          ? highest
            ? `${highest.expenseNo} · ${highest.category}`
            : "No expenses"
          : topProj
            ? `${formatCurrencyINR(topProj.totalAmount)} (${topProj.count} items)`
            : "No project spend",
      accentClass: "bg-[#0369A1]",
    },
    {
      label: "Missing Docs",
      value: missingDocs,
      sub: "Missing proof or invoice",
      accentClass: "bg-[#EF9F27]",
      trendText: missingDocs > 0 ? "Review" : "Complete",
      trendTone: missingDocs > 0 ? "danger" : "success",
    },
    {
      label: `Stale Pending (${stale?.thresholdDays ?? 15}d+)`,
      value: stale?.count ?? 0,
      sub: formatCurrencyINR(stale?.totalAmount ?? 0),
      accentClass: "bg-[#D94040]",
      trendText: (stale?.count ?? 0) > 0 ? "Action" : "Clear",
      trendTone: (stale?.count ?? 0) > 0 ? "danger" : "success",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {cards.map((card) => (
        <div
          key={card.label}
          className="relative overflow-hidden rounded-xl border border-border bg-surface p-3.5 shadow-sm transition-shadow hover:shadow-md"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted">
              {card.label}
            </span>
            {card.trendText && (
              <span
                className={cn(
                  "shrink-0 text-[10px] font-semibold",
                  card.trendTone === "danger"
                    ? "text-danger"
                    : card.trendTone === "success"
                      ? "text-success"
                      : "text-muted"
                )}
              >
                {card.trendText}
              </span>
            )}
          </div>
          <div
            className="mt-1.5 truncate text-xl font-bold leading-tight text-heading"
            title={String(card.value)}
          >
            {card.value}
          </div>
          <p className="mt-1 truncate text-[11px] text-muted" title={card.sub}>
            {card.sub}
          </p>
          <span
            aria-hidden="true"
            className={cn("absolute inset-x-0 bottom-0 h-[3px]", card.accentClass)}
          />
        </div>
      ))}
    </div>
  );
}

