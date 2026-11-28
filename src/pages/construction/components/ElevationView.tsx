import { useRef, useState } from "react";
import type { DesignAnalysis } from "../types/construction.types";
import type { CompassDirection, ElevationStyle } from "../types/constructionEnums";
import { ElevationSheet } from "./ElevationSheet";
import type { FacadeSide, SheetMode } from "./ElevationSheet";

const SIDES: [FacadeSide, string][] = [["front", "Front"], ["rear", "Rear"], ["left", "Left"], ["right", "Right"]];

const save = (blob: Blob, fileName: string) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 2000);
};

/** Four sheet-style elevations drawn from the plan. Colour for presentation, line drawing for the issue set. */
export const ElevationView = ({ analysis, style, designName, frontFacing }: { analysis: DesignAnalysis; style: ElevationStyle; designName: string; frontFacing: CompassDirection }) => {
  const [side, setSide] = useState<FacadeSide>("front");
  const [mode, setMode] = useState<SheetMode>("colour");
  const svgElement = useRef<SVGSVGElement | null>(null);
  const baseName = `${designName.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "building"}-${side}-elevation`;

  const serialised = (): string | null => {
    if (!svgElement.current) return null;
    return new XMLSerializer().serializeToString(svgElement.current);
  };
  const downloadSvg = () => {
    const text = serialised();
    if (text) save(new Blob([text], { type: "image/svg+xml" }), `${baseName}.svg`);
  };
  const downloadPng = () => {
    const text = serialised();
    if (!text) return;
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 4960; // A3 landscape at about 300 dpi
      canvas.height = 3508;
      const context = canvas.getContext("2d");
      if (!context) return;
      context.fillStyle = "#FFFFFF";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => { if (blob) save(blob, `${baseName}.png`); }, "image/png");
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  };

  const chip = (active: boolean) => `rounded-lg px-3 py-1.5 text-sm font-bold ${active ? "bg-teal-700 text-white" : "bg-white text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100"}`;
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <div className="flex gap-1" role="tablist" aria-label="Facade">
          {SIDES.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={side === id} onClick={() => setSide(id)} className={chip(side === id)}>{label}</button>)}
        </div>
        <div className="flex gap-1" role="group" aria-label="Drawing mode">
          <button type="button" onClick={() => setMode("colour")} className={chip(mode === "colour")}>Coloured</button>
          <button type="button" onClick={() => setMode("line")} className={chip(mode === "line")}>Line drawing</button>
        </div>
        <div className="ml-auto flex gap-1">
          <button type="button" onClick={downloadSvg} className={chip(false)}>Download SVG</button>
          <button type="button" onClick={downloadPng} className={chip(false)}>Download PNG (A3)</button>
        </div>
      </div>
      <ElevationSheet analysis={analysis} style={style} side={side} mode={mode} designName={designName} frontFacing={frontFacing} svgReference={(element) => { svgElement.current = element; }} />
      <p className="mt-1 text-[11px] text-text-soft">A3 sheet at the scale shown. Windows, doors, balconies, columns and levels come from the plan, so the four views always agree with it. Finishes are indicative. This is a draft until a licensed engineer or architect approves it.</p>
    </div>
  );
};
