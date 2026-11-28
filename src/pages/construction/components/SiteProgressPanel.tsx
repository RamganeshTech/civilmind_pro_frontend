import { EXTENSION_ADMIN_ROLES } from "../types/constructionEnums";
import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
// import { useGetRole } from "../integration/crmAdapters";
import type { QuantityLine } from "../types/construction.types";
import { useSiteProgress, useSiteProgressActions } from "../hooks/useConstruction";
import { formatNumber } from "../utils/format";
import { notifyError, notifySuccess } from "../utils/format";
import { DraftBadge, Field, inputClass, primaryButtonClass, secondaryButtonClass } from "./constructionControls";
import { useAuthData } from "../../../hooks/useAuthData";

const todayIso = (): string => { const now = new Date(); return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`; };
const HINTS: Record<string, string> = {
  "civil.shuttering": "Log one entry for a finished cycle: area fixed AND struck, with all the carpenter and helper days for both.",
  "civil.paint.internal": "Log the finished area with all coats (putty, primer, 2 emulsion) and all painter days.",
  "civil.waterproofing": "Log the finished area with both coats and all the days.",
  "civil.concrete.M25": "Log a pour: the concrete placed, with the mason days and all the helper days that day.",
};

/** Site progress: log the work actually done. From 2 entries per work item the studio learns its own output and replaces the table figure. */
export const SiteProgressPanel = ({ organizationId, designId, lines }: { organizationId: string; designId: string | null; lines: QuantityLine[] }) => {
  // const { role } = useGetRole();
    const { currentRole:role } = useAuthData();
  
  const canRemove = role !== null && (EXTENSION_ADMIN_ROLES as readonly string[]).includes(role);
  const progress = useSiteProgress(organizationId);
  const actions = useSiteProgressActions(organizationId);
  const [form, setForm] = useState({ workKey: "civil.brickwork", date: todayIso(), quantityDone: "", skilledWorkerDays: "", helperWorkerDays: "", note: "", forThisDesign: true });
  const data = progress.data;
  const chosen = data?.work.find((item) => item.workKey === form.workKey);
  const work = (key: string): string => data?.work.find((item) => item.workKey === key)?.description ?? key;
  const quantity = Number(form.quantityDone); const skilled = Number(form.skilledWorkerDays); const helpers = form.helperWorkerDays === "" ? 0 : Number(form.helperWorkerDays);
  const isReady = quantity > 0 && skilled >= 0.5 && helpers >= 0 && Number.isFinite(quantity + skilled + helpers);

  const planned = useMemo(() => {
    const map = new Map<string, { item: string; unit: string; quantity: number }>();
    for (const line of lines) { const current = map.get(line.rateKey); map.set(line.rateKey, { item: current ? `${current.item}; ${line.item}` : line.item, unit: line.unit, quantity: (current?.quantity ?? 0) + line.quantity }); }
    return map;
  }, [lines]);
  const shareDone = useMemo(() => {
    const done = new Map<string, number>();
    for (const entry of data?.entries ?? []) if (designId && entry.designId === designId) done.set(entry.workKey, (done.get(entry.workKey) ?? 0) + entry.quantityDone);
    return [...done.entries()].filter(([key]) => planned.has(key)).map(([key, value]) => { const plan = planned.get(key); const target = plan?.quantity ?? 0; return { key, item: plan?.item ?? key, unit: plan?.unit ?? "", target, value, percentage: target > 0 ? Math.round((value / target) * 100) : 0 }; });
  }, [data, designId, planned]);

  const submit = () => {
    actions.add.mutate({ workKey: form.workKey, date: form.date, quantityDone: quantity, skilledWorkerDays: skilled, helperWorkerDays: helpers, designId: form.forThisDesign ? designId : null, note: form.note }, {
      onSuccess: () => { notifySuccess("Entry recorded", "The figures below are updated."); setForm({ ...form, quantityDone: "", skilledWorkerDays: "", helperWorkerDays: "", note: "" }); },
      onError: (error) => notifyError(error, "Could not record the entry"),
    });
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-teal-300 bg-teal-50 p-3 text-xs text-teal-950"><DraftBadge>SITE FIGURES</DraftBadge> Log what was actually finished and how many worker-days it took. From 2 entries for the same work, the Time &amp; labour tab uses your own output instead of the table figure. Nothing here is estimated: it is what people type in.</div>
      <div className="grid gap-2 rounded-xl border border-gray-200 bg-white p-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="sm:col-span-2 lg:col-span-2"><Field label="Work done"><select className={inputClass} value={form.workKey} onChange={(event) => setForm({ ...form, workKey: event.target.value })}>{(data?.work ?? []).map((item) => <option key={item.workKey} value={item.workKey}>{item.description} ({item.unit})</option>)}</select></Field></div>
        <Field label="Date"><input type="date" className={inputClass} max={todayIso()} value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} /></Field>
        <Field label={`Quantity done${chosen ? ` (${chosen.unit})` : ""}`}><input type="number" min={0} step="any" className={inputClass} value={form.quantityDone} onChange={(event) => setForm({ ...form, quantityDone: event.target.value })} /></Field>
        <Field label="Skilled worker-days" hint="Full day 1, half day 0.5"><input type="number" min={0.5} step={0.5} className={inputClass} value={form.skilledWorkerDays} onChange={(event) => setForm({ ...form, skilledWorkerDays: event.target.value })} /></Field>
        <Field label="Helper worker-days"><input type="number" min={0} step={0.5} className={inputClass} value={form.helperWorkerDays} onChange={(event) => setForm({ ...form, helperWorkerDays: event.target.value })} /></Field>
        <div className="sm:col-span-3 lg:col-span-4"><Field label="Note (optional)" hint={HINTS[form.workKey]}><input className={inputClass} maxLength={300} value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="Where, which wall or floor, weather" /></Field></div>
        <div className="flex items-end gap-3 sm:col-span-3 lg:col-span-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold"><input type="checkbox" checked={form.forThisDesign} disabled={!designId} onChange={(event) => setForm({ ...form, forThisDesign: event.target.checked })} /> For this design{!designId ? " (save it first)" : ""}</label>
          <button type="button" className={primaryButtonClass} disabled={!isReady || actions.add.isPending} onClick={submit}>Record</button>
        </div>
      </div>
      {actions.add.isError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">{actions.add.error.message}</div>}
      {progress.isError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">{progress.error.message}</div>}

      {shareDone.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-3">
          <p className="mb-2 text-sm font-extrabold">Done against this design</p>
          <div className="space-y-1.5">{shareDone.map((row) => (
            <div key={row.key} className="grid grid-cols-[170px_1fr_150px] items-center gap-2 text-xs">
              <span className="truncate font-semibold" title={row.item}>{work(row.key)}</span>
              <div className="h-4 rounded bg-gray-100"><div className="h-4 rounded bg-gradient-to-r from-orange-500 to-pink-600" style={{ width: `${Math.min(100, row.percentage)}%` }} /></div>
              <span className="tabular-nums text-text-soft">{formatNumber(row.value, 1)} of {formatNumber(row.target, 1)} {row.unit} · {row.percentage}%</span>
            </div>
          ))}</div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <p className="p-3 pb-0 text-sm font-extrabold">Figures learned from site</p>
        <table className="mt-2 w-full min-w-[620px] text-left text-xs">
          <thead className="bg-gray-50 text-[10px] uppercase text-text-soft"><tr><th className="p-2">Work</th><th className="p-2 text-right">Entries</th><th className="p-2 text-right">Site output / skilled day</th><th className="p-2 text-right">Table figure</th><th className="p-2 text-right">Difference</th><th className="p-2">Used</th></tr></thead>
          <tbody>
            {(data?.figures ?? []).map((figure) => (
              <tr key={figure.workKey} className="border-t border-gray-100">
                <td className="p-2 font-semibold">{figure.description}</td><td className="p-2 text-right tabular-nums">{figure.entries}</td>
                <td className="p-2 text-right tabular-nums">{formatNumber(figure.outputPerSkilledDay, 2)} {figure.unit}{figure.lowest !== null && figure.highest !== null ? ` (${formatNumber(figure.lowest, 2)} to ${formatNumber(figure.highest, 2)})` : ""}</td>
                <td className="p-2 text-right tabular-nums">{figure.packOutput !== null ? formatNumber(figure.packOutput, 2) : "not set"}</td>
                <td className={`p-2 text-right tabular-nums font-bold ${figure.differencePercentage !== null && figure.differencePercentage < 0 ? "text-red-700" : "text-emerald-700"}`}>{figure.differencePercentage !== null ? `${figure.differencePercentage > 0 ? "+" : ""}${figure.differencePercentage}%` : "-"}</td>
                <td className="p-2">{figure.isUsed ? <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-900">Replaces table</span> : <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">Needs 2 entries</span>}</td>
              </tr>
            ))}
            {(data?.figures ?? []).length === 0 && <tr><td colSpan={6} className="p-4 text-center text-text-soft">No entries yet. The Time &amp; labour tab is using the table figures.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <p className="p-3 pb-0 text-sm font-extrabold">Entries ({data?.totalEntries ?? 0})</p>
        <table className="mt-2 w-full min-w-[620px] text-left text-xs">
          <thead className="bg-gray-50 text-[10px] uppercase text-text-soft"><tr><th className="p-2">Date</th><th className="p-2">Work</th><th className="p-2 text-right">Done</th><th className="p-2 text-right">Skilled / helper days</th><th className="p-2">Note</th><th className="p-2" /></tr></thead>
          <tbody>{(data?.entries ?? []).slice(0, 100).map((entry) => (
            <tr key={entry.entryId} className="border-t border-gray-100">
              <td className="p-2 tabular-nums">{entry.date}</td><td className="p-2 font-semibold">{work(entry.workKey)}</td><td className="p-2 text-right tabular-nums">{formatNumber(entry.quantityDone, 2)} {entry.unit}</td>
              <td className="p-2 text-right tabular-nums">{formatNumber(entry.skilledWorkerDays, 1)} / {formatNumber(entry.helperWorkerDays, 1)}</td><td className="p-2 text-text-soft">{entry.note}</td>
              <td className="p-2 text-right">{canRemove && <button type="button" className={secondaryButtonClass} aria-label="Remove this entry" disabled={actions.remove.isPending} onClick={() => actions.remove.mutate(entry.entryId, { onError: (error) => notifyError(error, "Could not remove it") })}><Trash2 size={13} aria-hidden="true" /></button>}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
};
