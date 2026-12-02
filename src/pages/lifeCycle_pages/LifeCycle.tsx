
//  second version

import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Paperclip, RefreshCw, SearchX, Workflow } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
// import { Input } from '../../components/ui/Input';
// import { Label } from '../../components/ui/Label';
import { Notice } from '../../components/ui/Notice';
import { PageHeader } from '../../components/ui/PageHeader';
// import { SearchSelect } from '../../components/ui/SearchSelect';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/cn';
import { useAuthData } from '../../hooks/useAuthData';
import type { UserRole } from '../../features/slices/authSlice';
import { useGetLifeCycleGates, type GateStatus } from '../../api_service/lifeCycle_api/lifeCycleApi';
import {
  APPLICABILITY_META,
  // STATUS_FILTER_OPTIONS,
  STATUS_META,
  buildGateStages,
  // getChecklistProgress,
  getNextGateId,
  groupByPhase,
  type GateStage,
} from './lifeCycleUtils';
import LifeCycleGate from './LifeCycleGate';

// Mirrors WRITE_ROLES in the lifecycle hooks file (export it there and import to avoid drift).
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto', "staff"];

type StatusFilter = GateStatus | 'all';

const GateRow = ({
  stage,
  active,
  onSelect,
}: {
  stage: GateStage;
  active: boolean;
  onSelect: () => void;
}) => {
  const status = STATUS_META[stage.status];
  const applicability = APPLICABILITY_META[stage.applicability];
  // const { done, total } = getChecklistProgress(stage);

  return (
    <li>

      <button
        type="button"
        onClick={onSelect}
        className={cn(
          'flex w-full cursor-pointer flex-col gap-1.5 rounded-md border-l-2 border-transparent px-3 py-2.5 text-left text-xs transition-colors hover:bg-surface-hover',
          active && 'border-primary bg-surface-hover'
        )}
      >

        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 rounded border border-border bg-table-header px-1.5 py-0.5 font-mono text-[10px] font-semibold text-heading">
              {stage.gateId}
            </span>
            <span className="truncate font-medium text-heading">{stage.title}</span>
          </div>
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
              stage.status === 'LOCKED' && 'bg-success/10 text-success',
              stage.status === 'REVIEW_REQUIRED' && 'bg-warning/10 text-warning',
              stage.status === 'DRAFT' && 'bg-danger/10 text-danger'
            )}
          >
            <status.icon className="size-2.5" aria-hidden="true" />
            {status.label}
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-muted">
          <span className="inline-flex items-center gap-1">
            <Paperclip className="size-3" aria-hidden="true" />
            {stage.evidenceIds.length}
          </span>
          {applicability.label !== 'Pending' && (
            <Badge size="sm" variant={applicability.variant} role="presentation" className="ml-auto">
              {applicability.label}
            </Badge>
          )}
        </div>

      </button>
    </li>
  );
};

const LifeCycleSkeleton = () => (
  <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading lifecycle gates">
    <Skeleton className="h-10 w-full rounded-xl" />
    <Skeleton className="h-96 w-full rounded-xl" />
  </div>
);

const LifeCycle = () => {
  const { projectId } = useParams() as { projectId: string };
  const { currentRole } = useAuthData();
  const canEdit = !!currentRole && WRITE_ROLES.includes(currentRole);

  // Backend initializes gates lazily on first write (draft save / evidence / lock) — the
  // frontend never calls an init mutation; it just shows all 18 config gates regardless
  // of whether this project has any records yet.
  const { data, isLoading, isError, error, refetch, isFetching } = useGetLifeCycleGates(projectId);

  const stages = useMemo(() => buildGateStages(data ?? []), [data]);

  const [search, _setSearch] = useState('');
  const [statusFilter, _setStatusFilter] = useState<StatusFilter>('all');
  const [selectedGateId, setSelectedGateId] = useState<string | null>(null);

  // Default selection: the current required gate (first not-yet-locked), not always gate 0.
  const defaultGateId = useMemo(() => getNextGateId(stages), [stages]);
  const activeGateId = selectedGateId ?? defaultGateId;
  const activeStage = stages.find((s) => s.gateId === activeGateId) ?? stages[0];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stages.filter(
      (s) =>
        (statusFilter === 'all' || s.status === statusFilter) &&
        (!q || s.gateId.toLowerCase().includes(q) || s.title.toLowerCase().includes(q))
    );
  }, [stages, search, statusFilter]);

  const phases = useMemo(() => groupByPhase(filtered), [filtered]);
  // const hasFilters = !!search || statusFilter !== 'all';

  // const clearFilters = () => {
  //   setSearch('');
  //   setStatusFilter('all');
  // };

  const header = (
    <PageHeader
      id="lifecycle-heading"
      icon={Workflow}
      title="Lifecycle"
      description="Stage gates with checklists, evidence and professional sign-off."
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={isFetching}
          loadingText="Refreshing…"

          leftIcon={<RefreshCw className={cn('size-3.5', isFetching && 'animate-spin')} />}
          onClick={() => refetch()}
          disabled={isFetching}
          className="w-full text-xs sm:w-auto"
        >
          Refresh
        </Button>
      }
    />
  );

  if (isLoading) {
    return (
      <section aria-labelledby="lifecycle-heading" className="flex flex-col gap-3">
        {header}
        <LifeCycleSkeleton />
      </section>
    );
  }

  if (isError) {
    return (
      <section aria-labelledby="lifecycle-heading" className="flex flex-col gap-3">
        {header}
        <Notice tone="danger" title="Unable to load lifecycle gates">
          <span>{error.message}</span>
        </Notice>
      </section>
    );
  }

  return (
    <section aria-labelledby="lifecycle-heading" className="flex flex-col gap-3">
      {header}

    
      {/* Rail + selected gate detail */}
      <div className="grid gap-3 lg:grid-cols-[260px_1fr] lg:items-start">
        <Card className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto">
          {phases.length === 0 ? (
            <CardContent className="flex flex-col items-center gap-2 py-8 text-center">
              <SearchX className="size-5 text-muted" aria-hidden="true" />
              <p className="text-xs text-muted">No gates match your filters</p>
            </CardContent>
          ) : (
            phases.map(({ phase, gates: phaseGates }) => (
              <div key={phase}>
                <div className="bg-table-header px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted">
                  {phase}
                </div>
                <ul className="divide-y divide-border">
                  {phaseGates.map((stage) => (
                    <GateRow
                      key={stage.gateId}
                      stage={stage}
                      active={stage.gateId === activeGateId}
                      onSelect={() => setSelectedGateId(stage.gateId)}
                    />
                  ))}
                </ul>
              </div>
            ))
          )}
        </Card>

   
        <div className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-11rem)] lg:overflow-y-auto">
          {activeStage ? (
            <LifeCycleGate projectId={projectId} gateId={activeGateId} canEdit={canEdit} />
          ) : (
            <Card>
              <CardContent className="py-8 text-center text-xs text-muted">
                Select a gate to view details.
              </CardContent>
            </Card>
          )}
        </div>

      </div>
    </section >
  );
};

export default LifeCycle;