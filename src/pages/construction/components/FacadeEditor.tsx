import { useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { FACADE_COMPONENTS, FACADE_COMPONENT_BY_ID, FACADE_TEMPLATES, MAXIMUM_FACADE_PLACEMENTS, expandTemplate } from "../types/facadeCatalogue";
import type { FacadeComponentId, FacadePlacementInput, FacadeSideName, FacadeTemplate } from "../types/facadeCatalogue";
import type { ConstructionInput, DesignAnalysis, PriceInputs } from "../types/construction.types";
import { useAnalysis } from "../hooks/useConstruction";
import { formatRupees } from "../utils/format";
import { ElevationSheet, sheetGeometry } from "./ElevationSheet";
import { Field, NumberInput, SectionCard, SelectInput, secondaryButtonClass } from "./constructionControls";

const SIDES: readonly (readonly [FacadeSideName, string])[] = [["front", "Front"], ["rear", "Rear"], ["left", "Left"], ["right", "Right"]];
const ORDER = { fail: 0, warn: 1, info: 2 } as const;
const FLOOR_NAMES = ["Ground", "First", "Second", "Third", "Fourth", "Fifth"];

interface DragState { index: number; startX: number; startY: number; originalCentre: number; originalLevel: number; centre: number; level: number }

const cropFor = (analysis: DesignAnalysis, side: FacadeSideName): { x: number; y: number; width: number; height: number } => {
  const geometry = sheetGeometry(analysis, side);
  const { footprint, plot } = analysis.envelope;
  const left = geometry.originX + Math.min(0, -footprint.xMinMetres) * geometry.mm - 24;
  const right = geometry.originX + Math.max(geometry.facadeWidth, plot.widthMetres - footprint.xMinMetres) * geometry.mm + 40;
  const top = geometry.groundY - geometry.topExtent * geometry.mm - 20;
  return { x: left, y: top, width: right - left, height: geometry.groundY + 32 - top };
};

interface OptionCardProps { organizationId: string; input: ConstructionInput; prices: PriceInputs | null; template: FacadeTemplate; designName: string; onUse: (template: FacadeTemplate) => void }

/** One of the three options: the same building with a ready combination of parts, drawn and priced. */
const OptionCard = ({ organizationId, input, prices, template, designName, onUse }: OptionCardProps) => {
  const base = useAnalysis(organizationId, input, prices);
  const variantInput = useMemo<ConstructionInput | null>(() => {
    if (!base.data) return null;
    const facade = expandTemplate(template, { facadeWidthMetres: base.data.facade.facadeWidthMetres, upperFloors: input.building.upperFloors });
    return { ...input, building: { ...input.building, elevationStyle: template.style }, facade };
  }, [base.data, template, input]);
  const variant = useAnalysis(organizationId, variantInput ?? input, prices);
  const analysis = variantInput && !variant.isPlaceholderData ? variant.data : undefined;
  const crop = analysis ? cropFor(analysis, "front") : null;
  const addOn = analysis ? analysis.quantities.lines.filter((line) => line.item.startsWith("Facade:")).reduce((sum, line) => sum + line.amount, 0) : 0;
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-2.5" data-option={template.id}>
      <div className="overflow-hidden rounded-lg bg-sky-50">
        {analysis && crop
          ? <ElevationSheet analysis={analysis} style={template.style} side="front" mode="colour" designName={designName} frontFacing={input.plot.frontFacing} viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`} />
          : <div className="flex h-40 items-center justify-center text-xs text-text-soft">Drawing this option…</div>}
      </div>
      <p className="mt-1.5 text-sm font-extrabold text-text-strong">{template.label}</p>
      <p className="text-[11px] leading-snug text-text-soft">{template.note}</p>
      <p className="mt-1 text-xs font-bold text-text-main">{analysis ? `Facade add-on ${formatRupees(addOn)} · ${analysis.facade.counts.fail} to fix · ${analysis.facade.counts.warn} for engineer` : ""}</p>
      <button type="button" onClick={() => onUse(template)} className={`${secondaryButtonClass} mt-2 w-full`}>Use this option</button>
    </div>
  );
};

interface FacadeEditorProps {
  analysis: DesignAnalysis;
  input: ConstructionInput;
  designName: string;
  organizationId: string;
  prices: PriceInputs | null;
  onChange: (next: ConstructionInput) => void;
}

export const FacadeEditor = ({ analysis, input, designName, organizationId, prices, onChange }: FacadeEditorProps) => {
  const [side, setSide] = useState<FacadeSideName>("front");
  const [selected, setSelected] = useState<number | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const [drag, setDrag] = useState<DragState | null>(null);
  const overlay = useRef<SVGSVGElement | null>(null);

  const facade = input.facade;
  const geometry = useMemo(() => sheetGeometry(analysis, side), [analysis, side]);
  const crop = useMemo(() => cropFor(analysis, side), [analysis, side]);
  const floorLevels = analysis.levels.filter((level) => level.kind === "floor" || level.kind === "stilt");
  const floorOptions = floorLevels.map((level, index) => [String(index), FLOOR_NAMES[index] ?? level.name] as const);
  const facadeWidth = analysis.facade.facadeWidthMetres[side];
  const resolved = new Map(analysis.facade.placements.map((item) => [item.placementId, item]));
  const addOnCost = analysis.quantities.lines.filter((line) => line.item.startsWith("Facade:")).reduce((sum, line) => sum + line.amount, 0);

  const update = (next: FacadePlacementInput[]): void => onChange({ ...input, facade: next });
  const change = (index: number, patch: Partial<FacadePlacementInput>): void => update(facade.map((item, position) => (position === index ? { ...item, ...patch } : item)));

  const addComponent = (componentId: FacadeComponentId): void => {
    if (facade.length >= MAXIMUM_FACADE_PLACEMENTS) return;
    const spec = FACADE_COMPONENT_BY_ID[componentId];
    const targetSide = spec.sides.includes(side) ? side : spec.sides[0];
    const width = analysis.facade.facadeWidthMetres[targetSide];
    const level = spec.anchor === "storey" ? Math.min(componentId === "balconyPlanter" ? 1 : 0, floorLevels.length - 1) : 0;
    // Start in the first free stretch, so a new part does not land on top of another.
    const taken = facade.filter((item) => item.side === targetSide && FACADE_COMPONENT_BY_ID[item.componentId].anchor === spec.anchor && item.level === level);
    let centre = width / 2;
    for (const candidate of [0.5, 0.25, 0.75, 0.12, 0.88]) {
      const trial = Math.min(width - spec.defaultWidthMetres / 2, Math.max(spec.defaultWidthMetres / 2, candidate * width));
      if (taken.every((item) => Math.abs(item.centreMetres - trial) >= (item.widthMetres + spec.defaultWidthMetres) / 2)) { centre = trial; break; }
    }
    setSide(targetSide);
    update([...facade, { componentId, side: targetSide, level, centreMetres: Math.round(centre * 100) / 100, widthMetres: spec.defaultWidthMetres, heightMetres: spec.defaultHeightMetres, finish: spec.finishes[0].key }]);
    setSelected(facade.length);
  };

  const applyTemplate = (template: FacadeTemplate): void => {
    const placements = expandTemplate(template, { facadeWidthMetres: analysis.facade.facadeWidthMetres, upperFloors: input.building.upperFloors });
    onChange({ ...input, building: { ...input.building, elevationStyle: template.style }, facade: placements });
    setSelected(null);
    setSide("front");
  };

  /* dragging: the pointer moves in sheet units, which are millimetres on the A3 sheet */
  const toSheet = (event: ReactPointerEvent<SVGElement>): { x: number; y: number } => {
    const element = overlay.current;
    if (!element) return { x: 0, y: 0 };
    const rectangle = element.getBoundingClientRect();
    return { x: crop.x + ((event.clientX - rectangle.left) / rectangle.width) * crop.width, y: crop.y + ((event.clientY - rectangle.top) / rectangle.height) * crop.height };
  };
  const beginDrag = (event: ReactPointerEvent<SVGRectElement>, index: number): void => {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = toSheet(event);
    setSelected(index);
    setDrag({ index, startX: point.x, startY: point.y, originalCentre: facade[index].centreMetres, originalLevel: facade[index].level, centre: facade[index].centreMetres, level: facade[index].level });
  };
  const moveDrag = (event: ReactPointerEvent<SVGRectElement>): void => {
    if (!drag) return;
    const item = facade[drag.index];
    const spec = FACADE_COMPONENT_BY_ID[item.componentId];
    const point = toSheet(event);
    const centre = Math.round((drag.originalCentre + (point.x - drag.startX) / geometry.mm) * 20) / 20;
    let level = drag.originalLevel;
    if (spec.anchor === "storey") {
      const base = floorLevels[drag.originalLevel]?.elevationMetres ?? 0;
      const target = base - (point.y - drag.startY) / geometry.mm;
      let best = drag.originalLevel;
      floorLevels.forEach((floor, floorIndex) => { if (Math.abs(floor.elevationMetres - target) < Math.abs((floorLevels[best]?.elevationMetres ?? 0) - target)) best = floorIndex; });
      level = best;
    }
    setDrag({ ...drag, centre, level });
  };
  const endDrag = (): void => {
    if (!drag) return;
    const item = facade[drag.index];
    const spec = FACADE_COMPONENT_BY_ID[item.componentId];
    const lower = spec.anchor === "ground" ? -analysis.envelope.footprint.xMinMetres + item.widthMetres / 2 : item.widthMetres / 2;
    const upper = spec.anchor === "ground" ? analysis.envelope.plot.widthMetres - analysis.envelope.footprint.xMinMetres - item.widthMetres / 2 : facadeWidth - item.widthMetres / 2;
    change(drag.index, { centreMetres: Math.round(Math.min(upper, Math.max(lower, drag.centre)) * 100) / 100, level: drag.level });
    setDrag(null);
  };

  const chip = (active: boolean) => `rounded-lg px-3 py-1.5 text-sm font-bold ${active ? "bg-teal-700 text-white" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100"}`;
  const current = selected !== null ? facade[selected] ?? null : null;
  const currentSpec = current ? FACADE_COMPONENT_BY_ID[current.componentId] : null;
  const checkTone = { fail: "border-red-200 bg-red-50 text-red-800", warn: "border-amber-200 bg-amber-50 text-amber-900", info: "border-sky-200 bg-sky-50 text-sky-900" } as const;
  const checkLabel = { fail: "FIX", warn: "ENGINEER", info: "NOTE" } as const;

  return (
    <div className="space-y-3">
      <SectionCard
        title="Style templates"
        subtitle="Start from a ready combination, then move, change or remove any part. Applying a template replaces the current facade parts and sets the elevation style."
        action={<button type="button" onClick={() => setShowOptions((current) => !current)} aria-pressed={showOptions} data-show-options className={`${secondaryButtonClass} ${showOptions ? "ring-2 ring-teal-600" : ""}`}>{showOptions ? "Hide the 3 options" : "Show me 3 options"}</button>}
      >
        {showOptions ? (
          <div className="grid gap-2 md:grid-cols-3">
            {FACADE_TEMPLATES.map((template) => <OptionCard key={template.id} organizationId={organizationId} input={input} prices={prices} template={template} designName={designName} onUse={(chosen) => { applyTemplate(chosen); setShowOptions(false); }} />)}
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-3">
            {FACADE_TEMPLATES.map((template) => (
              <button key={template.id} type="button" onClick={() => applyTemplate(template)} data-template={template.id} className="rounded-xl border border-gray-200 bg-white p-3 text-left hover:border-teal-600 hover:bg-teal-50">
                <span className="block text-sm font-extrabold text-text-strong">{template.label}</span>
                <span className="mt-0.5 block text-[11px] leading-snug text-text-soft">{template.note}</span>
              </button>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="Facade studio"
        subtitle="Add a part, then drag it on the drawing: sideways to move, up or down to change the floor. The numbers below give exact control."
        action={<span className="text-xs font-bold text-text-soft">{facade.length} of {MAXIMUM_FACADE_PLACEMENTS} parts{facade.length > 0 ? ` · add-on ${formatRupees(addOnCost)} (sample rates)` : ""}</span>}
      >
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <div className="flex gap-1" role="tablist" aria-label="Facade side">
            {SIDES.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={side === id} onClick={() => { setSide(id); setSelected(null); }} className={chip(side === id)}>{label}{facade.filter((item) => item.side === id).length > 0 ? ` (${facade.filter((item) => item.side === id).length})` : ""}</button>)}
          </div>
        </div>
        <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Parts to add">
          {FACADE_COMPONENTS.map((spec) => (
            <button key={spec.id} type="button" onClick={() => addComponent(spec.id)} disabled={facade.length >= MAXIMUM_FACADE_PLACEMENTS} title={spec.note} data-add={spec.id} className="rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-xs font-bold text-text-main hover:border-teal-600 hover:bg-teal-50 disabled:opacity-50">
              + {spec.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <ElevationSheet analysis={analysis} style={input.building.elevationStyle} side={side} mode="colour" designName={designName} frontFacing={input.plot.frontFacing} viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`} />
          <svg ref={overlay} viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`} className="absolute inset-0 h-full w-full" aria-label="Drag handles for the facade parts" style={{ touchAction: "none" }}>
            {facade.map((item, index) => {
              if (item.side !== side) return null;
              const placed = resolved.get(`f${index + 1}`);
              if (!placed) return null;
              const dragging = drag && drag.index === index;
              const centre = dragging ? drag.centre : placed.centreMetres;
              const levelShift = dragging && placed.anchor === "storey" ? (floorLevels[drag.level]?.elevationMetres ?? 0) - (floorLevels[placed.level]?.elevationMetres ?? 0) : 0;
              const left = centre - placed.widthMetres / 2;
              const x = geometry.originX + left * geometry.mm;
              const topZ = placed.topMetres + levelShift + (placed.componentId === "pergola" ? 0 : 0);
              const y = geometry.groundY - topZ * geometry.mm;
              const isSelected = selected === index;
              return (
                <rect
                  key={placed.placementId} data-handle={placed.placementId} x={x} y={y} width={placed.widthMetres * geometry.mm} height={Math.max(2, placed.heightMetres * geometry.mm)}
                  fill={isSelected ? "rgba(13,148,136,0.18)" : "rgba(0,0,0,0.001)"} stroke={isSelected ? "#0D9488" : "rgba(13,148,136,0.45)"} strokeWidth={isSelected ? 0.9 : 0.5} strokeDasharray={isSelected ? undefined : "2 1.2"}
                  style={{ cursor: dragging ? "grabbing" : "grab" }} onPointerDown={(event) => beginDrag(event, index)} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={() => setDrag(null)}
                />
              );
            })}
          </svg>
        </div>

        {current && currentSpec && selected !== null ? (
          <div className="mt-3 rounded-xl border border-teal-200 bg-teal-50/40 p-3" data-selected-part={currentSpec.id}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-extrabold text-text-strong">{currentSpec.label}</p>
              <button type="button" onClick={() => { update(facade.filter((_, position) => position !== selected)); setSelected(null); }} className={secondaryButtonClass}>Remove this part</button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {currentSpec.anchor === "storey" && (
                <Field label="Floor"><SelectInput value={String(current.level)} options={floorOptions} onChange={(next) => change(selected, { level: Number(next) })} /></Field>
              )}
              <Field label="Position (m)" hint="From the facade's left edge, seen from outside"><NumberInput value={current.centreMetres} step={0.1} onChange={(next) => change(selected, { centreMetres: next })} /></Field>
              <Field label="Width (m)"><NumberInput value={current.widthMetres} min={currentSpec.minimumWidthMetres} max={currentSpec.maximumWidthMetres} step={0.1} onChange={(next) => change(selected, { widthMetres: Math.min(currentSpec.maximumWidthMetres, Math.max(currentSpec.minimumWidthMetres, next)) })} /></Field>
              {currentSpec.minimumHeightMetres !== currentSpec.maximumHeightMetres && (
                <Field label="Height (m)"><NumberInput value={current.heightMetres} min={currentSpec.minimumHeightMetres} max={currentSpec.maximumHeightMetres} step={0.1} onChange={(next) => change(selected, { heightMetres: Math.min(currentSpec.maximumHeightMetres, Math.max(currentSpec.minimumHeightMetres, next)) })} /></Field>
              )}
              <Field label="Finish"><SelectInput value={current.finish} options={currentSpec.finishes.map((option) => [option.key, option.label] as const)} onChange={(next) => change(selected, { finish: next })} /></Field>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button type="button" className={secondaryButtonClass} onClick={() => change(selected, { centreMetres: Math.round((current.centreMetres - 0.1) * 100) / 100 })}>← 0.1 m</button>
              <button type="button" className={secondaryButtonClass} onClick={() => change(selected, { centreMetres: Math.round((current.centreMetres + 0.1) * 100) / 100 })}>0.1 m →</button>
              <button type="button" className={secondaryButtonClass} onClick={() => change(selected, { centreMetres: Math.round(facadeWidth * 50) / 100 })} disabled={currentSpec.anchor === "ground" && false}>Centre on facade</button>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-xs text-text-soft">{facade.length === 0 ? "No parts yet: pick a template above or add a part." : "Click a part on the drawing (dotted frame) or in the list to change it."}</p>
        )}
      </SectionCard>

      {facade.length > 0 && (
        <SectionCard title="Parts and checks" subtitle="Every part is checked against the facade size, the floors, the boundary and the other parts.">
          <ul className="space-y-1">
            {facade.map((item, index) => (
              <li key={`${item.componentId}-${index}`}>
                <button type="button" onClick={() => { setSelected(index); setSide(item.side); }} className={`w-full rounded-lg px-2.5 py-1.5 text-left text-sm ${selected === index ? "bg-teal-50 ring-1 ring-teal-600" : "bg-gray-50 hover:bg-gray-100"}`}>
                  <span className="font-bold">{FACADE_COMPONENT_BY_ID[item.componentId].label}</span>
                  <span className="text-text-soft"> · {item.side}{FACADE_COMPONENT_BY_ID[item.componentId].anchor === "storey" ? ` · ${FLOOR_NAMES[item.level] ?? item.level} floor` : ""} · {item.widthMetres} m wide</span>
                </button>
              </li>
            ))}
          </ul>
          {analysis.facade.checks.length > 0 && (
            <ul className="mt-3 space-y-1.5" data-facade-checks>
              {[...analysis.facade.checks].sort((first, second) => ORDER[first.severity] - ORDER[second.severity]).map((check) => (
                <li key={check.checkId} className={`rounded-lg border px-2.5 py-1.5 text-xs leading-snug ${checkTone[check.severity]}`}>
                  <b className="mr-1.5">{checkLabel[check.severity]}</b>{check.message}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-[11px] text-text-soft">{analysis.facade.notice} Changing the facade changes the design, so an engineer's earlier sign-off will show as out of date.</p>
        </SectionCard>
      )}
    </div>
  );
};
