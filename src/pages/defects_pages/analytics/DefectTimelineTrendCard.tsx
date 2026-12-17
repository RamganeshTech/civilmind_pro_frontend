import { Activity } from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useGetDefectTimelineTrend } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { AnalyticsCardState } from "./AnalyticsCardPrimitives";

interface DefectTimelineTrendCardProps {
  projectId?: string;
  stage?: string;
  month?: string;
}

function formatMonthLabel(monthStr?: string): string {
  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) return "Current Month";
  const [y, m] = monthStr.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1, 1));
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function DefectTimelineTrendCard({
  projectId,
  stage,
  month,
}: DefectTimelineTrendCardProps) {
  const { data, isLoading, isError, error } = useGetDefectTimelineTrend(projectId, stage, month);

  const weeklyTrend = data?.weeklyTrend ?? [];
  const totalRaised = weeklyTrend.reduce((sum, w) => sum + w.raised, 0);
  const totalClosed = weeklyTrend.reduce((sum, w) => sum + w.closed, 0);
  const displayMonth = formatMonthLabel(data?.month ?? month);

  return (
    <Card className="h-full">
      <CardHeader
        title={`Weekly Defect Trend — ${displayMonth}`}
        subtitle="Raised vs Closed per week"
        icon={<Activity className="size-4 text-[#1D9E75]" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={weeklyTrend.length === 0}
          emptyMessage="No weekly trend data available for this month."
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weeklyTrend} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis
                  dataKey="weekLabel"
                  tick={{ fontSize: 10, fill: "#6B7280" }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#6B7280" }}
                  tickLine={false}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line
                  type="monotone"
                  dataKey="raised"
                  name="Raised"
                  stroke="#D94040"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="closed"
                  name="Closed"
                  stroke="#2EA84A"
                  strokeWidth={2.5}
                  strokeDasharray="5 3"
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="inprogress"
                  name="In Progress"
                  stroke="#EF9F27"
                  strokeWidth={2}
                  strokeDasharray="3 3"
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div
            className={
              totalRaised > totalClosed
                ? "mt-3 rounded-lg border border-danger/25 bg-danger/10 px-3 py-2 text-xs text-danger"
                : "mt-3 rounded-lg border border-success/25 bg-success/10 px-3 py-2 text-xs text-success"
            }
          >
            {totalRaised === 0 && totalClosed === 0 ? (
              <span>No defects raised or closed during {displayMonth}.</span>
            ) : totalRaised > totalClosed ? (
              <span>
                <strong>Defect raising rate outpacing closure:</strong> {totalRaised} raised vs{" "}
                {totalClosed} closed in {displayMonth}.
              </span>
            ) : (
              <span>
                <strong>Closure keeping pace:</strong> {totalClosed} closed vs {totalRaised} raised
                in {displayMonth}.
              </span>
            )}
          </div>
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

