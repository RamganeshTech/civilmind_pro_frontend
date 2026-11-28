import { useState } from "react";

/**
 * Before and after, side by side with a slider: the studio's own render on one side and a photo-style image the person made
 * with any image tool on the other. Images stay in the browser tab; nothing is uploaded or stored.
 */
export const BeforeAfterCompare = ({ beforeUrl, afterUrl, beforeLabel = "Studio render", afterLabel = "Photo-style" }: { beforeUrl: string; afterUrl: string; beforeLabel?: string; afterLabel?: string }) => {
  const [position, setPosition] = useState(50);
  return (
    <div className="space-y-1">
      <div className="relative w-full select-none overflow-hidden rounded-xl border border-gray-200 bg-gray-100" style={{ aspectRatio: "16 / 9" }}>
        <img src={afterUrl} alt={afterLabel} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
        <img src={beforeUrl} alt={beforeLabel} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }} draggable={false} />
        <span className="absolute left-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[11px] font-black text-white">{beforeLabel.toUpperCase()}</span>
        <span className="absolute right-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[11px] font-black text-white">{afterLabel.toUpperCase()}</span>
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${position}%` }}>
          <span className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xs font-black text-gray-700 shadow">⟷</span>
        </div>
        <input type="range" min={0} max={100} step={0.5} value={position} onChange={(event) => setPosition(Number(event.target.value))} aria-label="Slide between before and after" className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0" />
      </div>
    </div>
  );
};
