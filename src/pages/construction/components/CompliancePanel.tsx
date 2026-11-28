import { AlertTriangle, CheckCircle2, CircleHelp, Info, XCircle } from "lucide-react";
import type { ComplianceReport, RuleResult, RuleStatus } from "../types/construction.types";
import { OVERALL_LABELS } from "../types/constructionLabels";
import { DraftBadge } from "./constructionControls";

const STATUS: Record<RuleStatus, { label: string; className: string; Icon: typeof Info }> = {
  pass: { label: "Pass", className: "bg-emerald-50 text-emerald-800 border-emerald-200", Icon: CheckCircle2 },
  fail: { label: "Fails", className: "bg-red-50 text-red-800 border-red-200", Icon: XCircle },
  warn: { label: "Check", className: "bg-amber-50 text-amber-900 border-amber-200", Icon: AlertTriangle },
  info: { label: "Note", className: "bg-sky-50 text-sky-900 border-sky-200", Icon: Info },
  notChecked: { label: "Needs data", className: "bg-gray-50 text-gray-700 border-gray-200", Icon: CircleHelp },
};
const ORDER: RuleStatus[] = ["fail", "warn", "notChecked", "info", "pass"];

const ResultRow = ({ result }: { result: RuleResult }) => {
  const style = STATUS[result.status];
  return (
    <details className={`rounded-xl border ${style.className}`}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-3 py-2 text-sm">
        <style.Icon size={16} aria-hidden="true" />
        <span className="font-bold">{style.label}</span>
        <span className="min-w-0 flex-1 font-semibold">{result.title}</span>
        <span className="text-[11px] opacity-75">{result.clause}</span>
        {result.dataStatus === "draft" && <DraftBadge />}
      </summary>
      <div className="space-y-1 border-t border-black/5 bg-white/70 px-3 py-2 text-xs text-gray-800">
        {result.required && <p><b>Asked:</b> {result.required}</p>}
        {result.provided && <p><b>Design has:</b> {result.provided}</p>}
        {result.calculation && <p className="whitespace-pre-wrap font-mono text-[11px]"><b className="font-sans">Working:</b> {result.calculation}</p>}
        {result.note && <p className="text-gray-600">{result.note}</p>}
      </div>
    </details>
  );
};

/** The rule results with their working. The verdict is never "compliant": an engineer and the authority decide that. */
export const CompliancePanel = ({ report }: { report: ComplianceReport }) => {
  const sorted = [...report.results].sort((first, second) => ORDER.indexOf(first.status) - ORDER.indexOf(second.status));
  const tone = report.overall === "hasFailures" ? "border-red-300 bg-red-50 text-red-900" : report.overall === "needsReview" ? "border-amber-300 bg-amber-50 text-amber-900" : "border-emerald-300 bg-emerald-50 text-emerald-900";
  return (
    <div className="space-y-3">
      <div className={`rounded-xl border p-3 ${tone}`}>
        <p className="text-sm font-black">{OVERALL_LABELS[report.overall]}</p>
        <p className="text-xs">{report.overallMessage}</p>
        <p className="mt-1 text-[11px] opacity-80">{report.categoryLabel} · pack {report.packId} v{report.packVersion} {report.packDataStatus === "draft" ? <DraftBadge>DRAFT DATA: NOT YET CONFIRMED BY A LICENSED ENGINEER</DraftBadge> : null}</p>
        <p className="mt-1 text-[11px]">{report.counts.pass} pass · {report.counts.fail} fail · {report.counts.warn} check · {report.counts.notChecked} need data · {report.counts.info} notes</p>
      </div>
      <div className="space-y-1.5">{sorted.map((result) => <ResultRow key={result.ruleId} result={result} />)}</div>
    </div>
  );
};
