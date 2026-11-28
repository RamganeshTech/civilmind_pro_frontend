/**
 * Facade components: the pieces a client can add to an elevation (balcony with planter, stone wall, wood slats, pergola,
 * louvre screen, parapet band, gate with pillars, lit name panel) and the ready-made style templates built from them.
 *
 * This file is pure data and has no imports, so the backend and the screens use the same copy. The frontend file
 * (frontend/construction/types/facadeCatalogue.ts) must stay identical to this one; a test checks that.
 *
 * Sample rates are [Guessing] figures for Tamil Nadu 2026. CivilMind's rates replace them by rate key.
 */

export const FACADE_SIDES = ["front", "rear", "left", "right"] as const;
export type FacadeSideName = (typeof FACADE_SIDES)[number];

export const FACADE_COMPONENT_IDS = ["balconyPlanter", "featureWall", "woodSlatPanel", "pergola", "louvreScreen", "parapetBand", "gatePillars", "nameSign", "entranceCanopy", "chajjaBand", "porticoColumns", "greenWall"] as const;
export type FacadeComponentId = (typeof FACADE_COMPONENT_IDS)[number];

/** storey = sits on a floor (level 0 is the ground or stilt floor); terrace = on the roof; parapet = on the parapet wall; ground = at the plot front, outside the building. */
export type FacadeAnchor = "storey" | "terrace" | "parapet" | "ground";
export type FacadeQuantityBasis = "area" | "length" | "each";

export interface FacadeFinish { key: string; label: string; colour: string }
export interface FacadeComponentSpec {
  id: FacadeComponentId;
  label: string;
  note: string;
  anchor: FacadeAnchor;
  /** Height of the bottom edge above the anchor level. */
  bottomOffsetMetres: number;
  defaultWidthMetres: number; minimumWidthMetres: number; maximumWidthMetres: number;
  defaultHeightMetres: number; minimumHeightMetres: number; maximumHeightMetres: number;
  /** How far it sticks out of the wall (balcony, pergola) or stands clear of it (gate). */
  projectionMetres: number;
  /** Only these sides are allowed (the gate only makes sense on the road side). */
  sides: readonly FacadeSideName[];
  rateKey: string;
  basis: FacadeQuantityBasis;
  /** Cantilevers need a structural check by the engineer. */
  isCantilever: boolean;
  finishes: readonly FacadeFinish[];
}

const ALL_SIDES = FACADE_SIDES;

export const FACADE_COMPONENTS: readonly FacadeComponentSpec[] = [
  {
    id: "balconyPlanter", label: "Balcony with planter", note: "Projecting slab with a glass or solid rail and a planter box along the edge.", anchor: "storey", bottomOffsetMetres: 0,
    defaultWidthMetres: 2.4, minimumWidthMetres: 1.2, maximumWidthMetres: 6, defaultHeightMetres: 1.1, minimumHeightMetres: 0.9, maximumHeightMetres: 1.2, projectionMetres: 1.2, sides: ALL_SIDES,
    rateKey: "civil.facade.balcony", basis: "length", isCantilever: true,
    finishes: [{ key: "whiteGlass", label: "White slab, glass rail", colour: "#F4F2EE" }, { key: "greyMs", label: "Grey slab, MS rail", colour: "#9AA0A6" }, { key: "woodTop", label: "Wood-look edge", colour: "#9A6A3F" }],
  },
  {
    id: "featureWall", label: "Stone or textured feature wall", note: "Cladding or textured plaster over the wall, set 40 mm proud.", anchor: "storey", bottomOffsetMetres: 0,
    defaultWidthMetres: 3, minimumWidthMetres: 0.9, maximumWidthMetres: 12, defaultHeightMetres: 3, minimumHeightMetres: 0.9, maximumHeightMetres: 4.5, projectionMetres: 0.04, sides: ALL_SIDES,
    rateKey: "civil.facade.cladding", basis: "area", isCantilever: false,
    finishes: [{ key: "greyStone", label: "Grey stone", colour: "#8A8F94" }, { key: "sandStone", label: "Sand stone", colour: "#C9B089" }, { key: "darkTexture", label: "Dark texture", colour: "#4A4E54" }],
  },
  {
    id: "woodSlatPanel", label: "Wood-slat panel", note: "Vertical wood-look slats (HPL, WPC or treated timber) on a frame.", anchor: "storey", bottomOffsetMetres: 0,
    defaultWidthMetres: 2.4, minimumWidthMetres: 0.9, maximumWidthMetres: 8, defaultHeightMetres: 3, minimumHeightMetres: 0.9, maximumHeightMetres: 4.5, projectionMetres: 0.06, sides: ALL_SIDES,
    rateKey: "civil.facade.woodslat", basis: "area", isCantilever: false,
    finishes: [{ key: "teak", label: "Teak tone", colour: "#9A6A3F" }, { key: "walnut", label: "Walnut tone", colour: "#6B4A32" }, { key: "oak", label: "Light oak", colour: "#C8A77A" }],
  },
  {
    id: "pergola", label: "Terrace pergola", note: "Open beams over the terrace, seen above the parapet.", anchor: "terrace", bottomOffsetMetres: 0,
    defaultWidthMetres: 4, minimumWidthMetres: 2, maximumWidthMetres: 10, defaultHeightMetres: 2.4, minimumHeightMetres: 2.1, maximumHeightMetres: 3, projectionMetres: 0, sides: ALL_SIDES,
    rateKey: "civil.facade.pergola", basis: "length", isCantilever: false,
    finishes: [{ key: "blackSteel", label: "Black steel", colour: "#2B2E33" }, { key: "whiteSteel", label: "White steel", colour: "#EDEDED" }, { key: "timber", label: "Timber", colour: "#8A5E37" }],
  },
  {
    id: "louvreScreen", label: "Louvre screen", note: "Vertical or angled louvres that cut glare and give privacy.", anchor: "storey", bottomOffsetMetres: 0,
    defaultWidthMetres: 2.4, minimumWidthMetres: 0.9, maximumWidthMetres: 8, defaultHeightMetres: 2.7, minimumHeightMetres: 0.9, maximumHeightMetres: 4.5, projectionMetres: 0.15, sides: ALL_SIDES,
    rateKey: "civil.facade.louvre", basis: "area", isCantilever: false,
    finishes: [{ key: "whiteAluminium", label: "White aluminium", colour: "#F0F0EE" }, { key: "charcoal", label: "Charcoal", colour: "#3A3D42" }, { key: "woodFinish", label: "Wood finish", colour: "#A07040" }],
  },
  {
    id: "parapetBand", label: "Parapet band or jaali", note: "A decorative band or perforated jaali on the parapet.", anchor: "parapet", bottomOffsetMetres: 0,
    defaultWidthMetres: 4, minimumWidthMetres: 1, maximumWidthMetres: 30, defaultHeightMetres: 0.6, minimumHeightMetres: 0.3, maximumHeightMetres: 1, projectionMetres: 0.05, sides: ALL_SIDES,
    rateKey: "civil.facade.parapetband", basis: "length", isCantilever: false,
    finishes: [{ key: "darkBand", label: "Dark band", colour: "#3A3D42" }, { key: "stoneBand", label: "Stone band", colour: "#8A8F94" }, { key: "whiteJaali", label: "White jaali", colour: "#F4F2EE" }],
  },
  {
    id: "gatePillars", label: "Gate with pillars", note: "Compound gate between two pillars at the road boundary. Front side only.", anchor: "ground", bottomOffsetMetres: 0,
    defaultWidthMetres: 3.6, minimumWidthMetres: 2.4, maximumWidthMetres: 6, defaultHeightMetres: 1.8, minimumHeightMetres: 1.5, maximumHeightMetres: 2.4, projectionMetres: 0, sides: ["front"],
    rateKey: "civil.facade.gate", basis: "each", isCantilever: false,
    finishes: [{ key: "blackMs", label: "Black MS gate, stone pillars", colour: "#2B2E33" }, { key: "woodGate", label: "Wood-look gate", colour: "#8A5E37" }, { key: "whiteGate", label: "White gate", colour: "#EDEDED" }],
  },
  {
    id: "nameSign", label: "Lit name panel", note: "A backlit name or number panel near the entrance.", anchor: "storey", bottomOffsetMetres: 1.9,
    defaultWidthMetres: 1.8, minimumWidthMetres: 0.6, maximumWidthMetres: 4, defaultHeightMetres: 0.5, minimumHeightMetres: 0.3, maximumHeightMetres: 1, projectionMetres: 0.05, sides: ALL_SIDES,
    rateKey: "civil.facade.signage", basis: "each", isCantilever: false,
    finishes: [{ key: "brassOnDark", label: "Brass on dark", colour: "#C8A24A" }, { key: "whiteOnGrey", label: "White on grey", colour: "#F4F2EE" }],
  },
  {
    id: "entranceCanopy", label: "Entrance canopy", note: "A slim projecting slab over the main door.", anchor: "storey", bottomOffsetMetres: 2.4,
    defaultWidthMetres: 3, minimumWidthMetres: 1.2, maximumWidthMetres: 8, defaultHeightMetres: 0.15, minimumHeightMetres: 0.1, maximumHeightMetres: 0.3, projectionMetres: 1.2, sides: ALL_SIDES,
    rateKey: "civil.facade.canopy", basis: "length", isCantilever: true,
    finishes: [{ key: "whiteSlab", label: "White slab", colour: "#F4F2EE" }, { key: "darkSlab", label: "Dark slab", colour: "#3A3D42" }, { key: "woodSlab", label: "Wood-look soffit", colour: "#9A6A3F" }],
  },
  {
    id: "chajjaBand", label: "Sunshade (chajja) band", note: "A continuous horizontal sunshade over a row of windows.", anchor: "storey", bottomOffsetMetres: 2.3,
    defaultWidthMetres: 6, minimumWidthMetres: 1.2, maximumWidthMetres: 14, defaultHeightMetres: 0.12, minimumHeightMetres: 0.08, maximumHeightMetres: 0.25, projectionMetres: 0.6, sides: ALL_SIDES,
    rateKey: "civil.facade.chajja", basis: "length", isCantilever: true,
    finishes: [{ key: "whiteChajja", label: "White", colour: "#F4F2EE" }, { key: "greyChajja", label: "Grey", colour: "#8A8F94" }, { key: "darkChajja", label: "Charcoal", colour: "#3A3D42" }],
  },
  {
    id: "porticoColumns", label: "Portico with columns", note: "Two columns carrying a roof slab in front of the entrance.", anchor: "storey", bottomOffsetMetres: 0,
    defaultWidthMetres: 3.6, minimumWidthMetres: 2.4, maximumWidthMetres: 7, defaultHeightMetres: 2.9, minimumHeightMetres: 2.4, maximumHeightMetres: 3.3, projectionMetres: 1.5, sides: ALL_SIDES,
    rateKey: "civil.facade.portico", basis: "each", isCantilever: false,
    finishes: [{ key: "whitePortico", label: "White columns", colour: "#F4F2EE" }, { key: "stonePortico", label: "Stone-clad columns", colour: "#8A8F94" }, { key: "darkPortico", label: "Dark columns", colour: "#3A3D42" }],
  },
  {
    id: "greenWall", label: "Green wall (planted)", note: "A planted vertical panel with drip irrigation.", anchor: "storey", bottomOffsetMetres: 0,
    defaultWidthMetres: 2.4, minimumWidthMetres: 0.9, maximumWidthMetres: 8, defaultHeightMetres: 3, minimumHeightMetres: 0.9, maximumHeightMetres: 4.5, projectionMetres: 0.15, sides: ALL_SIDES,
    rateKey: "civil.facade.greenwall", basis: "area", isCantilever: false,
    finishes: [{ key: "freshGreen", label: "Fresh green", colour: "#4F8A4B" }, { key: "deepGreen", label: "Deep green", colour: "#2F5F3A" }],
  },
];

export const FACADE_COMPONENT_BY_ID: Record<FacadeComponentId, FacadeComponentSpec> = Object.fromEntries(FACADE_COMPONENTS.map((spec) => [spec.id, spec])) as Record<FacadeComponentId, FacadeComponentSpec>;

/** Sample rates per unit of the component's basis: area = m², length = running metre of width, each = nos. [Guessing] */
export const FACADE_SAMPLE_RATES: Record<string, { rate: number; unit: string; label: string }> = {
  "civil.facade.balcony": { rate: 9500, unit: "m", label: "Balcony slab, rail and planter, per metre of width" },
  "civil.facade.cladding": { rate: 1800, unit: "m²", label: "Stone or textured feature wall" },
  "civil.facade.woodslat": { rate: 2400, unit: "m²", label: "Wood-slat panel with frame" },
  "civil.facade.pergola": { rate: 7500, unit: "m", label: "Terrace pergola, per metre of width" },
  "civil.facade.louvre": { rate: 3200, unit: "m²", label: "Louvre screen" },
  "civil.facade.parapetband": { rate: 900, unit: "m", label: "Parapet band or jaali, per metre" },
  "civil.facade.gate": { rate: 85000, unit: "nos", label: "Gate with two pillars" },
  "civil.facade.canopy": { rate: 6500, unit: "m", label: "Entrance canopy slab, per metre of width" },
  "civil.facade.chajja": { rate: 2800, unit: "m", label: "Sunshade band, per metre" },
  "civil.facade.portico": { rate: 45000, unit: "nos", label: "Portico with two columns and roof slab" },
  "civil.facade.greenwall": { rate: 3500, unit: "m²", label: "Planted green wall with irrigation" },
  "civil.facade.signage": { rate: 12000, unit: "nos", label: "Lit name panel" },
};

/** What a person enters. The server gives every placement an id when it reads the design. */
export interface FacadePlacementInput {
  componentId: FacadeComponentId;
  side: FacadeSideName;
  /** 0 = the ground (or stilt) floor, 1 = the next floor... Ignored for terrace, parapet and ground anchors. */
  level: number;
  /** Metres along the facade from its left edge, as seen from outside. */
  centreMetres: number;
  widthMetres: number;
  heightMetres: number;
  finish: string;
}

export const MAXIMUM_FACADE_PLACEMENTS = 24;

/* ------------------------------------------------------------------ style templates */

export type TemplateLevel = "ground" | "top" | number;
export interface TemplatePiece { componentId: FacadeComponentId; side: FacadeSideName; level: TemplateLevel; centreFraction: number; widthMetres?: number; finish?: string }
export interface FacadeTemplate { id: string; label: string; note: string; style: "contemporary" | "minimal" | "classic" | "louvred"; pieces: readonly TemplatePiece[] }

export const FACADE_TEMPLATES: readonly FacadeTemplate[] = [
  {
    id: "modernBalcony", label: "Modern balcony house", note: "Projecting balcony with planter, a stone feature wall at the entrance, a pergola on the terrace and a lit name panel.", style: "contemporary",
    pieces: [
      { componentId: "balconyPlanter", side: "front", level: "top", centreFraction: 0.68, widthMetres: 2.8, finish: "whiteGlass" },
      { componentId: "featureWall", side: "front", level: "ground", centreFraction: 0.2, widthMetres: 2.4, finish: "greyStone" },
      { componentId: "nameSign", side: "front", level: "ground", centreFraction: 0.5, finish: "brassOnDark" },
      { componentId: "pergola", side: "front", level: "top", centreFraction: 0.5, widthMetres: 4, finish: "blackSteel" },
      { componentId: "gatePillars", side: "front", level: "ground", centreFraction: 0.5, finish: "blackMs" },
    ],
  },
  {
    id: "warmStoneWood", label: "Warm stone and wood", note: "Wood slats beside the door, stone wall above, a dark parapet band and a wood-look gate.", style: "classic",
    pieces: [
      { componentId: "woodSlatPanel", side: "front", level: "ground", centreFraction: 0.22, widthMetres: 2.4, finish: "teak" },
      { componentId: "featureWall", side: "front", level: "top", centreFraction: 0.78, widthMetres: 3, finish: "sandStone" },
      { componentId: "parapetBand", side: "front", level: "top", centreFraction: 0.5, widthMetres: 5, finish: "darkBand" },
      { componentId: "nameSign", side: "front", level: "ground", centreFraction: 0.55, finish: "brassOnDark" },
      { componentId: "gatePillars", side: "front", level: "ground", centreFraction: 0.5, finish: "woodGate" },
    ],
  },
  {
    id: "louvredMinimal", label: "Louvred minimal", note: "Clean white wall with a louvre screen over the upper floor, a slim balcony and a white jaali band.", style: "louvred",
    pieces: [
      { componentId: "louvreScreen", side: "front", level: "top", centreFraction: 0.3, widthMetres: 3, finish: "whiteAluminium" },
      { componentId: "balconyPlanter", side: "front", level: "top", centreFraction: 0.75, widthMetres: 2.4, finish: "greyMs" },
      { componentId: "parapetBand", side: "front", level: "top", centreFraction: 0.5, widthMetres: 4, finish: "whiteJaali" },
      { componentId: "nameSign", side: "front", level: "ground", centreFraction: 0.5, finish: "whiteOnGrey" },
    ],
  },
];

export interface TemplateGeometry { facadeWidthMetres: Record<FacadeSideName, number>; upperFloors: number }

/** Turns a template into placements that fit this building: top floor, ground floor, and positions as a fraction of the facade. */
export const expandTemplate = (template: FacadeTemplate, geometry: TemplateGeometry): FacadePlacementInput[] => {
  const result: FacadePlacementInput[] = [];
  for (const piece of template.pieces) {
    const spec = FACADE_COMPONENT_BY_ID[piece.componentId];
    const facadeWidth = geometry.facadeWidthMetres[piece.side];
    if (!(facadeWidth > 0)) continue;
    const level = piece.level === "ground" ? 0 : piece.level === "top" ? geometry.upperFloors : Math.min(piece.level, geometry.upperFloors);
    const width = Math.min(piece.widthMetres ?? spec.defaultWidthMetres, spec.maximumWidthMetres, Math.max(spec.minimumWidthMetres, facadeWidth - 0.4));
    const centre = Math.min(facadeWidth - width / 2 - 0.1, Math.max(width / 2 + 0.1, piece.centreFraction * facadeWidth));
    result.push({
      componentId: piece.componentId, side: piece.side, level, centreMetres: Math.round(centre * 100) / 100, widthMetres: Math.round(width * 100) / 100,
      heightMetres: spec.defaultHeightMetres, finish: piece.finish ?? spec.finishes[0].key,
    });
  }
  return result;
};
