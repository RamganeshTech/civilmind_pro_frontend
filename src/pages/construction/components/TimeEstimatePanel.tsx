import { useState } from "react";
import type { ConstructionInput, PriceInputs, ScheduleActivityView, ScheduleOptionsView } from "../types/construction.types";
import { useScheduleEstimate } from "../hooks/useConstruction";
import { formatNumber } from "../utils/format";
import { DraftBadge, Field, inputClass } from "./constructionControls";

const METHOD_LABEL: Record<ScheduleActivityView["method"], string> = { calibrated: "Site figure", standard: "Standard", companyFigure: "Company figure", costDerived: "From cost (low confidence)" };
const METHOD_CLASS: Record<ScheduleActivityView["method"], string> = { calibrated: "bg-emerald-100 text-emerald-900", standard: "bg-sky-100 text-sky-900", companyFigure: "bg-indigo-100 text-indigo-900", costDerived: "bg-amber-100 text-amber-900" };

const todayIso = (): string => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; };

/** Labour and time estimate: worker-days, working days per activity, critical path and a low-to-high range. */
export const TimeEstimatePanel = ({ organizationId, input, prices, isActive }: { organizationId: string; input: ConstructionInput; prices: PriceInputs | null; isActive: boolean }) => {
  const [options, setOptions] = useState<ScheduleOptionsView>({ startDate: todayIso(), workingDaysPerWeek: 6, defaultWorkers: null, weatherAllowancePercentage: 0, curingGapDays: 7, applyMonsoon: true });
  const estimate = useScheduleEstimate(organizationId, input, prices, options, isActive);
  const schedule = estimate.data?.schedule;
  const total = Math.max(1, schedule?.highWorkingDays ?? 1);
  const number = (value: string): number | null => { const parsed = Number(value); return value.trim() !== "" && Number.isFinite(parsed) ? parsed : null; };
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"><DraftBadge>DRAFT</DraftBadge> A planning aid for engineer review, not a programme to hold a contractor to. Weather, holidays, labour supply and approvals are not modelled.</div>
      <div className="grid gap-2 rounded-xl border border-gray-200 bg-white p-3 sm:grid-cols-3 lg:grid-cols-6">
        <Field label="Start date"><input type="date" className={inputClass} value={options.startDate ?? ""} onChange={(event) => setOptions({ ...options, startDate: event.target.value || null })} /></Field>
        <Field label="Workers on site" hint="Blank = from cost sheet"><input type="number" min={1} max={300} className={inputClass} value={options.defaultWorkers ?? ""} onChange={(event) => { const value = number(event.target.value); setOptions({ ...options, defaultWorkers: value === null ? null : Math.round(value) }); }} /></Field>
        <Field label="Working days a week"><select className={inputClass} value={options.workingDaysPerWeek} onChange={(event) => setOptions({ ...options, workingDaysPerWeek: Number(event.target.value) as 5 | 6 | 7 })}><option value={5}>5</option><option value={6}>6 (Sunday off)</option><option value={7}>7</option></select></Field>
        <Field label="Gap between slabs (days)" hint="Props and curing; engineer to confirm"><input type="number" min={0} max={28} className={inputClass} value={options.curingGapDays} onChange={(event) => { const value = number(event.target.value); if (value !== null) setOptions({ ...options, curingGapDays: Math.min(28, Math.max(0, Math.round(value))) }); }} /></Field>
        <Field label="Monsoon (Oct to Dec)" hint="Slows exposed work at efficiency 0.75 (0.70 to 0.80); needs a start date"><label className="flex h-[34px] items-center gap-1.5 text-sm"><input type="checkbox" checked={options.applyMonsoon} onChange={(event) => setOptions({ ...options, applyMonsoon: event.target.checked })} /> Apply</label></Field>
        <Field label="Extra weather allowance (%)"><input type="number" min={0} max={50} className={inputClass} value={options.weatherAllowancePercentage} onChange={(event) => { const value = number(event.target.value); if (value !== null) setOptions({ ...options, weatherAllowancePercentage: Math.min(50, Math.max(0, value)) }); }} /></Field>
      </div>
      {estimate.isError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">{estimate.error.message}</div>}
      {!schedule && !estimate.isError && <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-text-soft">Working out the labour and time…</div>}
      {schedule && (
        <>
          <div className="grid gap-2 sm:grid-cols-4">
            {[["Expected", `${schedule.totalWorkingDays} working days`], ["Range", `${schedule.lowWorkingDays} to ${schedule.highWorkingDays} days`], ["Weeks", `${formatNumber(schedule.calendarWeeks, 1)} (${options.workingDaysPerWeek}-day week)`], [schedule.finishDate ? "Finish" : "Labour", schedule.finishDate ?? `${formatNumber(schedule.totalWorkerDays, 0)} worker-days`]].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-gray-200 bg-white p-2.5"><p className="text-[10px] font-bold uppercase text-text-soft">{label}</p><p className="text-sm font-extrabold">{value}</p></div>
            ))}
          </div>
          <p className="text-xs text-text-soft">{schedule.calculation}</p>
          {schedule.notices.map((notice) => <p key={notice} className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">{notice}</p>)}
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white p-3">
            <div className="min-w-[640px] space-y-1.5">
              {schedule.activities.map((activity) => (
                <div key={activity.activityId} className="grid grid-cols-[170px_1fr_150px] items-center gap-2 text-xs">
                  <span className={`truncate ${activity.isCritical ? "font-extrabold" : ""}`} title={activity.basis}>{activity.name}</span>
                  <div className="relative h-5 rounded bg-gray-100" aria-label={`${activity.name}: day ${activity.startDay} to ${activity.finishDay}`}>
                    <div className={`absolute top-0 h-5 rounded ${activity.isCritical ? "bg-gradient-to-r from-orange-500 to-pink-600" : "bg-teal-600"}`} style={{ left: `${(activity.startDay / total) * 100}%`, width: `${Math.max(0.8, (activity.durationDays / total) * 100)}%` }} />
                  </div>
                  <span className="tabular-nums text-text-soft">{activity.durationDays} d · {formatNumber(activity.workerDays, 0)} wd · {activity.workers} w</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-text-soft">Orange = longest chain of dependent work (critical path). d = working days, wd = worker-days, w = workers on the activity.</p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead className="bg-gray-50 text-[10px] uppercase text-text-soft"><tr><th className="p-2">Activity</th><th className="p-2">Basis of labour</th><th className="p-2 text-right">Worker-days</th><th className="p-2 text-right">Days (low to high)</th></tr></thead>
              <tbody>{schedule.activities.map((activity) => (
                <tr key={activity.activityId} className="border-t border-gray-100"><td className="p-2 font-semibold">{activity.name}</td><td className="p-2"><span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${METHOD_CLASS[activity.method]}`}>{METHOD_LABEL[activity.method]}</span></td><td className="p-2 text-right tabular-nums">{formatNumber(activity.workerDays, 1)}</td><td className="p-2 text-right tabular-nums">{activity.durationDays} ({activity.lowDays} to {activity.highDays}){activity.monsoonDays > 0 ? ` · ${activity.monsoonDays} in monsoon` : ""}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <details className="rounded-xl border border-gray-200 bg-white p-3 text-xs"><summary className="cursor-pointer font-bold">Assumptions behind this estimate</summary><ul className="mt-2 list-disc space-y-1 pl-5">{schedule.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}</ul></details>
        </>
      )}
    </div>
  );
};
