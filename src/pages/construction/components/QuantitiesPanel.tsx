import { useMemo } from "react";
import type { QuantitiesAndCost, QuantityLine } from "../types/construction.types";
import { formatNumber, formatRupees } from "../utils/format";
import { DraftBadge } from "./constructionControls";

/** Bill of quantities from the model, rated from CivilMind's material rates (sample rates where CivilMind has none). */
export const QuantitiesPanel = ({ quantities }: { quantities: QuantitiesAndCost }) => {
  const groups = useMemo(() => {
    const map = new Map<string, QuantityLine[]>();
    for (const line of quantities.lines) map.set(line.group, [...(map.get(line.group) ?? []), line]);
    return [...map.entries()];
  }, [quantities.lines]);
  const sampleCount = quantities.lines.filter((line) => line.rateSource === "sample").length;
  const { crew } = quantities;
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">{quantities.rateNotice} {sampleCount > 0 && <DraftBadge>{sampleCount} of {quantities.lines.length} rates are sample figures</DraftBadge>}</div>
      <div className="grid gap-2 sm:grid-cols-4">
        {[["Built-up area", `${formatNumber(quantities.builtUpAreaSquareFeet, 0)} sq ft`], ["Estimate", formatRupees(quantities.total)], ["Cost per sq ft", formatRupees(quantities.costPerSquareFoot)], ["Contingency", `${quantities.contingencyPercentage}% = ${formatRupees(quantities.contingency)}`]].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-gray-200 bg-white p-2.5"><p className="text-[10px] font-bold uppercase text-text-soft">{label}</p><p className="text-sm font-extrabold">{value}</p></div>
        ))}
      </div>
      {groups.map(([group, lines]) => (
        <div key={group} className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full min-w-[640px] text-left text-xs">
            <caption className="bg-gray-50 px-3 py-1.5 text-left text-[11px] font-black uppercase tracking-wide text-indigo-800">{group} · {formatRupees(lines.reduce((sum, line) => sum + line.amount, 0))}</caption>
            <thead className="text-[10px] uppercase text-text-soft"><tr><th className="px-3 py-1">Item</th><th className="px-2 py-1 text-right">Qty</th><th className="px-2 py-1">Unit</th><th className="px-2 py-1 text-right">Rate</th><th className="px-2 py-1 text-right">Amount</th><th className="px-2 py-1">Basis</th></tr></thead>
            <tbody>{lines.map((line) => (
              <tr key={line.lineId} className="border-t border-gray-100 align-top">
                <td className="px-3 py-1.5 font-semibold">{line.item}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{formatNumber(line.quantity)}</td>
                <td className="px-2 py-1.5">{line.unit}</td>
                <td className="px-2 py-1.5 text-right tabular-nums">{formatRupees(line.rate)} {line.rateSource === "sample" && <DraftBadge>SAMPLE</DraftBadge>}</td>
                <td className="px-2 py-1.5 text-right font-bold tabular-nums">{formatRupees(line.amount)}</td>
                <td className="px-2 py-1.5 text-gray-600">{line.basis}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ))}
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full text-left text-xs">
            <caption className="bg-gray-50 px-3 py-1.5 text-left text-[11px] font-black uppercase tracking-wide text-indigo-800">Materials to source</caption>
            <tbody>{quantities.materials.map((material) => (
              <tr key={material.materialKey} className="border-t border-gray-100"><td className="px-3 py-1.5 font-semibold">{material.name}</td><td className="px-2 py-1.5 text-right tabular-nums">{formatNumber(material.quantity)} {material.unit}</td><td className="px-2 py-1.5 text-gray-600">{material.basis}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 text-xs">
          <p className="text-[11px] font-black uppercase tracking-wide text-indigo-800">Workers: own crew or local?</p>
          <p className="mt-1">{formatNumber(crew.manDays, 0)} man-days · crew of {crew.crewSize} · about {formatNumber(crew.durationMonths, 1)} months</p>
          <p>Local crew: <b>{formatRupees(crew.localCrewCost)}</b> · Own crew: <b>{formatRupees(crew.ownCrewCost)}</b> (extra {formatRupees(crew.ownCrewExtraPerManDay)} per man-day)</p>
          <p className="mt-1 text-sm font-extrabold text-emerald-800">{crew.recommendation === "local" ? "Use local workers" : "Take our own crew"}{crew.difference !== 0 ? ` · saves ${formatRupees(Math.abs(crew.difference))}` : ""}</p>
          <pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded bg-gray-50 p-2 text-[11px]">{crew.calculation}</pre>
        </div>
      </div>
    </div>
  );
};
