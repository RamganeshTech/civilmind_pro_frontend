import type { AreaType, BuildingKind, CompassDirection, ConcreteGrade, ElevationStyle, ExposureCondition, GroundFloorUse, PlanningAuthority, SeismicZone, SoilType, SteelGrade, AdapterStage, CapabilityId } from "./constructionEnums";

export const PLANNING_AUTHORITY_LABELS: Record<PlanningAuthority, string> = { cmda: "CMDA (Chennai Metropolitan Area)", dtcp: "DTCP (Directorate of Town & Country Planning)", corporation: "City Corporation", municipality: "Municipality", townPanchayat: "Town Panchayat", villagePanchayat: "Village Panchayat" };
export const AREA_TYPE_LABELS: Record<AreaType, string> = { other: "Other areas (Rule 35, standard)", continuousBuilding: "Continuous building area (not loaded yet)", ews: "EWS tenements (not loaded yet)" };
export const BUILDING_KIND_LABELS: Record<BuildingKind, string> = { independentHouse: "Independent house", apartment: "Apartment / flats" };
export const GROUND_FLOOR_USE_LABELS: Record<GroundFloorUse, string> = { habitable: "Ground floor (rooms)", stilt: "Stilt (parking below)" };
export const ELEVATION_STYLE_LABELS: Record<ElevationStyle, string> = { contemporary: "Contemporary", minimal: "Minimal", classic: "Classic", louvred: "Louvred" };
export const EXPOSURE_LABELS: Record<ExposureCondition, string> = { mild: "Mild", moderate: "Moderate", severe: "Severe", verySevere: "Very severe", extreme: "Extreme" };
export const SOIL_LABELS: Record<SoilType, string> = { hard: "Hard / rock", medium: "Medium", soft: "Soft" };
export const COMPASS_LABELS: Record<CompassDirection, string> = { N: "North", NE: "North-east", E: "East", SE: "South-east", S: "South", SW: "South-west", W: "West", NW: "North-west" };
export const SEISMIC_ZONE_LABELS: Record<SeismicZone, string> = { II: "Zone II", III: "Zone III", IV: "Zone IV", V: "Zone V" };
export const CONCRETE_GRADE_AUTO = "auto";
export const STEEL_GRADE_LABELS: Record<SteelGrade, string> = { Fe500: "Fe 500", Fe500D: "Fe 500D", Fe550D: "Fe 550D" };
export const CONCRETE_GRADE_LABELS: Record<ConcreteGrade, string> = { M20: "M20", M25: "M25", M30: "M30", M35: "M35", M40: "M40" };
export const STAGE_LABELS: Record<AdapterStage, string> = { proposed: "Proposed", sandbox: "Sandbox", shadow: "Shadow run", active: "Active", retired: "Retired", rejected: "Rejected" };
export const CAPABILITY_LABELS: Record<CapabilityId, string> = {
  "rules.check": "Rule check", "structure.preDesign": "Structural pre-design", "structure.analyse": "Structural analysis", "quantities.takeoff": "Quantity take-off", "ifc.export": "IFC export",
  "ifc.import": "IFC import", "drawing.dxf": "DXF drawing", "clash.detect": "Clash detection", "design.generate": "Design generation", "energy.simulate": "Energy simulation",
};
export const OVERALL_LABELS = { hasFailures: "Has failing checks", needsReview: "Needs review", readyForEngineerReview: "Ready for engineer review" } as const;

export const TAMIL_NADU_DISTRICTS = ["Chennai", "Chengalpattu", "Kancheepuram", "Tiruvallur", "Vellore", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Tirunelveli", "Erode", "Thanjavur", "Kanniyakumari", "Tiruppur", "Krishnagiri", "Dindigul", "Thoothukudi", "Cuddalore"] as const;

export const defaultInput = (): import("./construction.types").ConstructionInput => ({
  jurisdiction: "TN",
  location: { city: "Chennai", district: "Chennai", planningAuthority: "cmda" },
  plot: { widthMetres: 12, depthMetres: 15, roadWidthMetres: 12, frontFacing: "S", areaType: "other" },
  building: { kind: "independentHouse", groundFloorUse: "habitable", upperFloors: 2, floorHeightMetres: 3, plinthHeightMetres: 0.6, parapetHeightMetres: 1, footprintWidthMetres: null, footprintDepthMetres: null, dwellingUnits: 1, bedroomsPerUnit: 3, elevationStyle: "contemporary" },
  structure: { targetGridMetres: 3.8, exposure: "moderate", soilType: "medium", soilBearingCapacityKnPerSquareMetre: 150, seismicZone: "III", basicWindSpeedMetresPerSecond: 50, concreteGrade: null, steelGrade: "Fe500D" },
  facade: [],
});
