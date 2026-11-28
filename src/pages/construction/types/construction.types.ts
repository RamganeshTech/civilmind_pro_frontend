/** Mirror of backend/construction/construction.types.ts (copy it whole when the backend changes). Dates arrive as ISO text; ids as text. */
import type {
  AdapterPermission, AdapterRuntime, AdapterStage, AreaType, BuildingKind, CapabilityId, CompassDirection, ConcreteGrade, ElevationStyle, ExposureCondition,
  GroundFloorUse, Jurisdiction, PlanningAuthority, SeismicZone, SoilType, SteelGrade,
} from "./constructionEnums";
import type { FacadeComponentId, FacadePlacementInput, FacadeSideName } from "./facadeCatalogue";

/* ------------------------------------------------------------------ the design a person enters */

export interface SiteLocationInput { city: string; district: string; planningAuthority: PlanningAuthority }
/** Plot is a rectangle: x runs along the road frontage, y runs from the road side (0) to the rear boundary. */
export interface PlotInput { widthMetres: number; depthMetres: number; roadWidthMetres: number; frontFacing: CompassDirection; areaType: AreaType }
export interface BuildingInput {
  kind: BuildingKind;
  groundFloorUse: GroundFloorUse;
  /** Floors above the ground or stilt floor: "G + 2" has 2, "Stilt + 3" has 3. */
  upperFloors: number;
  floorHeightMetres: number;
  plinthHeightMetres: number;
  parapetHeightMetres: number;
  /** null = fill the buildable area. */
  footprintWidthMetres: number | null;
  footprintDepthMetres: number | null;
  dwellingUnits: number;
  bedroomsPerUnit: number;
  elevationStyle: ElevationStyle;
}
export interface StructureInput {
  targetGridMetres: number;
  exposure: ExposureCondition;
  soilType: SoilType;
  soilBearingCapacityKnPerSquareMetre: number;
  seismicZone: SeismicZone;
  basicWindSpeedMetresPerSecond: number;
  /** null = the lowest grade IS 456 allows for the exposure (or M25 for four storeys and more). */
  concreteGrade: ConcreteGrade | null;
  steelGrade: SteelGrade;
}
export interface ConstructionInput {
  jurisdiction: Jurisdiction;
  location: SiteLocationInput;
  plot: PlotInput;
  building: BuildingInput;
  structure: StructureInput;
  /** Facade components the client asked for. Empty = a plain elevation in the chosen style. */
  facade: FacadePlacementInput[];
}

/** CivilMind prices the screen passes in so the backend stays stateless; any missing rate falls back to the sample rate. */
export interface PriceInputs {
  rates: Record<string, number>;
  /** Labour figures for the local-versus-own-crew comparison. */
  labour: { travelAllowancePerWorkerPerDay: number; stayAllowancePerWorkerPerDay: number; stayBeyondKilometres: number; distanceKilometres: number } | null;
  sourceName: string;
}

/* ------------------------------------------------------------------ geometry */

export interface Rectangle { xMinMetres: number; yMinMetres: number; widthMetres: number; depthMetres: number }
export interface Envelope {
  plot: Rectangle;
  buildable: Rectangle;
  footprint: Rectangle;
  /** Distances the footprint keeps from each boundary. */
  setbacks: { frontMetres: number; rearMetres: number; leftMetres: number; rightMetres: number };
  /** What the rules ask for, so the screen can draw the setback lines. */
  required: { frontMetres: number; rearMetres: number; leftMetres: number; rightMetres: number };
}
export interface Level { name: string; elevationMetres: number; kind: "plinth" | "stilt" | "floor" | "terrace" | "parapet" }
export interface RoomPlan { roomId: string; name: string; kind: RoomKind; unitIndex: number; rectangle: Rectangle; areaSquareMetres: number; shortSideMetres: number; hasExternalWall: boolean }
export type RoomKind = "living" | "dining" | "kitchen" | "bedroom" | "bathroom" | "toilet" | "stair" | "lobby" | "parking" | "utility" | "lounge" | "study" | "balcony";
export interface WindowOpening { roomId: string; side: "front" | "rear" | "left" | "right"; centreMetres: number; widthMetres: number; sillMetres: number; heightMetres: number }
export interface DoorOpening { roomId: string; side: "front" | "rear" | "left" | "right" | "inside"; centreMetres: number; widthMetres: number; heightMetres: number }
export interface FloorPlan { floorIndex: number; name: string; rooms: RoomPlan[]; windows: WindowOpening[]; doors: DoorOpening[] }
export interface StairDesign {
  widthMetres: number; risersPerFloor: number; riserMillimetres: number; treadMillimetres: number; flightRunMetres: number;
  landingMetres: number; wellWidthMetres: number; wellLengthMetres: number;
}

/* ------------------------------------------------------------------ facade components */

export interface ResolvedFacadePlacement {
  placementId: string; componentId: FacadeComponentId; label: string; side: FacadeSideName; level: number; levelName: string; anchor: "storey" | "terrace" | "parapet" | "ground";
  centreMetres: number; widthMetres: number; heightMetres: number; leftMetres: number; rightMetres: number; bottomMetres: number; topMetres: number;
  projectionMetres: number; finish: string; finishLabel: string; colour: string; quantity: number; rateKey: string; isCantilever: boolean;
}
export interface FacadeCheck { checkId: string; placementId: string | null; severity: "fail" | "warn" | "info"; message: string }
export interface FacadeReport {
  placements: ResolvedFacadePlacement[];
  checks: FacadeCheck[];
  counts: { fail: number; warn: number; info: number };
  facadeWidthMetres: Record<FacadeSideName, number>;
  notice: string;
}

/* ------------------------------------------------------------------ rules */

export type RuleStatus = "pass" | "fail" | "warn" | "info" | "notChecked";
/** draft = read from public sources, not yet confirmed by a licensed engineer; engineerVerified = confirmed against the gazette. */
export type RuleDataStatus = "draft" | "engineerVerified";
export interface RuleResult {
  ruleId: string;
  title: string;
  clause: string;
  topic: RuleTopic;
  status: RuleStatus;
  dataStatus: RuleDataStatus;
  /** What the rule asks for and what the design has, as text, so the sum can be read and checked. */
  required: string;
  provided: string;
  calculation: string;
  note: string;
}
export type RuleTopic = "classification" | "setbacks" | "density" | "height" | "rooms" | "stairs" | "structure" | "services" | "access";
export interface ComplianceReport {
  packId: string;
  packVersion: string;
  packDataStatus: RuleDataStatus;
  categoryLabel: string;
  results: RuleResult[];
  counts: { pass: number; fail: number; warn: number; info: number; notChecked: number };
  /** Never "compliant": at most "ready for engineer review". */
  overall: "hasFailures" | "needsReview" | "readyForEngineerReview";
  overallMessage: string;
}

/* ------------------------------------------------------------------ structure */

export interface StructurePreDesign {
  preliminaryNotice: string;
  concreteGrade: ConcreteGrade;
  steelGrade: SteelGrade;
  coverMillimetres: { slabAndBeam: number; column: number };
  grid: { columnsAlongWidth: number; columnsAlongDepth: number; spacingWidthMetres: number; spacingDepthMetres: number; columnCount: number; positions: { xMetres: number; yMetres: number }[] };
  slab: { shortSpanMetres: number; longSpanMetres: number; isTwoWay: boolean; basicSpanToDepth: number; modificationFactor: number; effectiveDepthMillimetres: number; overallDepthMillimetres: number; calculation: string };
  beam: { spanMetres: number; widthMillimetres: number; overallDepthMillimetres: number; calculation: string };
  column: { factoredLoadKilonewtons: number; sideMillimetres: number; widthMillimetres: number; depthMillimetres: number; steelPercentage: number; barsText: string; calculation: string };
  footing: { serviceLoadKilonewtons: number; sideMillimetres: number; depthMillimetres: number; calculation: string };
  loads: { slabDeadKnPerSquareMetre: number; finishesKnPerSquareMetre: number; liveKnPerSquareMetre: number; wallLineLoadKnPerMetre: number; floorFactoredKnPerSquareMetre: number; calculation: string };
  seismic: { zoneFactor: number; fundamentalPeriodSeconds: number; spectralAcceleration: number; horizontalCoefficient: number; seismicWeightKilonewtons: number; baseShearKilonewtons: number; storeyForces: { level: string; weightKilonewtons: number; heightMetres: number; forceKilonewtons: number }[]; calculation: string };
  wind: { designSpeedMetresPerSecond: number; pressureKnPerSquareMetre: number; calculation: string };
  steelKilogramsPerSquareFoot: number;
  remarks: string[];
}

/* ------------------------------------------------------------------ quantities and cost */

export interface QuantityLine {
  lineId: string;
  group: "Earthwork and foundation" | "Frame (RCC)" | "Masonry and plaster" | "Finishes" | "Openings" | "Services and external";
  item: string;
  quantity: number;
  unit: string;
  rateKey: string;
  rate: number;
  rateSource: "civilmind" | "sample";
  amount: number;
  labourShare: number;
  basis: string;
}
export interface MaterialRequirement { materialKey: string; name: string; quantity: number; unit: string; basis: string }
export interface CrewComparison {
  manDays: number; labourCost: number; averageWagePerDay: number;
  localCrewCost: number; ownCrewCost: number; ownCrewExtraPerManDay: number; difference: number; recommendation: "local" | "own"; calculation: string;
  durationMonths: number; crewSize: number;
}
export interface QuantitiesAndCost {
  lines: QuantityLine[];
  subtotal: number; contingencyPercentage: number; contingency: number; total: number;
  builtUpAreaSquareFeet: number; costPerSquareFoot: number;
  materials: MaterialRequirement[];
  crew: CrewComparison;
  rateNotice: string;
}

/* ------------------------------------------------------------------ the full analysis */

export interface DesignSummary {
  plotAreaSquareMetres: number; plotAreaSquareFeet: number;
  footprintAreaSquareMetres: number; floorsLabel: string; storeys: number; buildingHeightMetres: number;
  builtUpAreaSquareMetres: number; builtUpAreaSquareFeet: number; floorAreaRatio: number; plotCoveragePercentage: number;
  stiltAreaSquareMetres: number;
}
export interface DesignAnalysis {
  summary: DesignSummary;
  envelope: Envelope;
  levels: Level[];
  floors: FloorPlan[];
  stair: StairDesign;
  compliance: ComplianceReport;
  structure: StructurePreDesign;
  quantities: QuantitiesAndCost;
  facade: FacadeReport;
  designHash: string;
  /** Which tool produced each part. The built-in tools unless a plug-in has been promoted. */
  providers: { capabilityId: string; adapterId: string; name: string; version: string; isBuiltin: boolean }[];
}

/* ------------------------------------------------------------------ the saved design */

export interface SignOff {
  engineerName: string;
  registrationNumber: string;
  registrationBody: string;
  statement: string;
  designHash: string;
  signedAt: Date;
  recordedBy: string;
}
export interface ConstructionDesign {
  _id: { toString(): string };
  organizationId: { toString(): string };
  projectId: { toString(): string } | null;
  name: string;
  input: ConstructionInput;
  signOff: SignOff | null;
  createdBy: { toString(): string } | null;
  createdAt: Date;
  updatedAt: Date;
}

/* ------------------------------------------------------------------ extension bay */

export interface AdapterSource { repositoryUrl: string; commitOrTag: string; licence: string; licenceVerified: boolean; note: string }
export interface AdapterManifest {
  adapterId: string;
  name: string;
  capabilityId: CapabilityId;
  version: string;
  runtime: AdapterRuntime;
  /** For httpService: the base URL; for webWorker or wasm: the file; for builtin: the key in the built-in table. */
  entry: string;
  source: AdapterSource;
  checksumSha256: string;
  permissions: AdapterPermission[];
  description: string;
}
export interface GateResult { gateId: string; title: string; passed: boolean; detail: string }
export interface CertificationReport { ranAt: Date; stage: AdapterStage; gates: GateResult[]; goldenPassed: number; goldenTotal: number; shadow: ShadowReport | null }
export interface ShadowReport { comparedAgainst: string; cases: number; matched: number; differed: number; maximumRelativeDifference: number; withinTolerance: boolean; notes: string[] }
export interface StageChange { fromStage: AdapterStage | null; toStage: AdapterStage; changedAt: Date; changedBy: string; reason: string }
export interface EngineerAttestation { engineerName: string; registrationNumber: string; statement: string; attestedAt: Date }
export interface ExtensionAdapter {
  _id: { toString(): string };
  organizationId: { toString(): string };
  manifest: AdapterManifest;
  stage: AdapterStage;
  isBuiltin: boolean;
  latestReport: CertificationReport | null;
  attestation: EngineerAttestation | null;
  history: StageChange[];
  createdAt: Date;
  updatedAt: Date;
}

export type { Jurisdiction };

/* ------------------------------------------------------------------ what the API sends (ids and dates as text) */

export interface ApiSuccessBody<Data> { ok: true; message: string; data: Data }
export interface ApiErrorBody { ok: false; message: string; errors?: string[] }

export interface SignOffView { engineerName: string; registrationNumber: string; registrationBody: string; statement: string; designHash: string; signedAt: string; recordedBy: string }
export interface DesignSnapshot { designHash: string; packVersion: string; floorsLabel: string; builtUpAreaSquareFeet: number; totalCost: number; overall: ComplianceReport["overall"] }
export interface DesignView {
  _id: string;
  organizationId: string;
  projectId: string | null;
  name: string;
  input: ConstructionInput;
  snapshot: DesignSnapshot | null;
  signOff: SignOffView | null;
  isSignOffCurrent: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface DesignForSave { name: string; input: ConstructionInput; projectId: string | null }
export interface CivilMindRatesView {
  isConnected: boolean;
  notice: string;
  prices: PriceInputs | null;
  fromCivilMind: string[];
  keptSample: { rateKey: string; reason: string; detail: string }[];
}
export interface CivilMindProjectView { projectId: string; projectCode: string; name: string }
export interface CivilMindProjectsView { isConnected: boolean; projects: CivilMindProjectView[] }
export interface AnalysisView extends DesignAnalysis { providerNotes: string[] }
export interface ExportedFile { fileName: string; mimeType: string; content: string }
export interface ContractView { capabilityId: CapabilityId; title: string; description: string; safetyCritical: boolean; inputSummary: string; outputSummary: string; goldenCases: { caseId: string; description: string }[] }
export interface RegistryEntryView {
  adapterId: string; manifest: AdapterManifest; stage: AdapterStage; isBuiltin: boolean;
  latestReport: (Omit<CertificationReport, "ranAt"> & { ranAt: string }) | null;
  attestation: { engineerName: string; registrationNumber: string; statement: string; attestedAt: string } | null;
  history: { fromStage: AdapterStage | null; toStage: AdapterStage; changedAt: string; changedBy: string; reason: string }[];
}
export interface ExtensionBayView { contracts: ContractView[]; adapters: RegistryEntryView[] }
export interface RulePackSummary { id: string; name: string; version: string; dataStatus: RuleDataStatus; [key: string]: unknown }

/* ---- rule watch ---- */
export interface WatchLinkView { text: string; href: string; looksLikeOrder: boolean }
export interface WatchSnapshotView { sourceId: string; checkedAt: string; status: "ok" | "blockedByRobots" | "failed"; httpStatus: number | null; contentType: string; byteLength: number; links: number; note: string }
export type WatchChangeKindView = "firstSnapshot" | "linksChanged" | "textChanged" | "documentChanged" | "unchanged" | "blockedByRobots" | "failed";
export interface WatchChangeView {
  changeId: string; sourceId: string; detectedAt: string; kind: WatchChangeKindView; addedLinks: WatchLinkView[]; removedLinks: WatchLinkView[]; newOrderReferences: string[]; summary: string;
  reviewState: "needsEngineerReview" | "info" | "reviewed"; reviewedBy: string | null; reviewedAt: string | null; reviewNote: string;
}
export interface WatchSourceView { sourceId: string; title: string; url: string; kind: "linkIndex" | "document"; purpose: string; minimumHoursBetweenChecks: number; latest: WatchSnapshotView | null; changes: WatchChangeView[]; nextCheckAllowedAt: string | null }
export interface RuleWatchView { notice: string; sources: WatchSourceView[] }

/* ---- AI photo render ---- */
export interface AiRenderStatusView {
  isReady: boolean; notReadyReason: string | null; providerId: string; model: string; estimatedCostPerImageInr: number; monthlyCapInr: number; dailyLimit: number;
  spentThisMonthInr: number; rendersThisMonth: number; rendersToday: number; notice: string;
}
export interface AiRenderView {
  renderId: string; designId: string; designHash: string; view: string; prompt: string; provider: string; model: string; estimatedCostInr: number;
  status: "done" | "failed"; errorMessage: string; createdAt: string; guideImage?: string; resultImage?: string;
}
export interface AiRenderCreated { render: AiRenderView; status: AiRenderStatusView }

/* ---- Labour and time estimate ---- */
export interface ScheduleActivityView {
  activityId: string; name: string; lineIds: string[]; workerDays: number; method: "calibrated" | "standard" | "companyFigure" | "costDerived"; workers: number;
  durationDays: number; lowDays: number; highDays: number; startDay: number; finishDay: number; monsoonDays: number; isCritical: boolean; predecessors: string[]; basis: string;
}
export interface ScheduleView {
  activities: ScheduleActivityView[]; totalWorkingDays: number; lowWorkingDays: number; highWorkingDays: number; calendarWeeks: number; startDate: string | null; finishDate: string | null;
  criticalPath: string[]; totalWorkerDays: number; tradeDays: Record<string, number>;
  coverage: { productivityPercentage: number; costDerivedPercentage: number; rowsNotSet: string[] }; assumptions: string[]; notices: string[]; calculation: string;
}
export interface ScheduleOptionsView { startDate: string | null; workingDaysPerWeek: 5 | 6 | 7; defaultWorkers: number | null; weatherAllowancePercentage: number; curingGapDays: number; applyMonsoon: boolean }

/* ---- Site progress ---- */
export interface SiteProgressEntryView { entryId: string; designId: string | null; workKey: string; date: string; quantityDone: number; unit: string; skilledWorkerDays: number; helperWorkerDays: number; note: string; recordedBy: string; createdAt: string }
export interface SiteFigureView {
  workKey: string; description: string; unit: string; entries: number; totalQuantity: number; totalSkilledWorkerDays: number; outputPerSkilledDay: number; helperRatio: number;
  lowest: number | null; highest: number | null; isUsed: boolean; packOutput: number | null; packHelperRatio: number | null; differencePercentage: number | null; firstDate: string; lastDate: string;
}
export interface SiteProgressView { entries: SiteProgressEntryView[]; figures: SiteFigureView[]; work: { workKey: string; description: string; unit: string }[]; totalEntries: number }
export interface SiteProgressDraft { workKey: string; date: string; quantityDone: number; skilledWorkerDays: number; helperWorkerDays: number; designId: string | null; note: string }
