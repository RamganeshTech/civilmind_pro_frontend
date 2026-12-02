// import { AlertTriangle, Lock, PencilLine } from 'lucide-react';
// import type { ComponentType } from 'react';
// import type { LucideProps } from 'lucide-react';
// import type { BadgeVariant } from '../../components/ui/Badge';
// import type { SelectOption } from '../../components/ui/SearchSelect';
// import type { 
    
// GateApplicability,
// GateStatus,       
// ILifeCycle,           
//  } from '../../api_service/lifeCycle_api/lifeCycleApi';

// export const STATUS_META: Record<
//   GateStatus,
//   { label: string; variant: BadgeVariant; icon: ComponentType<LucideProps> }
// > = {
//   DRAFT: { label: 'Draft', variant: 'default', icon: PencilLine },
//   LOCKED: { label: 'Locked', variant: 'success', icon: Lock },
//   REVIEW_REQUIRED: { label: 'Review required', variant: 'warning', icon: AlertTriangle },
// };

// export const APPLICABILITY_META: Record<
//   GateApplicability,
//   { label: string; variant: BadgeVariant }
// > = {
//   REQUIRED: { label: 'Required', variant: 'accent' },
//   NA: { label: 'Not applicable', variant: 'default' },
//   PENDING: { label: 'Pending', variant: 'default' },
// };

// export const APPLICABILITY_OPTIONS: SelectOption[] = (
//   Object.keys(APPLICABILITY_META) as GateApplicability[]
// ).map((k) => ({ value: k, label: APPLICABILITY_META[k].label }));

// export const STATUS_FILTER_OPTIONS: SelectOption[] = [
//   { value: 'all', label: 'All statuses' },
//   ...(Object.keys(STATUS_META) as GateStatus[]).map((k) => ({
//     value: k,
//     label: STATUS_META[k].label,
//   })),
// ];

// export const getChecklistProgress = (gate: Pick<ILifeCycle, 'checklist'>) => {
//   const total = gate.checklist.length;
//   const done = gate.checklist.filter((i) => i.checked).length;
//   return { done, total };
// };

// export interface PhaseGroup {
//   phase: string;
//   gates: ILifeCycle[];
// }

// /** Groups gates by phase, keeping the order the API returned them in. */
// export const groupByPhase = (gates: ILifeCycle[]): PhaseGroup[] => {
//   const map = new Map<string, ILifeCycle[]>();
//   gates.forEach((g) => {
//     const list = map.get(g.phase);
//     if (list) list.push(g);
//     else map.set(g.phase, [g]);
//   });
//   return Array.from(map, ([phase, items]) => ({ phase, gates: items }));
// };

// export const getGatePath = (projectId: string, gateId: string) =>
//   `/project-layout/${projectId}/lifecycle/${encodeURIComponent(gateId)}`; 





//  second version


import { AlertTriangle, Lock, PencilLine } from 'lucide-react';
import type { ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';
import type { BadgeVariant } from '../../components/ui/Badge';
import type { SelectOption } from '../../components/ui/SearchSelect';
import type {
  GateApplicability,
  GateStatus,
  IGateChecklistItem,
  ILifeCycle,
} from '../../api_service/lifeCycle_api/lifeCycleApi';

export const STATUS_META: Record<
  GateStatus,
  { label: string; variant: BadgeVariant; icon: ComponentType<LucideProps> }
> = {
  DRAFT: { label: 'Draft', variant: 'default', icon: PencilLine },
  LOCKED: { label: 'Locked', variant: 'success', icon: Lock },
  REVIEW_REQUIRED: { label: 'Review required', variant: 'warning', icon: AlertTriangle },
};

export const APPLICABILITY_META: Record<
  GateApplicability,
  { label: string; variant: BadgeVariant }
> = {
  REQUIRED: { label: 'Required', variant: 'accent' },
  NA: { label: 'Not applicable', variant: 'default' },
  PENDING: { label: 'Pending', variant: 'default' },
};

export const APPLICABILITY_OPTIONS: SelectOption[] = (
  Object.keys(APPLICABILITY_META) as GateApplicability[]
).map((k) => ({ value: k, label: APPLICABILITY_META[k].label }));

export const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All statuses' },
  ...(Object.keys(STATUS_META) as GateStatus[]).map((k) => ({
    value: k,
    label: STATUS_META[k].label,
  })),
];

export const getChecklistProgress = (gate: { checklist: IGateChecklistItem[] }) => {
  const total = gate.checklist.length;
  const done = gate.checklist.filter((i) => i.checked).length;
  return { done, total };
};

// ---------------------------------------------------------------------------
// Fixed 18-gate config — mirrors LIFECYCLE_GATES_CONFIG on the backend.
// Frontend always renders all of these; whatever the backend has actually
// initialized gets merged on top by gateId. Nothing here calls the init
// endpoint — the backend initializes lazily on first real write.
// ---------------------------------------------------------------------------
export interface ILifeCycleGateConfig {
  gateId: string;
  phase: string;
  title: string;
  
  description: string;
  checklist: string[];
}

export const LIFECYCLE_GATES_CONFIG: ILifeCycleGateConfig[] = [
  { gateId: "REG-00", phase: "A · Regulatory Setup", title: "Regulatory & Code Freeze", 
    description: "Freeze the project legal source set before any compliance decision. Any later source-set change triggers re-review of affected approvals.", checklist: [
    "Planning / building authority identified",
    "TNCDBR base text and applicable amendments/Gazettes recorded",
    "Local authority circulars / approval conditions recorded",
    "NBC / IS source register prepared with edition / revision status",
    "Project-specific NOCs / special statutes identified",
  ]},
  { gateId: "CLS-01", phase: "A · Regulatory Setup", title: "Project Classification & Applicability", 
    description: "Classify use, occupancy, height, storeys and special triggers. Fire, professional, completion and accessibility requirements must be determined from this signed classification.", checklist: [
    "Occupancy / proposed use determined",
    "Height and storeys recorded",
    "High-rise / non-high-rise determination signed",
    "Residential / institutional / commercial / industrial / special occupancy triggers reviewed",
    "Road width, plot area, FSI / coverage / parking basis recorded",
    "Fire NOC, accessibility and completion/occupancy route marked Required / N.A. / Pending",
  ]},
  { gateId: "PRO-02", phase: "A · Regulatory Setup", title: "Professional Appointments & Responsibility Matrix", 
    description: "Appoint the registered professionals actually required for this project. Sign-off rights in CivilMind must bind to these appointments, not to typed names.", checklist: [
    "RA/RE appointment and registration verified",
    "RSE appointment requirement determined and verified",
    "Registered Construction Engineer requirement determined and verified",
    "Quality Auditor requirement determined and verified",
    "Geo-tech / fire / MEP / lift / plumbing specialists determined",
    "Scope, validity and project responsibility accepted in writing",
  ]},
  { gateId: "DES-03", phase: "B · Design Release", title: "Architectural & Life-Safety Design Compliance Release", 
    description: "Release a project-specific compliance matrix before execution. Site staff must build from approved drawings and the signed matrix, not generic software tolerances.", checklist: [
    "Approved room / use / dimensional matrix released",
    "Stairs, corridors, ramps and accessibility reviewed",
    "Exit strategy / travel route / egress matrix released",
    "Lighting, ventilation and sanitation reviewed",
    "Fire compartment / shaft / service coordination reviewed",
    "Controlled drawing revision issued for construction",
  ]},
  { gateId: "STR-04", phase: "B · Design Release", title: "Structural Design Basis, Form 1 & Structural Drawings", 
    description: "The structural design basis and controlled drawings must exist before structural execution. Site software must never substitute generic cover, lap or concrete values for the RSE design.", checklist: [
    "Form 1 Structural Design Basis Report completed",
    "Geo-technical basis and founding assumptions accepted",
    "Design loads / material grades / seismic / wind basis recorded by RSE",
    "Controlled structural drawing register released",
    "Critical project-specific acceptance criteria / ITP references released",
    "Required structural review / audit applicability determined",
  ]},
  { gateId: "FIR-05", phase: "B · Design Release", title: "Fire, MEP & Service Coordination", 
    description: "Coordinate fire, electrical, plumbing, HVAC, lift and service penetrations with architecture and structure before construction concealment.", checklist: [
    "Fire NOC applicability resolved",
    "Fire / life-safety drawings released where applicable",
    "Electrical and plumbing drawings coordinated",
    "HVAC / lift / ELV requirements coordinated where applicable",
    "Structural openings, sleeves and penetrations approved",
    "Service testing / commissioning plan defined",
  ]},
  { gateId: "PER-06", phase: "C · Permission", title: "Planning Permission / Building Permit", 
    description: "No construction release until the applicable written permission, permit and approved drawings are captured and current.", checklist: [
    "Planning / building permit received",
    "Permit number and validity recorded",
    "Approved plan / drawing set attached",
    "Permit conditions and required NOCs logged",
    "Approved plan available in controlled project repository",
    "Permit expiry / renewal alerts configured",
  ]},
  { gateId: "COM-07", phase: "C · Permission", title: "Commencement Control — Form 2", 
    description: "Complete commencement formalities before excavation and establish the approved drawing / professional controls at site.", checklist: [
    "Form 2 / applicable commencement notice completed",
    "Authority acknowledgement / submission evidence recorded where applicable",
    "Approved drawings available at site",
    "Responsible professionals confirmed current",
    "Site display / statutory information requirements completed",
    "Construction start released by CivilMind",
  ]},
  { gateId: "PRE-08", phase: "D · Construction", title: "Pre-Construction Execution Release", 
    description: "Release IFC drawings, ITPs, safety plans, temporary works and document control before site execution starts.", checklist: [
    "IFC architectural drawings released",
    "IFC structural drawings released",
    "Coordinated MEP drawings released",
    "Inspection & Test Plan / quality plan approved",
    "Safety / temporary works controls approved",
    "RFI, NCR, change and drawing revision workflow briefed",
  ]},
  { gateId: "FDN-09", phase: "D · Construction", title: "Foundation Inspection Lots", 
    description: "Every foundation lot must be separately inspected and released. A single project checkbox cannot represent multiple footing / pile / raft inspections.", checklist: [
    "Every foundation location represented by an inspection lot",
    "Each lot references drawing revision and ITP version",
    "Pre-concealment / pre-pour evidence exists",
    "Required tests / material certificates are linked",
    "Open critical NCR / STOP-WORK has been resolved",
    "RSE/RCE release records captured as required",
  ]},
  { gateId: "PLT-10", phase: "D · Construction", title: "Plinth Statutory Hold — Form 3 + Form 9", 
    description: "At the applicable plinth stage, capture the progress certificate, structural inspection report and authority continuance status before downstream work is released.", checklist: [
    "Plinth stage reached and survey / setbacks verified",
    "Form 3 Progress Certificate completed",
    "Form 9 Structural Inspection Report completed by RSE",
    "No unauthorized deviation requiring revised approval remains",
    "Authority continuance / deemed-continuance status recorded as applicable",
    "Plinth hold formally released",
  ]},
  { gateId: "SUP-11", phase: "D · Construction", title: "Superstructure Inspection Lots", 
    description: "Create repeatable lots for columns, beams, slabs and other structural stages. Acceptance criteria come from controlled drawings / ITP, not generic software numbers.", checklist: [
    "Each floor / pour / structural location has an inspection lot",
    "Lot drawing revision and location are recorded",
    "Reinforcement / formwork / embeds / MEP openings reviewed before concealment",
    "Concrete / material tests linked to the exact lot",
    "Curing / post-pour defects / NCR disposition recorded",
    "No lot is released while a blocking control is open",
  ]},
  { gateId: "LST-12", phase: "D · Construction", title: "Last Storey Statutory Hold — Form 4 + Form 9", 
    description: "Complete the last-storey progress and structural inspection requirements before treating structural construction as complete.", checklist: [
    "Last-storey structural stage inspection completed",
    "Form 4 Progress Certificate completed",
    "Form 9 Structural Inspection Report completed",
    "Roof / tank / equipment structural loads checked against design",
    "No unresolved structural deviation or critical NCR remains",
    "Last-storey hold formally released",
  ]},
  { gateId: "ARC-13", phase: "E · Completion", title: "Envelope, Interiors, MEP & Egress Completion", 
    description: "Complete non-structural, concealed service, waterproofing and life-safety work without compromising the approved structure, compartments, shafts or exits.", checklist: [
    "Waterproofing / envelope lots tested before concealment",
    "MEP concealed service evidence and test records complete",
    "Fire routes / stairs / exits unobstructed and match approved design",
    "No structural member altered by interiors / services",
    "Material approvals / warranties / traceability recorded",
    "Open defects / NCRs affecting completion are closed",
  ]},
  { gateId: "TST-14", phase: "E · Completion", title: "Final Testing & Commissioning", 
    description: "Functionally test building systems and close failures before statutory completion or handover.", checklist: [
    "Electrical testing and earthing records complete",
    "Water supply / drainage / pumps tested",
    "Fire systems tested where applicable",
    "HVAC / lift / emergency systems tested where applicable",
    "Failed tests have NCR disposition and retest evidence",
    "Commissioning records accepted by responsible professionals",
  ]},
  { gateId: "ASB-15", phase: "E · Completion", title: "As-Built & Completion Dossier — Forms 5–10 as Applicable", 
    description: "Compile final drawings, professional completion reports and technical audit requirements before authority submission.", checklist: [
    "Architectural / structural / MEP / fire as-built drawings complete",
    "Form 5 Completion Report completed as applicable",
    "Forms 6, 7 and 8 completed by applicable registered professionals",
    "Form 10 Technical Audit Report completed where applicable",
    "Test / commissioning / warranty / NOC dossier indexed",
    "Authority completion submission package complete",
  ]},
  { gateId: "OCC-16", phase: "F · Occupancy", title: "Completion / Occupancy Approval", 
    description: "No possession or use release until the applicable completion / occupancy approval route has been satisfied and recorded.", checklist: [
    "Applicable completion / occupancy route confirmed from project classification",
    "Authority approval / certificate obtained where applicable",
    "Approved use matches proposed use",
    "Life-safety / service conditions attached to approval are closed",
    "No material post-completion deviation exists",
    "CivilMind possession release condition satisfied",
  ]},
  { gateId: "HOV-17", phase: "F · Occupancy", title: "Handover & O&M", 
    description: "Issue only the tested, approved and documented building package, then transition to preventive maintenance.", checklist: [
    "Final approval / sanctioned plans included",
    "As-built drawings and test records included",
    "Warranties / O&M manuals / maintenance schedules issued",
    "Emergency procedures and vendor contacts issued",
    "Client / facility team training completed where applicable",
    "Signed handover receipt and post-occupancy review plan recorded",
  ]},
];

// ---------------------------------------------------------------------------
// Config + backend merge
// ---------------------------------------------------------------------------

/** A gate as rendered in the UI: config fields always present, record fields
 * fall back to DRAFT/PENDING defaults when the backend hasn't initialized
 * this project's gates yet (it will, lazily, on the first save/lock/evidence call). */
export interface GateStage {
  gateId: string;
  phase: string;
  title: string;
    description: string;

  status: GateStatus;
  applicability: GateApplicability;
  naReason: string | null;
  notes: string | null;
  checklist: IGateChecklistItem[];
  evidenceIds: ILifeCycle['evidenceIds'];
  signOff: ILifeCycle['signOff'];
  reviewReason: string | null;
  record: ILifeCycle | null;
}

const toDraftChecklist = (labels: string[]): IGateChecklistItem[] =>
  labels.map((label) => ({ label, checked: false }));

/** Merges one backend record — or null, meaning this project hasn't reached/saved this
 * gate yet — onto its fixed config entry. Shared by the bulk rail list and the single-gate
 * detail fetch so "not yet initialized" renders identically everywhere, and a backend
 * `{ gate: null }` is just data, never an error to special-case in components. */
export const toGateStage = (record: ILifeCycle | null, gateId: string): GateStage => {
  const cfg = LIFECYCLE_GATES_CONFIG.find((g) => g.gateId === gateId);
  if (!cfg) throw new Error(`Unknown gateId: ${gateId}`);
  return {
    gateId: cfg.gateId,
    phase: cfg.phase,
    title: cfg.title,
        description: cfg.description,

    status: record?.status ?? 'DRAFT',
    applicability: record?.applicability ?? 'PENDING',
    naReason: record?.naReason ?? null,
    notes: record?.notes ?? null,
    checklist: record?.checklist ?? toDraftChecklist(cfg.checklist),
    evidenceIds: record?.evidenceIds ?? [],
    signOff: record?.signOff ?? null,
    reviewReason: record?.reviewReason ?? null,
    record,
  };
};

export const buildGateStages = (records: ILifeCycle[]): GateStage[] => {
  const byGateId = new Map(records.map((r) => [r.gateId, r]));
  return LIFECYCLE_GATES_CONFIG.map((cfg) => toGateStage(byGateId.get(cfg.gateId) ?? null, cfg.gateId));
};

/** First gate (in fixed sequence) that isn't LOCKED — the one that actually needs attention. */
export const getNextGateId = (stages: GateStage[]): string =>
  stages.find((s) => s.status !== 'LOCKED')?.gateId ?? stages[stages.length - 1]?.gateId ?? '';

export interface PhaseGroup<T> {
  phase: string;
  gates: T[];
}

export const groupByPhase = <T extends { phase: string }>(items: T[]): PhaseGroup<T>[] => {
  const map = new Map<string, T[]>();
  items.forEach((g) => {
    const list = map.get(g.phase);
    if (list) list.push(g);
    else map.set(g.phase, [g]);
  });
  return Array.from(map, ([phase, items]) => ({ phase, gates: items }));
};
