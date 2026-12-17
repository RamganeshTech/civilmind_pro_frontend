import { CalendarDays } from "lucide-react";
import { useGetDefectTimelineTrend } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState } from "./AnalyticsCardPrimitives";

interface DefectDailyCalendarCardProps {
  projectId?: string;
  stage?: string;
  month?: string;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function formatMonthLabel(monthStr?: string): string {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return "Current Month";
  const [y, m] = monthStr.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function getMondayStartOffset(monthStr: string): number {
  if (!/^\d{4}-\d{2}$/.test(monthStr)) return 0;
  const [y, m] = monthStr.split("-").map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); // 0=Sun..6=Sat
  return (utcDay + 6) % 7; // 0=Mon..6=Sun
}

export function DefectDailyCalendarCard({
  projectId,
  stage,
  month,
}: DefectDailyCalendarCardProps) {
  const { data, isLoading, isError, error } = useGetDefectTimelineTrend(projectId, stage, month);

  const dailyActivity = data?.dailyActivity ?? [];
  const activeMonth = data?.month ?? month ?? "";
  const leadingBlanks = getMondayStartOffset(activeMonth);

  const recentEvents = dailyActivity
    .filter((d) => d.raised > 0 || d.closed > 0)
    .slice(-5)
    .reverse();

  return (
    <Card className="h-full">
      <CardHeader
        title={`Defects Daily Calendar (${formatMonthLabel(activeMonth)})`}
        subtitle="Daily raised & closed activity"
        icon={<CalendarDays className="size-4 text-primary" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={dailyActivity.length === 0}
          emptyMessage="No daily calendar data available."
        >
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="pb-1 text-[10px] font-medium text-muted">
                {wd}
              </div>
            ))}
            {Array.from({ length: leadingBlanks }).map((_, i) => (
              <div key={`blank-${i}`} className="h-7 rounded" aria-hidden="true" />
            ))}
            {dailyActivity.map((bucket) => {
              const dayNum = Number(bucket.date.split("-")[2]);
              const hasClosed = bucket.closed > 0;
              const hasRaised = bucket.raised > 0;

              let cellStyle = "bg-surface-hover text-muted";
              if (hasClosed && !hasRaised) {
                cellStyle = "bg-success/20 text-success font-semibold";
              } else if (bucket.raised >= 2) {
                cellStyle = "bg-[#FF8080] text-white font-semibold";
              } else if (bucket.raised === 1) {
                cellStyle = "bg-[#FFD9D9] text-[#A32D2D] font-semibold";
              }

              return (
                <div
                  key={bucket.date}
                  title={`${bucket.date}: ${bucket.raised} raised, ${bucket.closed} closed`}
                  className={cn(
                    "relative flex h-7 items-center justify-center rounded text-[11px] transition-transform hover:scale-105",
                    cellStyle
                  )}
                >
                  {dayNum}
                  {hasClosed && hasRaised && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0.5 top-0.5 size-1.5 rounded-full bg-success"
                    />
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-muted">
            <span>Activity:</span>
            <span className="inline-flex items-center gap-1">
              <span className="size-3 rounded-sm bg-surface-hover border border-border" /> None
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-3 rounded-sm bg-[#FFD9D9]" /> 1 raised
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-3 rounded-sm bg-[#FF8080]" /> 2+ raised
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-3 rounded-sm bg-success/30" /> Closed
            </span>
          </div>

          <div className="mt-4 border-t border-border pt-3">
            <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
              Activity Log
            </h3>
            {recentEvents.length === 0 ? (
              <p className="text-xs text-muted">No raised or closed activity recorded in this month.</p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {recentEvents.map((ev) => (
                  <div key={ev.date} className="flex items-center gap-2 text-xs text-body">
                    <span className="w-20 shrink-0 font-mono text-[11px] text-primary">
                      {ev.date.slice(5)}
                    </span>
                    <span
                      className={cn(
                        "size-1.5 shrink-0 rounded-full",
                        ev.raised > 0 ? "bg-danger" : "bg-success"
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {ev.raised > 0 ? `${ev.raised} raised` : ""}
                      {ev.raised > 0 && ev.closed > 0 ? " · " : ""}
                      {ev.closed > 0 ? `${ev.closed} closed` : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

