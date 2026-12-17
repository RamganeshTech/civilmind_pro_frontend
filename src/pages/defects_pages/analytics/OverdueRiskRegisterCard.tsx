import { AlertOctagon } from "lucide-react";
import {
  useGetOverdueRiskRegister,
  type IRiskRegisterItem,
} from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState, formatShortDate } from "./AnalyticsCardPrimitives";

interface OverdueRiskRegisterCardProps {
  projectId?: string;
  stage?: string;
}

function RiskGroup({
  title,
  items,
  tone,
}: {
  title: string;
  items: IRiskRegisterItem[];
  tone: "high" | "med" | "low";
}) {
  if (items.length === 0) return null;

  const boxStyle =
    tone === "high"
      ? "border-danger/25 bg-danger/10"
      : tone === "med"
        ? "border-warning/30 bg-warning/10"
        : "border-success/25 bg-success/10";
  const rightTextStyle =
    tone === "high" ? "text-danger" : tone === "med" ? "text-warning" : "text-success";

  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">{title}</h3>
      {items.slice(0, 4).map((item) => (
        <div
          key={item._id}
          className={cn(
            "flex items-center gap-2.5 rounded-lg border px-3 py-2 text-xs",
            boxStyle
          )}
        >
          <span className="w-24 shrink-0 font-mono text-[11px] font-semibold text-heading">
            {item.defectNo}
          </span>
          <span className="min-w-0 flex-1 truncate text-body" title={item.description ?? ""}>
            {item.description || item.severity}
            {item.assignedToName ? ` · ${item.assignedToName}` : ""}
          </span>
          <span className={cn("shrink-0 text-[11px] font-semibold", rightTextStyle)}>
            {tone === "high"
              ? `${item.daysOverdue}d overdue`
              : `Due ${formatShortDate(item.dueDate)}`}
          </span>
        </div>
      ))}
      {items.length > 4 && (
        <p className="text-right text-[10px] text-muted">+{items.length - 4} more</p>
      )}
    </div>
  );
}

export function OverdueRiskRegisterCard({ projectId, stage }: OverdueRiskRegisterCardProps) {
  const { data, isLoading, isError, error } = useGetOverdueRiskRegister(projectId, stage);

  const overdue = data?.overdue ?? [];
  const dueSoon = data?.dueSoon ?? [];
  const underControl = data?.underControl ?? [];
  const totalOpen = overdue.length + dueSoon.length + underControl.length;

  return (
    <Card className="h-full">
      <CardHeader
        title="Overdue Risk Register"
        subtitle={`${data?.overdueCount ?? 0} overdue · ${data?.dueSoonCount ?? 0} due soon`}
        icon={<AlertOctagon className="size-4 text-danger" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={totalOpen === 0}
          emptyMessage="No open defects in the risk register."
        >
          <div className="flex flex-col gap-3.5">
            <RiskGroup title="Overdue — Action Required" items={overdue} tone="high" />
            <RiskGroup title="Due Within 3 Days" items={dueSoon} tone="med" />
            <RiskGroup title="Under Control" items={underControl} tone="low" />
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

