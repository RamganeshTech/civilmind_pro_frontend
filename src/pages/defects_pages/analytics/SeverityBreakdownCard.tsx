import { Clock } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { useGetDefectSeverityBreakdown } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { AnalyticsCardState, SEVERITY_HEX, STATUS_HEX } from "./AnalyticsCardPrimitives";

interface SeverityBreakdownCardProps {
  projectId?: string;
  stage?: string;
}

export function SeverityBreakdownCard({ projectId, stage }: SeverityBreakdownCardProps) {
  const { data, isLoading, isError, error } = useGetDefectSeverityBreakdown(projectId, stage);

  const totalDefects = data?.totalDefects ?? 0;
  const breakdown = data?.breakdown ?? [];
  const criticalTotal = data?.criticalTotal ?? 0;
  const criticalByStatus = data?.criticalByStatus ?? [];

  const pieData = breakdown.filter((item) => item.count > 0);

  return (
    <Card className="h-full">
      <CardHeader
        title="Severity Breakdown"
        subtitle={`${totalDefects} total defects`}
        icon={<Clock className="size-4 text-warning" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={totalDefects === 0}
          emptyMessage="No defects found for severity breakdown."
        >
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-36 w-36 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="count"
                    nameKey="severity"
                    innerRadius={42}
                    outerRadius={58}
                    paddingAngle={2}
                    stroke="none"
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.severity} fill={SEVERITY_HEX[entry.severity]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown, name: unknown) => [
                      `${String(value)} defects`,
                      String(name),
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-heading">{totalDefects}</span>
                <span className="text-[10px] text-muted">defects</span>
              </div>
            </div>

            <div className="w-full flex-1 divide-y divide-border">
              {breakdown.map((item) => (
                <div key={item.severity} className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0">
                  <span
                    className="size-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: SEVERITY_HEX[item.severity] }}
                    aria-hidden="true"
                  />
                  <span className="flex-1 text-xs font-medium text-body">{item.severity}</span>
                  <span className="text-xs font-semibold text-heading">{item.count}</span>
                  <span className="w-9 text-right text-[11px] text-muted">{item.percentage}%</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Critical by Status
              </span>
              <span className="text-[11px] font-medium text-muted">
                {criticalTotal} critical
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {criticalByStatus.map((row) => (
                <div key={row.status} className="flex items-center gap-2.5">
                  <span className="w-24 shrink-0 text-xs text-body">{row.label}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${row.percentage}%`,
                        backgroundColor: STATUS_HEX[row.status] ?? "#1C3F5F",
                      }}
                    />
                  </div>
                  <span className="w-7 text-right text-xs font-semibold text-heading">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

