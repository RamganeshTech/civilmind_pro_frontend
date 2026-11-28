import type { ReactNode } from "react";
import type { StructurePreDesign } from "../types/construction.types";
import { formatNumber } from "../utils/format";

const Block = ({ title, headline, working }: { title: string; headline: ReactNode; working: string }) => (
  <details className="rounded-xl border border-gray-200 bg-white" open>
    <summary className="flex cursor-pointer flex-wrap items-baseline gap-2 px-3 py-2"><span className="text-sm font-extrabold text-text-strong">{title}</span><span className="text-sm text-indigo-800">{headline}</span></summary>
    <pre className="overflow-x-auto whitespace-pre-wrap border-t border-gray-100 bg-gray-50 px-3 py-2 text-[11px] leading-relaxed text-gray-800">{working}</pre>
  </details>
);

/** Pre-sizing with the sums shown. A licensed structural engineer designs and signs the real structure. */
export const StructurePanel = ({ structure }: { structure: StructurePreDesign }) => (
  <div className="space-y-2">
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">{structure.preliminaryNotice}</div>
    <div className="grid gap-2 sm:grid-cols-4">
      {[["Concrete", structure.concreteGrade], ["Steel", structure.steelGrade], ["Columns", `${structure.grid.columnCount} (${structure.grid.columnsAlongWidth} × ${structure.grid.columnsAlongDepth})`], ["Steel / sq ft", `${formatNumber(structure.steelKilogramsPerSquareFoot)} kg`]].map(([label, value]) => (
        <div key={label} className="rounded-xl border border-gray-200 bg-white p-2.5"><p className="text-[10px] font-bold uppercase text-text-soft">{label}</p><p className="text-sm font-extrabold">{value}</p></div>
      ))}
    </div>
    <Block title="Loads" headline={`Factored floor load ${formatNumber(structure.loads.floorFactoredKnPerSquareMetre)} kN/m²`} working={structure.loads.calculation} />
    <Block title="Slab" headline={`${structure.slab.overallDepthMillimetres} mm overall · ${structure.slab.isTwoWay ? "two-way" : "one-way"}`} working={structure.slab.calculation} />
    <Block title="Beam" headline={`${structure.beam.widthMillimetres} × ${structure.beam.overallDepthMillimetres} mm`} working={structure.beam.calculation} />
    <Block title="Column" headline={`${structure.column.widthMillimetres} × ${structure.column.depthMillimetres} mm · ${structure.column.barsText}`} working={structure.column.calculation} />
    <Block title="Footing" headline={`${structure.footing.sideMillimetres} × ${structure.footing.sideMillimetres} × ${structure.footing.depthMillimetres} mm`} working={structure.footing.calculation} />
    <Block title="Earthquake (IS 1893:2016)" headline={`Base shear ${formatNumber(structure.seismic.baseShearKilonewtons)} kN`} working={structure.seismic.calculation} />
    <Block title="Wind (IS 875 Part 3)" headline={`${formatNumber(structure.wind.pressureKnPerSquareMetre)} kN/m²`} working={structure.wind.calculation} />
    {structure.remarks.length > 0 && <ul className="list-disc space-y-0.5 pl-5 text-xs text-gray-700">{structure.remarks.map((remark) => <li key={remark}>{remark}</li>)}</ul>}
  </div>
);
