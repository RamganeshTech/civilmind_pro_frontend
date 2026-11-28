import { useState } from "react";
import type { DesignAnalysis, RoomKind } from "../types/construction.types";

const ROOM_FILL: Record<RoomKind, string> = {
  living: "#FDE9C9", dining: "#FCE3B6", kitchen: "#D9ECD3", bedroom: "#DCE6F8", bathroom: "#CFE9EE", toilet: "#CFE9EE", stair: "#E5E7EB", lobby: "#EEE9F8",
  parking: "#E7E5E4", utility: "#EFE7DA", lounge: "#FBE7E1", study: "#E8E3F5", balcony: "#E6F3DF",
};

/** Floor plan drawn to scale. The road is at the bottom. Dashed lines show the open space the rules ask for. */
export const PlanView = ({ analysis }: { analysis: DesignAnalysis }) => {
  const [floorIndex, setFloorIndex] = useState(0);
  const floor = analysis.floors[Math.min(floorIndex, analysis.floors.length - 1)];
  const { plot, buildable, footprint, required } = analysis.envelope;
  const margin = 1.6;
  const width = plot.widthMetres + margin * 2;
  const height = plot.depthMetres + margin * 2;
  const x = (metres: number) => margin + metres;
  const y = (metres: number) => margin + plot.depthMetres - metres; // road (0) at the bottom

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1" role="tablist" aria-label="Floor">
        {analysis.floors.map((entry, index) => (
          <button key={entry.floorIndex} type="button" role="tab" aria-selected={index === floorIndex} onClick={() => setFloorIndex(index)} className={`rounded-md px-2.5 py-1 text-xs font-bold ${index === floorIndex ? "bg-indigo-700 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>{entry.name}</button>
        ))}
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full rounded-xl border border-gray-200 bg-white" role="img" aria-label={`Plan of ${floor?.name ?? "floor"}`}>
        <rect x={0} y={y(0)} width={width} height={margin} fill="#9CA3AF" opacity={0.35} />
        <text x={width / 2} y={y(0) + margin * 0.7} fontSize={0.4} textAnchor="middle" fill="#374151">ROAD (front side)</text>
        <rect x={x(plot.xMinMetres)} y={y(plot.yMinMetres + plot.depthMetres)} width={plot.widthMetres} height={plot.depthMetres} fill="#F9FAFB" stroke="#111827" strokeWidth={0.1} />
        <rect x={x(buildable.xMinMetres)} y={y(buildable.yMinMetres + buildable.depthMetres)} width={buildable.widthMetres} height={buildable.depthMetres} fill="none" stroke="#DC2626" strokeWidth={0.07} strokeDasharray="0.4 0.3" />
        <rect x={x(footprint.xMinMetres)} y={y(footprint.yMinMetres + footprint.depthMetres)} width={footprint.widthMetres} height={footprint.depthMetres} fill="#fff" stroke="#1F2937" strokeWidth={0.12} />
        {floor?.rooms.map((room) => (
          <g key={room.roomId}>
            <rect x={x(room.rectangle.xMinMetres)} y={y(room.rectangle.yMinMetres + room.rectangle.depthMetres)} width={room.rectangle.widthMetres} height={room.rectangle.depthMetres} fill={ROOM_FILL[room.kind]} stroke="#4B5563" strokeWidth={0.05} />
            <text x={x(room.rectangle.xMinMetres + room.rectangle.widthMetres / 2)} y={y(room.rectangle.yMinMetres + room.rectangle.depthMetres / 2) - 0.1} fontSize={Math.min(0.34, room.rectangle.widthMetres / Math.max(6, room.name.length * 0.62))} textAnchor="middle" fill="#111827" fontWeight={700}>{room.name}</text>
            <text x={x(room.rectangle.xMinMetres + room.rectangle.widthMetres / 2)} y={y(room.rectangle.yMinMetres + room.rectangle.depthMetres / 2) + 0.3} fontSize={0.26} textAnchor="middle" fill="#4B5563">{room.areaSquareMetres.toFixed(1)} m²</text>
          </g>
        ))}
        {analysis.structure.grid.positions.map((position) => <rect key={`${position.xMetres}-${position.yMetres}`} x={x(position.xMetres) - 0.15} y={y(position.yMetres) - 0.15} width={0.3} height={0.3} fill="#111827" />)}
        {floor?.windows.map((window, index) => {
          const room = floor.rooms.find((candidate) => candidate.roomId === window.roomId);
          if (!room) return null;
          const r = room.rectangle;
          const vertical = window.side === "left" || window.side === "right";
          const fixed = window.side === "front" ? r.yMinMetres : window.side === "rear" ? r.yMinMetres + r.depthMetres : window.side === "left" ? r.xMinMetres : r.xMinMetres + r.widthMetres;
          return vertical
            ? <rect key={`w${index}`} x={x(fixed) - 0.1} y={y(window.centreMetres + window.widthMetres / 2)} width={0.2} height={window.widthMetres} fill="#38BDF8" />
            : <rect key={`w${index}`} x={x(window.centreMetres - window.widthMetres / 2)} y={y(fixed) - 0.1} width={window.widthMetres} height={0.2} fill="#38BDF8" />;
        })}
      </svg>
      <p className="mt-1 text-xs text-gray-700">Plot {plot.widthMetres} × {plot.depthMetres} m · open space the rules ask for: front {required.frontMetres} m · rear {required.rearMetres} m · left {required.leftMetres} m · right {required.rightMetres} m.</p>
      <p className="mt-1 text-[11px] text-text-soft">Concept layout only. Red dashed line: where the building may stand. Black squares: columns from the pre-design grid. Blue: windows.</p>
    </div>
  );
};
