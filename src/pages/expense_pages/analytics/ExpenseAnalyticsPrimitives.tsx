import type { ReactNode } from "react";
import type { ExpenseMode, ExpenseStatus } from "../../../api_service/expense_api/expenseApi";
import { Notice } from "../../../components/ui/Notice";
import { Skeleton } from "../../../components/ui/Skeleton";

export const EXPENSE_STATUS_HEX: Record<ExpenseStatus, string> = {
  paid: "#2EA84A",
  pending: "#EF9F27",
  committed: "#1C3F5F",
};

export const EXPENSE_STATUS_LABEL: Record<ExpenseStatus, string> = {
  paid: "Paid",
  pending: "Pending",
  committed: "Committed",
};

export const EXPENSE_MODE_HEX: Record<ExpenseMode, string> = {
  bank_transfer: "#1C3F5F",
  upi: "#5B50C8",
  cheque: "#EF9F27",
  cash: "#1D9E75",
};

export const EXPENSE_MODE_LABEL: Record<ExpenseMode, string> = {
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  cheque: "Cheque",
  upi: "UPI",
};

export const CATEGORY_COLORS = [
  "#1C3F5F",
  "#1D9E75",
  "#5B50C8",
  "#EF9F27",
  "#0369A1",
  "#B94A3B",
  "#2EA84A",
  "#888780",
];

export function formatCurrencyINR(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatExpenseDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function ExpenseSectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <h2 className="shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">
        {title}
      </h2>
      <div className="h-px flex-1 bg-border" aria-hidden="true" />
    </div>
  );
}

interface ExpenseCardStateProps {
  isLoading: boolean;
  isError: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  skeletonHeightClass?: string;
  children: ReactNode;
}

export function ExpenseCardState({
  isLoading,
  isError,
  error,
  isEmpty = false,
  emptyMessage = "No expense data found for the selected filters.",
  skeletonHeightClass = "h-48",
  children,
}: ExpenseCardStateProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2.5" aria-hidden="true">
        <Skeleton className={`w-full rounded-lg ${skeletonHeightClass}`} />
      </div>
    );
  }

  if (isError) {
    return (
      <Notice tone="danger" title="Failed to load expense analytics">
        <span>{error?.message || "Unable to fetch expense analytics data."}</span>
      </Notice>
    );
  }

  if (isEmpty) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-page/40 px-4 py-8 text-center text-xs text-muted">
        {emptyMessage}
      </div>
    );
  }

  return <>{children}</>;
}

