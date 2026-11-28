import { AlertTriangle, Lock, PencilLine } from 'lucide-react';
import type { ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';
import type { BadgeVariant } from '../../components/ui/Badge';
import type { SelectOption } from '../../components/ui/SearchSelect';
import type { 
    
GateApplicability,
GateStatus,       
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

export const getChecklistProgress = (gate: Pick<ILifeCycle, 'checklist'>) => {
  const total = gate.checklist.length;
  const done = gate.checklist.filter((i) => i.checked).length;
  return { done, total };
};

export interface PhaseGroup {
  phase: string;
  gates: ILifeCycle[];
}

/** Groups gates by phase, keeping the order the API returned them in. */
export const groupByPhase = (gates: ILifeCycle[]): PhaseGroup[] => {
  const map = new Map<string, ILifeCycle[]>();
  gates.forEach((g) => {
    const list = map.get(g.phase);
    if (list) list.push(g);
    else map.set(g.phase, [g]);
  });
  return Array.from(map, ([phase, items]) => ({ phase, gates: items }));
};

export const getGatePath = (projectId: string, gateId: string) =>
  `/project-layout/${projectId}/lifecycle/${encodeURIComponent(gateId)}`;