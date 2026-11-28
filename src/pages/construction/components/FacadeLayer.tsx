/** Draws the facade components the client placed on one elevation sheet, in the same scale and look as the rest of the sheet. */
import type { ResolvedFacadePlacement } from "../types/construction.types";

interface FacadeLayerProps {
  placements: ResolvedFacadePlacement[];
  X: (metres: number) => number;
  Y: (metres: number) => number;
  metresToSheet: number;
  ink: string;
  isColour: boolean;
  fill: (colour: string) => string;
  parapetTop: number;
  patternPrefix: string;
  designName: string;
}

const PLANT = "#4F8A4B";

export const FacadeLayer = ({ placements, X, Y, metresToSheet: mm, ink, isColour, fill, parapetTop, patternPrefix, designName }: FacadeLayerProps) => (
  <g data-facade-layer="true">
    {placements.filter((item) => item.anchor !== "ground").map((item) => {
      const { leftMetres: left, rightMetres: right, bottomMetres: bottom, topMetres: top, widthMetres: width, heightMetres: height } = item;
      const common = { stroke: ink, strokeWidth: 0.3 } as const;
      const key = `facade-${item.placementId}`;

      if (item.componentId === "balconyPlanter") {
        const barCount = Math.max(2, Math.floor(width / 0.12));
        const glass = item.finish === "whiteGlass";
        return (
          <g key={key} data-facade-part={item.componentId}>
            <rect x={X(left - 0.05)} y={Y(bottom)} width={(width + 0.1) * mm} height={0.16 * mm} fill={fill(item.colour)} {...common} />
            <rect x={X(left)} y={Y(bottom + height)} width={width * mm} height={(height - 0.1) * mm} fill={isColour ? (glass ? "#CFE9F5" : "none") : "none"} fillOpacity={glass ? 0.45 : 1} {...common} />
            {!glass && Array.from({ length: barCount }, (_, bar) => <line key={bar} x1={X(left + ((bar + 1) * width) / (barCount + 1))} x2={X(left + ((bar + 1) * width) / (barCount + 1))} y1={Y(bottom + 0.1)} y2={Y(bottom + height)} stroke={ink} strokeWidth={0.2} />)}
            <line x1={X(left)} x2={X(left + width)} y1={Y(bottom + height)} y2={Y(bottom + height)} stroke={ink} strokeWidth={0.6} />
            <rect x={X(left + 0.1)} y={Y(bottom + 0.5)} width={(width - 0.2) * mm} height={0.34 * mm} fill={isColour ? "#7B5E45" : "none"} {...common} />
            {Array.from({ length: Math.max(3, Math.round(width / 0.28)) }, (_, bush) => {
              const count = Math.max(3, Math.round(width / 0.28));
              return <circle key={bush} cx={X(left + 0.25 + (bush * (width - 0.5)) / Math.max(1, count - 1))} cy={Y(bottom + 0.58)} r={0.17 * mm} fill={isColour ? PLANT : "none"} stroke={ink} strokeWidth={0.2} />;
            })}
          </g>
        );
      }

      if (item.componentId === "featureWall") {
        return (
          <g key={key} data-facade-part={item.componentId}>
            <rect x={X(left)} y={Y(top)} width={width * mm} height={height * mm} fill={fill(item.colour)} {...common} strokeWidth={0.45} />
            <rect x={X(left)} y={Y(top)} width={width * mm} height={height * mm} fill={`url(#${patternPrefix}-stone)`} />
          </g>
        );
      }

      if (item.componentId === "woodSlatPanel") {
        const count = Math.max(4, Math.round(width / 0.09));
        return (
          <g key={key} data-facade-part={item.componentId}>
            <rect x={X(left)} y={Y(top)} width={width * mm} height={height * mm} fill={fill(item.colour)} {...common} strokeWidth={0.45} />
            {Array.from({ length: count - 1 }, (_, slat) => <line key={slat} x1={X(left + ((slat + 1) * width) / count)} x2={X(left + ((slat + 1) * width) / count)} y1={Y(top)} y2={Y(bottom)} stroke={isColour ? "#000" : ink} strokeOpacity={isColour ? 0.35 : 1} strokeWidth={0.15} />)}
          </g>
        );
      }

      if (item.componentId === "louvreScreen") {
        const count = Math.max(5, Math.round(width / 0.12));
        return (
          <g key={key} data-facade-part={item.componentId}>
            <rect x={X(left)} y={Y(top)} width={width * mm} height={height * mm} fill={isColour ? "#000" : "none"} fillOpacity={0.12} {...common} />
            {Array.from({ length: count }, (_, fin) => <rect key={fin} x={X(left + ((fin + 0.5) * width) / count - 0.025)} y={Y(top)} width={0.05 * mm} height={height * mm} fill={fill(item.colour)} stroke={ink} strokeWidth={0.12} />)}
          </g>
        );
      }

      if (item.componentId === "entranceCanopy" || item.componentId === "chajjaBand") {
        const pad = item.componentId === "entranceCanopy" ? 0.1 : 0.05;
        return (
          <g key={key} data-facade-part={item.componentId}>
            {isColour && <rect x={X(left)} y={Y(bottom)} width={width * mm} height={0.35 * mm} fill="#000" opacity={0.12} />}
            <rect x={X(left - pad)} y={Y(top)} width={(width + pad * 2) * mm} height={Math.max(0.4, height * mm)} fill={fill(item.colour)} {...common} strokeWidth={0.45} />
          </g>
        );
      }

      if (item.componentId === "porticoColumns") {
        const base = item.level === 0 ? bottom : bottom;
        return (
          <g key={key} data-facade-part={item.componentId}>
            {[left, right - 0.3].map((post, index) => <rect key={index} x={X(post)} y={Y(top - 0.2)} width={0.3 * mm} height={(top - 0.2 - base) * mm} fill={fill(item.colour)} {...common} strokeWidth={0.45} />)}
            <rect x={X(left - 0.15)} y={Y(top)} width={(width + 0.3) * mm} height={0.2 * mm} fill={fill(item.colour)} {...common} strokeWidth={0.5} />
            {isColour && <rect x={X(left)} y={Y(top - 0.2)} width={width * mm} height={0.3 * mm} fill="#000" opacity={0.12} />}
          </g>
        );
      }

      if (item.componentId === "greenWall") {
        const columns = Math.max(3, Math.round(width / 0.22));
        const rows = Math.max(3, Math.round(height / 0.22));
        return (
          <g key={key} data-facade-part={item.componentId}>
            <rect x={X(left)} y={Y(top)} width={width * mm} height={height * mm} fill={fill(item.colour)} {...common} strokeWidth={0.45} />
            {Array.from({ length: columns * rows }, (_, cell) => {
              const column = cell % columns;
              const row = Math.floor(cell / columns);
              const wobble = Math.sin(cell * 12.9898) * 0.5 + 0.5;
              return <circle key={cell} cx={X(left + ((column + 0.5) * width) / columns)} cy={Y(bottom + ((row + 0.5) * height) / rows)} r={(0.07 + wobble * 0.05) * mm} fill={isColour ? (wobble > 0.5 ? "#6FAE63" : "#2F5F3A") : "none"} stroke={ink} strokeWidth={0.1} />;
            })}
          </g>
        );
      }

      if (item.componentId === "parapetBand") {
        const jaali = item.finish === "whiteJaali";
        return (
          <g key={key} data-facade-part={item.componentId}>
            <rect x={X(left)} y={Y(top)} width={width * mm} height={height * mm} fill={fill(item.colour)} {...common} strokeWidth={0.4} />
            {jaali && Array.from({ length: Math.floor(width / 0.2) }, (_, cell) => Array.from({ length: Math.max(1, Math.floor(height / 0.2)) }, (__, row) => (
              <rect key={`${cell}-${row}`} x={X(left + 0.05 + cell * 0.2)} y={Y(top - 0.05 - row * 0.2)} width={0.1 * mm} height={0.1 * mm} fill={isColour ? "#8C9AA5" : "none"} stroke={ink} strokeWidth={0.1} />
            )))}
          </g>
        );
      }

      if (item.componentId === "pergola") {
        // Only the part above the parapet is seen; the rest is behind the wall.
        const seenBottom = Math.max(bottom, parapetTop);
        const rafters = Math.max(5, Math.round(width / 0.35));
        return (
          <g key={key} data-facade-part={item.componentId}>
            {[left, right - 0.12].map((post, index) => <rect key={index} x={X(post)} y={Y(top)} width={0.12 * mm} height={(top - seenBottom) * mm} fill={fill(item.colour)} stroke={ink} strokeWidth={0.3} />)}
            <rect x={X(left - 0.2)} y={Y(top)} width={(width + 0.4) * mm} height={0.18 * mm} fill={fill(item.colour)} stroke={ink} strokeWidth={0.35} />
            {Array.from({ length: rafters }, (_, rafter) => <rect key={rafter} x={X(left - 0.2 + ((rafter + 0.5) * (width + 0.4)) / rafters - 0.03)} y={Y(top + 0.08)} width={0.06 * mm} height={0.08 * mm} fill={fill(item.colour)} stroke={ink} strokeWidth={0.12} />)}
          </g>
        );
      }

      if (item.componentId === "nameSign") {
        const dark = item.finish === "brassOnDark";
        return (
          <g key={key} data-facade-part={item.componentId}>
            <rect x={X(left)} y={Y(top)} width={width * mm} height={height * mm} fill={isColour ? (dark ? "#2B2E33" : "#8A8F94") : "none"} {...common} strokeWidth={0.4} />
            <text x={X(item.centreMetres)} y={Y(bottom + height / 2) + 1} fontSize={Math.min(3.2, height * mm * 0.5)} textAnchor="middle" fontWeight={700} fill={isColour ? item.colour : ink}>{designName.slice(0, 14).toUpperCase() || "YOUR NAME"}</text>
          </g>
        );
      }
      return null;
    })}
  </g>
);
