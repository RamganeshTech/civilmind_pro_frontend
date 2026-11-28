import { FacadeLayer } from "./FacadeLayer";
import { useId } from "react";
import type { DesignAnalysis, Level, RoomPlan } from "../types/construction.types";
import type { CompassDirection, ElevationStyle } from "../types/constructionEnums";

export type FacadeSide = "front" | "rear" | "left" | "right";
export type SheetMode = "colour" | "line";

interface Palette { wall: string; accent: string; trim: string; plinth: string; glass: string; frame: string; door: string }

const PALETTE: Record<ElevationStyle, Palette> = {
  contemporary: { wall: "#EFEAE1", accent: "#3F4650", trim: "#8C6A4A", plinth: "#9A8F84", glass: "#9CCBE3", frame: "#2B3138", door: "#7A4B2A" },
  minimal: { wall: "#F5F5F2", accent: "#C9CDD2", trim: "#9AA0A6", plinth: "#B3B6B9", glass: "#A9D3EA", frame: "#3A3F45", door: "#5B5F66" },
  classic: { wall: "#F3E4C4", accent: "#B2530A", trim: "#7B4F2B", plinth: "#A67C52", glass: "#A8CFE4", frame: "#5A3A22", door: "#6B3E1E" },
  louvred: { wall: "#E6E8EB", accent: "#2F3A46", trim: "#6B7480", plinth: "#8D949C", glass: "#92C4DE", frame: "#202830", door: "#3D2F26" },
};

const COMPASS_ORDER: readonly CompassDirection[] = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const SIDE_TITLE: Record<FacadeSide, string> = { front: "FRONT ELEVATION", rear: "REAR ELEVATION", left: "LEFT SIDE ELEVATION", right: "RIGHT SIDE ELEVATION" };

/** Which compass direction each facade faces, from the direction the plot's front faces. Left and right are as seen standing outside that facade. */
export const facadeDirection = (frontFacing: CompassDirection, side: FacadeSide): CompassDirection => {
  const index = COMPASS_ORDER.indexOf(frontFacing);
  const offset = side === "front" ? 0 : side === "rear" ? 4 : side === "left" ? 2 : 6;
  return COMPASS_ORDER[(index + offset) % 8];
};

interface Opening { left: number; width: number; base: number; sill: number; height: number; isVent: boolean }
interface Span { left: number; right: number }

const SHEET_WIDTH = 420;
const SHEET_HEIGHT = 297;
const SCALES = [50, 75, 100, 150, 200, 250, 300];

/** Position along the facade (metres from its left edge, as seen from outside) of a plan coordinate. */
const alongFacade = (side: FacadeSide, plan: { x: number; y: number }, footprint: { xMin: number; xMax: number; yMin: number; yMax: number }): number => {
  if (side === "front") return plan.x - footprint.xMin;
  if (side === "rear") return footprint.xMax - plan.x;
  if (side === "left") return footprint.yMax - plan.y;
  return plan.y - footprint.yMin;
};

const roomSpan = (room: RoomPlan, side: FacadeSide, box: { xMin: number; xMax: number; yMin: number; yMax: number }): Span | null => {
  const { xMinMetres: x, yMinMetres: y, widthMetres: w, depthMetres: d } = room.rectangle;
  const touches = (a: number, b: number) => Math.abs(a - b) < 0.02;
  if (side === "front" && touches(y, box.yMin)) return { left: alongFacade(side, { x, y }, box), right: alongFacade(side, { x: x + w, y }, box) };
  if (side === "rear" && touches(y + d, box.yMax)) return { left: alongFacade(side, { x: x + w, y }, box), right: alongFacade(side, { x, y }, box) };
  if (side === "left" && touches(x, box.xMin)) return { left: alongFacade(side, { x, y: y + d }, box), right: alongFacade(side, { x, y }, box) };
  if (side === "right" && touches(x + w, box.xMax)) return { left: alongFacade(side, { x: x + w, y }, box), right: alongFacade(side, { x: x + w, y: y + d }, box) };
  return null;
};

/** Where a room's outline falls along a facade, whether or not it touches it. */
const projectedSpan = (room: RoomPlan, side: FacadeSide, box: { xMin: number; xMax: number; yMin: number; yMax: number }): Span => {
  const { xMinMetres: x, yMinMetres: y, widthMetres: w, depthMetres: d } = room.rectangle;
  if (side === "front") return { left: x - box.xMin, right: x + w - box.xMin };
  if (side === "rear") return { left: box.xMax - (x + w), right: box.xMax - x };
  if (side === "left") return { left: box.yMax - (y + d), right: box.yMax - y };
  return { left: y - box.yMin, right: y + d - box.yMin };
};

const gridLetter = (index: number): string => String.fromCharCode(65 + index);

/** Where the drawing sits on the A3 sheet. Shared with the facade editor so its drag handles line up with the drawing. */
export const sheetGeometry = (analysis: DesignAnalysis, side: FacadeSide): { mm: number; originX: number; groundY: number; denominator: number; facadeWidth: number; topExtent: number } => {
  const { footprint } = analysis.envelope;
  const box = { xMin: footprint.xMinMetres, xMax: footprint.xMinMetres + footprint.widthMetres, yMin: footprint.yMinMetres, yMax: footprint.yMinMetres + footprint.depthMetres };
  const facadeWidth = side === "front" || side === "rear" ? footprint.widthMetres : footprint.depthMetres;
  const terrace = analysis.levels.find((level) => level.kind === "terrace")?.elevationMetres ?? 0;
  const parapetTop = analysis.levels.find((level) => level.kind === "parapet")?.elevationMetres ?? terrace + 1;
  const stairRoom = analysis.floors[analysis.floors.length - 1]?.rooms.find((room) => room.kind === "stair") ?? null;
  const topExtent = stairRoom && projectedSpan(stairRoom, side, box) ? terrace + 2.4 : parapetTop;
  const denominator = SCALES.find((candidate) => {
    const perMetre = 1000 / candidate;
    return facadeWidth * perMetre + 90 <= SHEET_WIDTH - 20 && topExtent * perMetre + 75 <= SHEET_HEIGHT - 70;
  }) ?? 300;
  const mm = 1000 / denominator;
  return { mm, denominator, facadeWidth, topExtent, originX: (SHEET_WIDTH - facadeWidth * mm) / 2 - 8, groundY: 42 + topExtent * mm };
};

interface SheetProps {
  analysis: DesignAnalysis;
  style: ElevationStyle;
  side: FacadeSide;
  mode: SheetMode;
  designName: string;
  frontFacing: CompassDirection;
  svgReference?: (element: SVGSVGElement | null) => void;
  /** Show only this part of the sheet (the facade editor crops to the building). Default: the whole A3 sheet. */
  viewBox?: string;
}

/**
 * One facade drawn like a sheet: levels, openings placed from the plan, grid bubbles, dimension chains, level markers and
 * a title block, at a stated scale on an A3 sheet. Colour mode adds finishes and shadow; line mode is the issue drawing.
 */
export const ElevationSheet = ({ analysis, style, side, mode, designName, frontFacing, svgReference, viewBox }: SheetProps) => {
  const identifier = useId().replace(/[^a-zA-Z0-9]/g, "");
  const palette = PALETTE[style];
  const isColour = mode === "colour";
  const { footprint, plot } = analysis.envelope;
  const box = { xMin: footprint.xMinMetres, xMax: footprint.xMinMetres + footprint.widthMetres, yMin: footprint.yMinMetres, yMax: footprint.yMinMetres + footprint.depthMetres };
  const facadeWidth = side === "front" || side === "rear" ? footprint.widthMetres : footprint.depthMetres;

  const levels: Level[] = analysis.levels;
  const floorLevels = levels.filter((level) => level.kind === "floor" || level.kind === "stilt");
  const terrace = levels.find((level) => level.kind === "terrace")?.elevationMetres ?? floorLevels[floorLevels.length - 1]?.elevationMetres ?? 0;
  const parapetTop = levels.find((level) => level.kind === "parapet")?.elevationMetres ?? terrace + 1;
  const slabDepth = analysis.structure.slab.overallDepthMillimetres / 1000;
  const plinthTop = floorLevels[0]?.elevationMetres ?? 0;
  // The stair room continues to the terrace as a headroom (mumty) block. 2.4 m is the assumed height [Verify with the engineer].
  const stairRoom = analysis.floors[analysis.floors.length - 1]?.rooms.find((room) => room.kind === "stair") ?? null;
  const stairSpan = stairRoom ? projectedSpan(stairRoom, side, box) : null;
  const headroomHeight = 2.4;
  const topExtent = stairSpan ? terrace + headroomHeight : parapetTop;

  // Scale: the smallest denominator at which the facade, its dimension chains and the title block fit the sheet.
  const denominator = SCALES.find((candidate) => {
    const perMetre = 1000 / candidate;
    return facadeWidth * perMetre + 90 <= SHEET_WIDTH - 20 && topExtent * perMetre + 75 <= SHEET_HEIGHT - 70;
  }) ?? 300;
  const mm = 1000 / denominator;
  const originX = (SHEET_WIDTH - facadeWidth * mm) / 2 - 8;
  const groundY = 42 + topExtent * mm;
  const X = (u: number) => originX + u * mm;
  const Y = (z: number) => groundY - z * mm;

  const openings: { floorIndex: number; item: Opening }[] = [];
  analysis.floors.forEach((floor, floorIndex) => {
    const base = floorLevels[floorIndex]?.elevationMetres ?? 0;
    for (const window of floor.windows) {
      if (window.side !== side) continue;
      const centre = side === "front" ? window.centreMetres - box.xMin : side === "rear" ? box.xMax - window.centreMetres : side === "left" ? box.yMax - window.centreMetres : window.centreMetres - box.yMin;
      openings.push({ floorIndex, item: { left: centre - window.widthMetres / 2, width: window.widthMetres, base, sill: window.sillMetres, height: window.heightMetres, isVent: window.heightMetres < 0.6 } });
    }
  });
  const doors = analysis.floors.flatMap((floor, floorIndex) => floor.doors.filter((door) => door.side === side).map((door) => ({ floorIndex, door })));
  const balconies = analysis.floors.flatMap((floor, floorIndex) => floor.rooms.filter((room) => room.kind === "balcony").flatMap((room) => {
    const span = roomSpan(room, side, box);
    return span ? [{ floorIndex, span }] : [];
  }));
  const stiltColumns = floorLevels[0]?.kind === "stilt"
    ? Array.from(new Set(analysis.structure.grid.positions.map((position) => Math.round((side === "front" || side === "rear" ? position.xMetres : position.yMetres) * 1000) / 1000)))
        .map((coordinate) => (side === "front" ? coordinate - box.xMin : side === "rear" ? box.xMax - coordinate : side === "left" ? box.yMax - coordinate : coordinate - box.yMin))
    : [];
  const gridUs = Array.from(new Set(analysis.structure.grid.positions.map((position) => Math.round((side === "front" || side === "rear" ? position.xMetres : position.yMetres) * 1000) / 1000)))
    .map((coordinate) => (side === "front" ? coordinate - box.xMin : side === "rear" ? box.xMax - coordinate : side === "left" ? box.yMax - coordinate : coordinate - box.yMin))
    .sort((first, second) => first - second);
  const columnSide = analysis.structure.column.sideMillimetres / 1000;
  const direction = facadeDirection(frontFacing, side);

  const ink = "#111827";
  const paper = isColour ? "#FFFFFF" : "#FFFFFF";
  const fill = (colour: string) => (isColour ? colour : "none");
  const sheetLabel = `${SIDE_TITLE[side]} (${direction})`;

  // Drafting helpers -------------------------------------------------------------------------------------------------
  const tick = (x: number, y: number) => <line x1={x - 1} y1={y + 1} x2={x + 1} y2={y - 1} stroke={ink} strokeWidth={0.3} />;
  const horizontalDimension = (u1: number, u2: number, y: number, label: string, key: string) => (
    <g key={key}>
      <line x1={X(u1)} x2={X(u2)} y1={y} y2={y} stroke={ink} strokeWidth={0.18} />
      <line x1={X(u1)} x2={X(u1)} y1={y - 2} y2={y + 2} stroke={ink} strokeWidth={0.13} />
      <line x1={X(u2)} x2={X(u2)} y1={y - 2} y2={y + 2} stroke={ink} strokeWidth={0.13} />
      {tick(X(u1), y)}{tick(X(u2), y)}
      <text x={(X(u1) + X(u2)) / 2} y={y - 1} fontSize={2.3} textAnchor="middle" fill={ink}>{label}</text>
    </g>
  );
  const verticalDimension = (z1: number, z2: number, x: number, label: string, key: string) => (
    <g key={key}>
      <line x1={x} x2={x} y1={Y(z1)} y2={Y(z2)} stroke={ink} strokeWidth={0.18} />
      <line x1={x - 2} x2={x + 2} y1={Y(z1)} y2={Y(z1)} stroke={ink} strokeWidth={0.13} />
      <line x1={x - 2} x2={x + 2} y1={Y(z2)} y2={Y(z2)} stroke={ink} strokeWidth={0.13} />
      {tick(x, Y(z1))}{tick(x, Y(z2))}
      <text x={x - 1} y={(Y(z1) + Y(z2)) / 2} fontSize={2.3} textAnchor="middle" fill={ink} transform={`rotate(-90 ${x - 1} ${(Y(z1) + Y(z2)) / 2})`}>{label}</text>
    </g>
  );
  const levelMarker = (z: number, text: string, key: string) => (
    <g key={key}>
      <line x1={X(facadeWidth) + 3} x2={X(facadeWidth) + 24} y1={Y(z)} y2={Y(z)} stroke={ink} strokeWidth={0.18} strokeDasharray="3 1 0.6 1" />
      <path d={`M ${X(facadeWidth) + 6} ${Y(z)} l 1.6 -2.6 l 1.6 2.6 z`} fill={ink} />
      <text x={X(facadeWidth) + 10.5} y={Y(z) - 0.8} fontSize={2.3} fill={ink}>{text}</text>
    </g>
  );

  // Facade body --------------------------------------------------------------------------------------------------------
  const body: React.ReactNode[] = [];
  const quoin = style === "classic";
  const slabLines = [...floorLevels.slice(1).map((level) => level.elevationMetres), terrace];
  const projection = style === "contemporary" || style === "louvred" ? 0.12 : 0.04;

  return (
    <svg ref={svgReference} viewBox={viewBox ?? `0 0 ${SHEET_WIDTH} ${SHEET_HEIGHT}`} xmlns="http://www.w3.org/2000/svg" className="h-auto w-full rounded-xl border border-gray-300 bg-white" role="img" aria-label={sheetLabel} fontFamily="Arial, Helvetica, sans-serif">
      <defs>
        <pattern id={`${identifier}-plaster`} width="2" height="2" patternUnits="userSpaceOnUse"><circle cx="0.5" cy="0.5" r="0.12" fill="#000" opacity="0.18" /><circle cx="1.5" cy="1.4" r="0.1" fill="#000" opacity="0.12" /></pattern>
        <pattern id={`${identifier}-stone`} width="6" height="3" patternUnits="userSpaceOnUse"><path d="M0 0 H6 M0 1.5 H6 M0 0 V1.5 M3 1.5 V3" stroke="#000" strokeWidth="0.12" fill="none" opacity="0.45" /></pattern>
        <pattern id={`${identifier}-ground`} width="2.4" height="2.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="2.4" stroke="#000" strokeWidth="0.2" /></pattern>
        <pattern id={`${identifier}-glass`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><line x1="0" y1="0" x2="0" y2="4" stroke="#000" strokeWidth="0.1" opacity="0.5" /></pattern>
        <linearGradient id={`${identifier}-sky`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#BFE3F7" /><stop offset="1" stopColor="#F4FAFD" /></linearGradient>
        <linearGradient id={`${identifier}-glassfill`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={palette.glass} /><stop offset="0.55" stopColor="#E8F4FA" /><stop offset="1" stopColor={palette.glass} /></linearGradient>
      </defs>

      <rect x={0} y={0} width={SHEET_WIDTH} height={SHEET_HEIGHT} fill={paper} />
      {isColour && <rect x={8} y={8} width={SHEET_WIDTH - 16} height={groundY - 8} fill={`url(#${identifier}-sky)`} />}
      <rect x={5} y={5} width={SHEET_WIDTH - 10} height={SHEET_HEIGHT - 10} fill="none" stroke={ink} strokeWidth={0.7} />

      {/* ground */}
      <rect x={X(-6)} y={groundY} width={(facadeWidth + 12) * mm} height={3.5} fill={isColour ? "#B9C9A6" : "none"} />
      <rect x={X(-6)} y={groundY} width={(facadeWidth + 12) * mm} height={3.5} fill={`url(#${identifier}-ground)`} opacity={0.5} />

      {/* wall body */}
      <rect x={X(0)} y={Y(parapetTop)} width={facadeWidth * mm} height={parapetTop * mm} fill={fill(palette.wall)} stroke={ink} strokeWidth={0.5} />
      <rect x={X(0)} y={Y(parapetTop)} width={facadeWidth * mm} height={parapetTop * mm} fill={`url(#${identifier}-plaster)`} />
      {/* plinth in stone */}
      <rect x={X(0)} y={Y(plinthTop)} width={facadeWidth * mm} height={plinthTop * mm} fill={fill(palette.plinth)} stroke={ink} strokeWidth={0.25} />
      <rect x={X(0)} y={Y(plinthTop)} width={facadeWidth * mm} height={plinthTop * mm} fill={`url(#${identifier}-stone)`} />

      {/* stair headroom block above the terrace, set back behind the parapet */}
      {stairSpan && (
        <g>
          <rect x={X(stairSpan.left)} y={Y(terrace + headroomHeight)} width={(stairSpan.right - stairSpan.left) * mm} height={headroomHeight * mm} fill={fill(palette.wall)} stroke={ink} strokeWidth={0.45} />
          <rect x={X(stairSpan.left)} y={Y(terrace + headroomHeight)} width={(stairSpan.right - stairSpan.left) * mm} height={headroomHeight * mm} fill={`url(#${identifier}-plaster)`} />
          <rect x={X(stairSpan.left - 0.1)} y={Y(terrace + headroomHeight)} width={(stairSpan.right - stairSpan.left + 0.2) * mm} height={0.1 * mm} fill={fill(palette.accent)} stroke={ink} strokeWidth={0.3} />
          <rect x={X(0)} y={Y(parapetTop)} width={facadeWidth * mm} height={(parapetTop - terrace) * mm} fill={fill(palette.wall)} stroke={ink} strokeWidth={0.4} />
          <text x={X((stairSpan.left + stairSpan.right) / 2)} y={Y(terrace + headroomHeight + 0.2)} fontSize={2.2} textAnchor="middle" fill={ink}>STAIR HEADROOM</text>
        </g>
      )}

      {/* corner quoins (classic) */}
      {quoin && [0, 1].map((cornerIndex) => {
        const blocks: React.ReactNode[] = [];
        for (let course = 0; plinthTop + course * 0.4 < terrace; course += 1) {
          const wide = course % 2 === 0;
          const blockWidth = wide ? 0.45 : 0.3;
          const u = cornerIndex === 0 ? 0 : facadeWidth - blockWidth;
          blocks.push(<rect key={`${cornerIndex}-${course}`} x={X(u)} y={Y(Math.min(plinthTop + (course + 1) * 0.4, terrace))} width={blockWidth * mm} height={Math.min(0.4, terrace - plinthTop - course * 0.4) * mm} fill={fill(palette.trim)} fillOpacity={0.35} stroke={ink} strokeWidth={0.13} />);
        }
        return <g key={cornerIndex}>{blocks}</g>;
      })}

      {/* slab edges, with a shadow line under each in colour mode */}
      {slabLines.map((elevation, index) => (
        <g key={`slab-${index}`}>
          <rect x={X(-projection)} y={Y(elevation)} width={(facadeWidth + projection * 2) * mm} height={slabDepth * mm} fill={fill(style === "minimal" ? palette.wall : palette.accent)} stroke={ink} strokeWidth={0.25} />
          {isColour && <rect x={X(-projection)} y={Y(elevation - slabDepth)} width={(facadeWidth + projection * 2) * mm} height={0.25 * mm} fill="#000" opacity={0.1} />}
        </g>
      ))}

      {/* stilt floor: columns instead of walls */}
      {stiltColumns.length > 0 && (
        <g>
          <rect x={X(0)} y={Y(floorLevels[1]?.elevationMetres ?? terrace)} width={facadeWidth * mm} height={((floorLevels[1]?.elevationMetres ?? terrace) - plinthTop - slabDepth) * mm} fill={isColour ? "#D9DDE1" : "#FFFFFF"} opacity={0.95} />
          {stiltColumns.map((u, index) => (
            <rect key={`col-${index}`} x={X(u - columnSide / 2)} y={Y((floorLevels[1]?.elevationMetres ?? terrace) - slabDepth)} width={columnSide * mm} height={((floorLevels[1]?.elevationMetres ?? terrace) - plinthTop - slabDepth) * mm} fill={fill("#6B7280")} stroke={ink} strokeWidth={0.3} />
          ))}
          <text x={X(facadeWidth / 2)} y={Y(plinthTop + 1.2)} fontSize={2.6} textAnchor="middle" fill={ink} opacity={0.7}>STILT / PARKING</text>
        </g>
      )}

      {/* balcony recesses with railings */}
      {balconies.map(({ floorIndex, span }, index) => {
        const base = floorLevels[floorIndex]?.elevationMetres ?? 0;
        const left = span.left + 0.08;
        const widthMetres = span.right - span.left - 0.16;
        return (
          <g key={`balcony-${index}`}>
            <rect x={X(left)} y={Y(base + 2.4)} width={widthMetres * mm} height={2.4 * mm} fill={isColour ? "#6B6560" : "#FFFFFF"} fillOpacity={isColour ? 0.55 : 1} stroke={ink} strokeWidth={0.35} />
            <rect x={X(left - 0.1)} y={Y(base)} width={(widthMetres + 0.2) * mm} height={0.12 * mm} fill={fill(palette.accent)} stroke={ink} strokeWidth={0.25} />
            <rect x={X(left)} y={Y(base + 1.05)} width={widthMetres * mm} height={1.05 * mm} fill={isColour ? "#CFE9F5" : "none"} fillOpacity={0.5} stroke={ink} strokeWidth={0.25} />
            <line x1={X(left)} x2={X(left + widthMetres)} y1={Y(base + 1.05)} y2={Y(base + 1.05)} stroke={ink} strokeWidth={0.5} />
            {Array.from({ length: Math.max(2, Math.floor(widthMetres / 0.12)) }, (_, bar) => <line key={bar} x1={X(left + ((bar + 1) * widthMetres) / (Math.max(2, Math.floor(widthMetres / 0.12)) + 1))} x2={X(left + ((bar + 1) * widthMetres) / (Math.max(2, Math.floor(widthMetres / 0.12)) + 1))} y1={Y(base + 0.12)} y2={Y(base + 1.05)} stroke={ink} strokeWidth={0.12} />)}
          </g>
        );
      })}

      {/* windows */}
      {openings.map(({ floorIndex, item }, index) => {
        const bottom = item.base + item.sill;
        const top = bottom + item.height;
        const panels = item.width >= 1.0 && !item.isVent ? 2 : 1;
        const hasTransom = item.height >= 1.15;
        const chajja = style === "contemporary" || style === "classic" || style === "louvred";
        void floorIndex;
        body.push(
          <g key={`window-${index}`}>
            {/* shadow under the chajja */}
            {chajja && isColour && <rect x={X(item.left - 0.1)} y={Y(top + 0.12)} width={(item.width + 0.2) * mm} height={0.5 * mm} fill="#000" opacity={0.09} />}
            {/* classic architrave */}
            {style === "classic" && <rect x={X(item.left - 0.12)} y={Y(top + 0.12)} width={(item.width + 0.24) * mm} height={(item.height + 0.12) * mm} fill={fill(palette.wall)} stroke={ink} strokeWidth={0.2} />}
            {/* louvre fins in front of the glass */}
            <rect x={X(item.left)} y={Y(top)} width={item.width * mm} height={item.height * mm} fill={isColour ? `url(#${identifier}-glassfill)` : "#FFFFFF"} stroke={palette.frame === "" ? ink : isColour ? palette.frame : ink} strokeWidth={0.45} />
            <rect x={X(item.left)} y={Y(top)} width={item.width * mm} height={item.height * mm} fill={`url(#${identifier}-glass)`} />
            {Array.from({ length: panels - 1 }, (_, divider) => <line key={divider} x1={X(item.left + ((divider + 1) * item.width) / panels)} x2={X(item.left + ((divider + 1) * item.width) / panels)} y1={Y(top)} y2={Y(bottom)} stroke={isColour ? palette.frame : ink} strokeWidth={0.5} />)}
            {hasTransom && <line x1={X(item.left)} x2={X(item.left + item.width)} y1={Y(top - 0.3)} y2={Y(top - 0.3)} stroke={isColour ? palette.frame : ink} strokeWidth={0.35} />}
            {item.isVent && Array.from({ length: 3 }, (_, slat) => <line key={slat} x1={X(item.left)} x2={X(item.left + item.width)} y1={Y(bottom + ((slat + 1) * item.height) / 4)} y2={Y(bottom + ((slat + 1) * item.height) / 4)} stroke={ink} strokeWidth={0.2} />)}
            {/* sill and lintel */}
            <rect x={X(item.left - 0.06)} y={Y(bottom)} width={(item.width + 0.12) * mm} height={0.05 * mm} fill={fill(palette.trim)} stroke={ink} strokeWidth={0.25} />
            <rect x={X(item.left - 0.1)} y={Y(top + 0.1)} width={(item.width + 0.2) * mm} height={0.1 * mm} fill={fill(palette.trim)} stroke={ink} strokeWidth={0.25} />
            {chajja && <rect x={X(item.left - 0.2)} y={Y(top + 0.2)} width={(item.width + 0.4) * mm} height={0.08 * mm} fill={fill(palette.accent)} stroke={ink} strokeWidth={0.3} />}
            {style === "louvred" && !item.isVent && Array.from({ length: Math.max(3, Math.round((item.width + 0.6) / 0.14)) }, (_, fin) => {
              const count = Math.max(3, Math.round((item.width + 0.6) / 0.14));
              const u = item.left - 0.3 + ((fin + 0.5) * (item.width + 0.6)) / count;
              return <rect key={fin} x={X(u - 0.02)} y={Y(top + 0.25)} width={0.04 * mm} height={(item.height + 0.5) * mm} fill={fill(palette.accent)} stroke={ink} strokeWidth={0.1} />;
            })}
          </g>,
        );
        return null;
      })}
      {body}

      {/* doors, with steps */}
      {doors.map(({ floorIndex, door }, index) => {
        const base = floorLevels[floorIndex]?.elevationMetres ?? 0;
        const centre = side === "front" ? door.centreMetres - box.xMin : side === "rear" ? box.xMax - door.centreMetres : side === "left" ? box.yMax - door.centreMetres : door.centreMetres - box.yMin;
        const left = centre - door.widthMetres / 2;
        return (
          <g key={`door-${index}`}>
            {isColour && <rect x={X(left - 0.35)} y={Y(base + door.heightMetres + 0.35)} width={(door.widthMetres + 0.7) * mm} height={(door.heightMetres + 0.35) * mm} fill={palette.trim} opacity={0.3} />}
            <rect x={X(left)} y={Y(base + door.heightMetres)} width={door.widthMetres * mm} height={door.heightMetres * mm} fill={fill(palette.door)} stroke={ink} strokeWidth={0.5} />
            {[0, 1].map((panelRow) => <rect key={panelRow} x={X(left + 0.1)} y={Y(base + 0.15 + (panelRow === 0 ? 0.9 : 0) + (panelRow === 0 ? 0.9 : 0.8) - 0.0)} width={(door.widthMetres - 0.2) * mm} height={(panelRow === 0 ? 0.9 : 0.8) * mm} fill="none" stroke={isColour ? "#FFFFFF" : ink} strokeOpacity={0.6} strokeWidth={0.2} />)}
            <circle cx={X(left + door.widthMetres - 0.12)} cy={Y(base + 1.0)} r={0.7} fill={isColour ? "#E5C98B" : ink} />
            <rect x={X(left - 0.08)} y={Y(base + door.heightMetres + 0.08)} width={(door.widthMetres + 0.16) * mm} height={0.08 * mm} fill={fill(palette.trim)} stroke={ink} strokeWidth={0.25} />
            {base > 0.1 && Array.from({ length: Math.min(4, Math.max(1, Math.round(base / 0.17))) }, (_, step) => {
              const count = Math.min(4, Math.max(1, Math.round(base / 0.17)));
              return <rect key={step} x={X(left - 0.3 - (count - 1 - step) * 0.0)} y={Y(base - (step * base) / count)} width={(door.widthMetres + 0.6) * mm} height={(base / count) * mm} fill={fill(palette.plinth)} stroke={ink} strokeWidth={0.25} transform={`translate(${-(count - 1 - step) * 0.0} 0)`} />;
            })}
          </g>
        );
      })}

      {/* facade components the client placed */}
      <FacadeLayer placements={analysis.facade.placements.filter((placed) => placed.side === side)} X={X} Y={Y} metresToSheet={mm} ink={ink} isColour={isColour} fill={fill} parapetTop={parapetTop} patternPrefix={identifier} designName={designName} />

      {/* parapet: coping, and balusters for the classic style */}
      <rect x={X(-0.05)} y={Y(parapetTop)} width={(facadeWidth + 0.1) * mm} height={0.07 * mm} fill={fill(palette.accent)} stroke={ink} strokeWidth={0.3} />
      {style === "classic" && (
        <g>
          <rect x={X(-0.2)} y={Y(terrace + 0.3)} width={(facadeWidth + 0.4) * mm} height={0.12 * mm} fill={fill(palette.trim)} stroke={ink} strokeWidth={0.25} />
          {Array.from({ length: Math.floor(facadeWidth / 0.3) }, (_, post) => <rect key={post} x={X(0.1 + post * 0.3)} y={Y(parapetTop - 0.07)} width={0.1 * mm} height={Math.max(0.1, parapetTop - terrace - 0.37) * mm} fill={fill(palette.wall)} stroke={ink} strokeWidth={0.15} />)}
        </g>
      )}
      {style === "contemporary" && <rect x={X(0)} y={Y(parapetTop - 0.07)} width={facadeWidth * mm} height={Math.max(0.2, parapetTop - terrace - 0.07 - slabDepth) * mm} fill={fill(palette.accent)} fillOpacity={0.9} stroke={ink} strokeWidth={0.25} />}

      {/* compound wall and gate, front elevation only */}
      {side === "front" && (() => {
        const plotLeft = -box.xMin;
        const plotRight = plot.widthMetres - box.xMin;
        const door = doors[0];
        const placedGate = analysis.facade.placements.find((placed) => placed.componentId === "gatePillars");
        const gateCentre = placedGate ? placedGate.centreMetres : door ? door.door.centreMetres - box.xMin : facadeWidth / 2;
        const gateHalf = placedGate ? placedGate.widthMetres / 2 : 1.5;
        const gateLeft = gateCentre - gateHalf;
        const gateRight = gateCentre + gateHalf;
        const wallHeight = 0.9;
        const grilleHeight = 1.5;
        const segments: Span[] = [{ left: plotLeft, right: gateLeft }, { left: gateRight, right: plotRight }].filter((segment) => segment.right - segment.left > 0.1);
        return (
          <g>
            {segments.map((segment, index) => (
              <g key={`wall-${index}`}>
                <rect x={X(segment.left)} y={Y(wallHeight)} width={(segment.right - segment.left) * mm} height={wallHeight * mm} fill={fill("#E7DED0")} stroke={ink} strokeWidth={0.4} />
                {Array.from({ length: Math.floor((segment.right - segment.left) / 0.15) }, (_, bar) => <line key={bar} x1={X(segment.left + 0.075 + bar * 0.15)} x2={X(segment.left + 0.075 + bar * 0.15)} y1={Y(wallHeight)} y2={Y(grilleHeight)} stroke={ink} strokeWidth={0.13} />)}
                <line x1={X(segment.left)} x2={X(segment.right)} y1={Y(grilleHeight)} y2={Y(grilleHeight)} stroke={ink} strokeWidth={0.3} />
              </g>
            ))}
            {[gateLeft - 0.15, gateRight].map((post, index) => <rect key={`post-${index}`} x={X(post)} y={Y(1.8)} width={0.15 * mm} height={1.8 * mm} fill={fill("#C9BCA8")} stroke={ink} strokeWidth={0.35} />)}
            {[0, 1].map((leaf) => (
              <g key={`leaf-${leaf}`}>
                <rect x={X(gateLeft + leaf * gateHalf)} y={Y(1.5)} width={gateHalf * mm} height={1.35 * mm} fill={fill(placedGate ? placedGate.colour : "#2D3138")} fillOpacity={placedGate && placedGate.finish === "whiteGate" ? 0.9 : 0.25} stroke={ink} strokeWidth={0.3} />
                {Array.from({ length: Math.max(3, Math.floor((gateHalf - 0.1) / 0.165)) }, (_, bar) => <line key={bar} x1={X(gateLeft + leaf * gateHalf + 0.08 + bar * 0.165)} x2={X(gateLeft + leaf * gateHalf + 0.08 + bar * 0.165)} y1={Y(0.15)} y2={Y(1.5)} stroke={ink} strokeWidth={0.13} />)}
              </g>
            ))}
          </g>
        );
      })()}

      {/* column-grid bubbles with centre lines */}
      {gridUs.map((u, index) => (
        <g key={`grid-${index}`}>
          <line x1={X(u)} x2={X(u)} y1={Y(topExtent) - 3} y2={Y(topExtent) - 9} stroke={ink} strokeWidth={0.13} strokeDasharray="3 1 0.6 1" />
          <circle cx={X(u)} cy={Y(topExtent) - 12} r={3} fill="#FFFFFF" stroke={ink} strokeWidth={0.25} />
          <text x={X(u)} y={Y(topExtent) - 11} fontSize={3} textAnchor="middle" fill={ink}>{side === "front" || side === "rear" ? gridLetter(index) : String(index + 1)}</text>
        </g>
      ))}

      {/* dimension chains */}
      {verticalDimension(0, plinthTop, X(0) - 8, String(Math.round(plinthTop * 1000)), "dim-plinth")}
      {floorLevels.slice(1).map((level, index) => verticalDimension(floorLevels[index].elevationMetres, level.elevationMetres, X(0) - 8, String(Math.round((level.elevationMetres - floorLevels[index].elevationMetres) * 1000)), `dim-${index}`))}
      {verticalDimension(floorLevels[floorLevels.length - 1].elevationMetres, terrace, X(0) - 8, String(Math.round((terrace - floorLevels[floorLevels.length - 1].elevationMetres) * 1000)), "dim-top")}
      {verticalDimension(terrace, parapetTop, X(0) - 8, String(Math.round((parapetTop - terrace) * 1000)), "dim-parapet")}
      {stairSpan && verticalDimension(parapetTop, topExtent, X(0) - 8, String(Math.round((topExtent - parapetTop) * 1000)), "dim-headroom")}
      {verticalDimension(0, topExtent, X(0) - 15, String(Math.round(topExtent * 1000)), "dim-overall")}
      {gridUs.length > 1 && gridUs.slice(1).map((u, index) => horizontalDimension(gridUs[index], u, groundY + 9, String(Math.round((u - gridUs[index]) * 1000)), `gd-${index}`))}
      {horizontalDimension(0, facadeWidth, groundY + 15, String(Math.round(facadeWidth * 1000)), "dim-width")}

      {/* level markers */}
      {levelMarker(0, "GL ±0.000", "lm-gl")}
      {floorLevels.map((level, index) => levelMarker(level.elevationMetres, `${level.kind === "stilt" ? "STILT FFL" : "FFL"} +${level.elevationMetres.toFixed(3)}`, `lm-${index}`))}
      {levelMarker(terrace, `TERRACE +${terrace.toFixed(3)}`, "lm-terrace")}
      {levelMarker(parapetTop, `PARAPET +${parapetTop.toFixed(3)}`, "lm-parapet")}
      {stairSpan && levelMarker(topExtent, `HEADROOM TOP +${topExtent.toFixed(3)}`, "lm-headroom")}

      {/* drawing title */}
      <text x={SHEET_WIDTH / 2} y={groundY + 25} fontSize={4.2} fontWeight={700} textAnchor="middle" fill={ink}>{sheetLabel}</text>
      <text x={SHEET_WIDTH / 2} y={groundY + 29} fontSize={2.4} textAnchor="middle" fill={ink}>SCALE 1:{denominator} (A3)</text>

      {/* title block */}
      <g>
        <rect x={5} y={SHEET_HEIGHT - 35} width={SHEET_WIDTH - 10} height={30} fill="#FFFFFF" stroke={ink} strokeWidth={0.5} />
        <line x1={150} x2={150} y1={SHEET_HEIGHT - 35} y2={SHEET_HEIGHT - 5} stroke={ink} strokeWidth={0.3} />
        <line x1={300} x2={300} y1={SHEET_HEIGHT - 35} y2={SHEET_HEIGHT - 5} stroke={ink} strokeWidth={0.3} />
        <line x1={5} x2={SHEET_WIDTH - 5} y1={SHEET_HEIGHT - 20} y2={SHEET_HEIGHT - 20} stroke={ink} strokeWidth={0.3} />
        <text x={8} y={SHEET_HEIGHT - 30} fontSize={2.2} fill="#4B5563">PROJECT</text>
        <text x={8} y={SHEET_HEIGHT - 24} fontSize={3.4} fontWeight={700} fill={ink}>{designName.slice(0, 48)}</text>
        <text x={8} y={SHEET_HEIGHT - 15} fontSize={2.2} fill="#4B5563">SITE</text>
        <text x={8} y={SHEET_HEIGHT - 9} fontSize={2.8} fill={ink}>{plot.widthMetres} m × {plot.depthMetres} m plot, Tamil Nadu ({analysis.summary.floorsLabel})</text>
        <text x={153} y={SHEET_HEIGHT - 30} fontSize={2.2} fill="#4B5563">DRAWING</text>
        <text x={153} y={SHEET_HEIGHT - 24} fontSize={3.4} fontWeight={700} fill={ink}>{sheetLabel}</text>
        <text x={153} y={SHEET_HEIGHT - 15} fontSize={2.2} fill="#4B5563">STATUS</text>
        <text x={153} y={SHEET_HEIGHT - 9} fontSize={2.6} fill="#B91C1C" fontWeight={700}>DRAFT. Not for construction until approved by a licensed engineer or architect.</text>
        <text x={303} y={SHEET_HEIGHT - 30} fontSize={2.2} fill="#4B5563">PREPARED BY</text>
        <text x={303} y={SHEET_HEIGHT - 24} fontSize={2.7} fontWeight={700} fill={ink}>RAMS TECH CIRCLE OPC PVT. LTD.</text>
        <text x={303} y={SHEET_HEIGHT - 15} fontSize={2.2} fill="#4B5563">Build My Business · Building Studio · Dimensions in mm, levels in m</text>
        <text x={303} y={SHEET_HEIGHT - 9} fontSize={2.2} fill="#4B5563">Finishes indicative. Openings follow the plan.</text>
      </g>
    </svg>
  );
};
