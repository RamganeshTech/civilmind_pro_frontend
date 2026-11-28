/** Mirror of backend/construction/construction.constants.ts. Keep the two files identical below this line. */
/**
 * Building Studio (Tamil Nadu first). Every enum the schema, rules and screens use lives here; the frontend copy
 * (frontend/construction/types/constructionEnums.ts) mirrors it one to one.
 *
 * Honest limits, repeated on every screen: the studio CHECKS, FLAGS and PRE-FILLS. A licensed structural engineer, a
 * registered architect and the local authority carry the legal responsibility. Nothing here is "auto-compliant".
 */

/** Only Tamil Nadu has a rule pack today. A new state is a new rule-pack file, not new code (see rules/). */
export const SUPPORTED_JURISDICTIONS = ["TN"] as const;
export type Jurisdiction = (typeof SUPPORTED_JURISDICTIONS)[number];
export const JURISDICTION_NAMES: Record<Jurisdiction, string> = { TN: "Tamil Nadu" };

export const PLANNING_AUTHORITIES = ["cmda", "dtcp", "corporation", "municipality", "townPanchayat", "villagePanchayat"] as const;
export type PlanningAuthority = (typeof PLANNING_AUTHORITIES)[number];

export const COMPASS_DIRECTIONS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"] as const;
export type CompassDirection = (typeof COMPASS_DIRECTIONS)[number];

/** The area type decides which column of TNCDBR Rule 35 applies. Only "other" is loaded today. */
export const AREA_TYPES = ["other", "continuousBuilding", "ews"] as const;
export type AreaType = (typeof AREA_TYPES)[number];

/** NBC 2016 groups buildings by occupancy. Phase 1 designs Group A (residential) only. */
export const BUILDING_KINDS = ["independentHouse", "apartment"] as const;
export type BuildingKind = (typeof BUILDING_KINDS)[number];
export const BUILDING_KIND_NBC_GROUP: Record<BuildingKind, string> = { independentHouse: "NBC Group A-2 (one or two family dwelling)", apartment: "NBC Group A-4 (flats / apartment house)" };

export const GROUND_FLOOR_USES = ["habitable", "stilt"] as const;
export type GroundFloorUse = (typeof GROUND_FLOOR_USES)[number];

export const ELEVATION_STYLES = ["contemporary", "minimal", "classic", "louvred"] as const;
export type ElevationStyle = (typeof ELEVATION_STYLES)[number];

/** IS 456:2000 Table 3 exposure conditions and Table 5 minimum grade of reinforced concrete [Certain]. */
export const EXPOSURE_CONDITIONS = ["mild", "moderate", "severe", "verySevere", "extreme"] as const;
export type ExposureCondition = (typeof EXPOSURE_CONDITIONS)[number];
export const CONCRETE_GRADES = ["M20", "M25", "M30", "M35", "M40"] as const;
export type ConcreteGrade = (typeof CONCRETE_GRADES)[number];
export const MINIMUM_GRADE_BY_EXPOSURE: Record<ExposureCondition, ConcreteGrade> = { mild: "M20", moderate: "M25", severe: "M30", verySevere: "M35", extreme: "M40" };
export const CHARACTERISTIC_STRENGTH: Record<ConcreteGrade, number> = { M20: 20, M25: 25, M30: 30, M35: 35, M40: 40 };
/** IS 456 Table 16 nominal cover for beams and slabs in millimetres; columns use at least 40 mm (cl. 26.4.2.1). */
export const NOMINAL_COVER_BY_EXPOSURE: Record<ExposureCondition, number> = { mild: 20, moderate: 30, severe: 45, verySevere: 50, extreme: 75 };

export const STEEL_GRADES = ["Fe500", "Fe500D", "Fe550D"] as const;
export type SteelGrade = (typeof STEEL_GRADES)[number];
export const STEEL_YIELD_STRENGTH: Record<SteelGrade, number> = { Fe500: 500, Fe500D: 500, Fe550D: 550 };

/** IS 1893 (Part 1):2016 zone factors Z [Likely]. Zone VI is not handled: the engineer must supply the parameters. */
export const SEISMIC_ZONES = ["II", "III", "IV", "V"] as const;
export type SeismicZone = (typeof SEISMIC_ZONES)[number];
export const ZONE_FACTOR: Record<SeismicZone, number> = { II: 0.1, III: 0.16, IV: 0.24, V: 0.36 };
export const SOIL_TYPES = ["hard", "medium", "soft"] as const;
export type SoilType = (typeof SOIL_TYPES)[number];

export const MAXIMUM_UPPER_FLOORS = 5;
export const MAXIMUM_DESIGNS_PER_ORGANISATION = 2000;

/** Who may work on designs, and who may manage the extension bay. */
/**
 * CivilMind Pro roles (Q32, 2 Nov 2026): admin, owner, staff, cto. The team said the roles may change, so this is the only place
 * that lists them. Everyone may work on designs; admin, owner and cto manage the extension bay and remove entries.
 */
export const CIVILMIND_ROLES = ["admin", "owner", "staff", "cto"] as const;
export const CONSTRUCTION_DESIGN_ROLES = CIVILMIND_ROLES;
export const EXTENSION_ADMIN_ROLES = ["admin", "owner", "cto"] as const;
/** Who may approve a new revision of a signed design (Q3: "a higher staff role"). Which roles count as higher is to be confirmed [Verify]. */
export const REVISION_APPROVER_ROLES = ["admin", "owner", "cto"] as const;

/* ------------------------------------------------------------------ extension bay */

/** What the studio can ask a plug-in to do. A capability is a contract: fixed input, fixed output, golden test cases. */
export const CAPABILITY_IDS = [
  "rules.check", "structure.preDesign", "structure.analyse", "quantities.takeoff", "ifc.export", "ifc.import",
  "drawing.dxf", "clash.detect", "design.generate", "energy.simulate",
] as const;
export type CapabilityId = (typeof CAPABILITY_IDS)[number];

/** Where an adapter's code runs. Everything except "builtin" is isolated from the CRM's own process. */
export const ADAPTER_RUNTIMES = ["builtin", "webWorker", "wasm", "httpService"] as const;
export type AdapterRuntime = (typeof ADAPTER_RUNTIMES)[number];

/** proposed → sandbox → shadow → active, with rejected and retired as exits. One step at a time. */
export const ADAPTER_STAGES = ["proposed", "sandbox", "shadow", "active", "retired", "rejected"] as const;
export type AdapterStage = (typeof ADAPTER_STAGES)[number];

export const ADAPTER_PERMISSIONS = ["network", "fileRead", "fileWrite"] as const;
export type AdapterPermission = (typeof ADAPTER_PERMISSIONS)[number];

/** Licences that may be bundled or called as a service without legal review [Likely]; everything else needs a lawyer's note. */
export const LICENCES_CLEARED = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "MPL-2.0", "LGPL-3.0", "Unlicense", "CC0-1.0"] as const;
export const LICENCES_NEEDING_REVIEW = ["GPL-2.0", "GPL-3.0", "AGPL-3.0", "SSPL-1.0", "proprietary", "other"] as const;
export const LICENCE_UNKNOWN = "unknown";

/** Shadow runs must agree with the active adapter within this relative difference before a candidate can go live. */
export const SHADOW_TOLERANCE = 0.02;
export const MAXIMUM_ADAPTERS = 300;
