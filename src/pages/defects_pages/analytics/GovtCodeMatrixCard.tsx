import { BookOpen } from "lucide-react";
import { useGetGovtCodeMatrix } from "../../../api_service/defect_api/defectAnalyticsApi";
import { Card, CardContent, CardHeader } from "../../../components/ui/Card";
import { cn } from "../../../lib/cn";
import { AnalyticsCardState, SEVERITY_HEX } from "./AnalyticsCardPrimitives";

interface GovtCodeMatrixCardProps {
  projectId?: string;
  stage?: string;
}

const DOT_STYLES = {
  Critical: { bg: "bg-[#FCEBEB] text-[#A32D2D]", code: "C" },
  Major: { bg: "bg-[#FAEEDA] text-[#854F0B]", code: "M" },
  Minor: { bg: "bg-[#FFFDE0] text-[#7a5600]", code: "m" },
};

export function GovtCodeMatrixCard({ projectId, stage }: GovtCodeMatrixCardProps) {
  const { data, isLoading, isError, error } = useGetGovtCodeMatrix(projectId, stage);
  const codes = data?.codes ?? [];
  const untaggedCount = data?.untaggedCount ?? 0;
  const topCode = codes[0];

  return (
    <Card className="h-full">
      <CardHeader
        title="IS / Govt Code Violation Matrix"
        subtitle="Each badge = 1 defect"
        icon={<BookOpen className="size-4 text-[#5B50C8]" />}
      />
      <CardContent>
        <AnalyticsCardState
          isLoading={isLoading}
          isError={isError}
          error={error}
          isEmpty={codes.length === 0 && untaggedCount === 0}
          emptyMessage="No defects found for code violation tracking."
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-4 text-xs text-body">
              {(["Critical", "Major", "Minor"] as const).map((sev) => (
                <div key={sev} className="flex items-center gap-1.5">
                  <span
                    className="size-2.5 rounded-sm"
                    style={{ backgroundColor: SEVERITY_HEX[sev] }}
                    aria-hidden="true"
                  />
                  <span>{sev}</span>
                </div>
              ))}
            </div>
            {untaggedCount > 0 && (
              <span className="rounded-full border border-border bg-surface-hover px-2.5 py-0.5 text-[11px] font-medium text-muted">
                {untaggedCount} untagged
              </span>
            )}
          </div>

          {codes.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-page/40 px-4 py-6 text-center text-xs text-muted">
              All {untaggedCount} active defect{untaggedCount === 1 ? "" : "s"} currently have no Govt / IS code tagged.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {codes.map((row) => (
                <div
                  key={row.govtCode}
                  className="flex flex-wrap items-center gap-2.5 rounded-md border border-border/60 bg-page/30 px-2.5 py-1.5"
                >
                  <span
                    className="w-40 shrink-0 truncate rounded bg-[#EEEDFE] px-2 py-0.5 font-mono text-[11px] font-medium text-[#5B50C8]"
                    title={row.govtCode}
                  >
                    {row.govtCode}
                  </span>
                  <div className="flex flex-1 flex-wrap items-center gap-1">
                    {row.defects.map((d) => {
                      const style = DOT_STYLES[d.severity] ?? DOT_STYLES.Minor;
                      return (
                        <span
                          key={d._id}
                          title={`${d.defectNo}: ${d.description || d.severity}`}
                          className={cn(
                            "inline-flex size-5 items-center justify-center rounded text-[10px] font-bold",
                            style.bg
                          )}
                        >
                          {style.code}
                        </span>
                      );
                    })}
                  </div>
                  <span className="w-6 shrink-0 text-right text-xs font-bold text-heading">
                    {row.total}
                  </span>
                </div>
              ))}
            </div>
          )}

          {topCode && (
            <div className="mt-3 rounded-lg border border-[#5B50C8]/25 bg-[#EEEDFE] px-3 py-2 text-xs text-[#3C3489]">
              <strong>{topCode.govtCode}</strong> is the most frequently violated code ({topCode.total}{" "}
              defect{topCode.total === 1 ? "" : "s"}).
            </div>
          )}
        </AnalyticsCardState>
      </CardContent>
    </Card>
  );
}

