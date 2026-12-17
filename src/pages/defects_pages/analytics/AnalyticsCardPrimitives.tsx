import type { ReactNode } from "react";
import { Notice } from "../../../components/ui/Notice";
import { Skeleton } from "../../../components/ui/Skeleton";
import type { DefectSeverity, DefectStatus } from "../../../api_service/defect_api/defectApi";

export const SEVERITY_HEX: Record<DefectSeverity, string> = {
  Critical: "#D94040",
  Major: "#EF9F27",
  Minor: "#D4C000",
};

export const STATUS_HEX: Record<DefectStatus, string> = {
  open: "#D94040",
  inprogress: "#EF9F27",
  rectified: "#5B50C8",
  closed: "#2EA84A",
};

export const STATUS_LABEL: Record<DefectStatus, string> = {
  open: "Open",
  inprogress: "In Progress",
  rectified: "Rectified",
  closed: "Closed",
};

export function AnalyticsSectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 pt-2">
      <h2 className="shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">
        {title}
      </h2>
      <div className="h-px flex-1 bg-border" aria-hidden="true" />
    </div>
  );
}

interface AnalyticsCardStateProps {
  isLoading: boolean;
  isError: boolean;
  error?: Error | null;
  isEmpty?: boolean;
  emptyMessage?: string;
  skeletonHeightClass?: string;
  children: ReactNode;
}

export function AnalyticsCardState({
  isLoading,
  isError,
  error,
  isEmpty = false,
  emptyMessage = "No defect data available for the selected filters.",
  skeletonHeightClass = "h-48",
  children,
}: AnalyticsCardStateProps) {
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2.5" aria-hidden="true">
        <Skeleton className={`w-full rounded-lg ${skeletonHeightClass}`} />
      </div>
    );
  }

  if (isError) {
    return (
      <Notice tone="danger" title="Failed to load analytics">
        <span>{error?.message || "Unable to fetch analytics data."}</span>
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

export function formatShortDate(dateValue: string | Date): string {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

