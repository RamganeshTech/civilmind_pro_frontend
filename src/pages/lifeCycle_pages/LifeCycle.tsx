import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, ListChecks, Paperclip, Play, RefreshCw, SearchX, Workflow, X } from 'lucide-react';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { Notice } from '../../components/ui/Notice';
import { PageHeader } from '../../components/ui/PageHeader';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { Skeleton } from '../../components/ui/Skeleton';
import { toast } from '../../components/ui/toast/Toast';
import { cn } from '../../lib/cn';
import { useAuthData } from '../../hooks/useAuthData';
import type { UserRole } from '../../features/slices/authSlice';
import {
  useGetLifeCycleGates,
  useInitializeLifeCycleGates,
  type GateStatus,
  type ILifeCycle,
} from '../../api_service/lifeCycle_api/lifeCycleApi';
import {
  APPLICABILITY_META,
  STATUS_FILTER_OPTIONS,
  STATUS_META,
  getChecklistProgress,
  getGatePath,
  groupByPhase,
} from './lifeCycleUtils';

// Mirrors WRITE_ROLES in the lifecycle hooks file (export it there and import to avoid drift).
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

type StatusFilter = GateStatus | 'all';

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------

const StatItem = ({ label, value, dot }: { label: string; value: number; dot: string }) => (
  <div className="flex items-center gap-2.5 rounded-lg bg-surface-hover px-3 py-2">
    <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', dot)} />
    <dt className="text-xs text-muted">{label}</dt>
    <dd className="ml-auto text-sm font-semibold text-heading">{value}</dd>
  </div>
);

const GateRow = ({ gate, projectId }: { gate: ILifeCycle; projectId: string }) => {
  const status = STATUS_META[gate.status];
  const applicability = APPLICABILITY_META[gate.applicability];
  const { done, total } = getChecklistProgress(gate);

  return (
    <li>
      <Link
        to={getGatePath(projectId, gate.gateId)}
        className="flex flex-col gap-2.5 px-4 py-3 transition-colors hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none sm:flex-row sm:items-center sm:gap-4"
      >
        <span className="w-fit shrink-0 rounded-md border border-border bg-table-header px-2 py-1 font-mono text-xs font-semibold text-heading sm:w-20 sm:text-center">
          {gate.gateId}
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-heading">{gate.title}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <ListChecks className="size-3.5" aria-hidden="true" />
              {done}/{total} checks
            </span>
            <span className="inline-flex items-center gap-1">
              <Paperclip className="size-3.5" aria-hidden="true" />
              {gate.evidenceIds.length} evidence
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
          <Badge size="sm" variant={applicability.variant} role="presentation">
            {applicability.label}
          </Badge>
          <Badge
            size="sm"
            variant={status.variant}
            icon={<status.icon className="size-3" />}
            role="presentation"
          >
            {status.label}
          </Badge>
        </div>

        <ChevronRight className="hidden size-4 shrink-0 text-muted sm:block" aria-hidden="true" />
      </Link>
    </li>
  );
};

const LifeCycleSkeleton = () => (
  <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading lifecycle gates">
    <Skeleton className="h-36 w-full rounded-xl" />
    <Skeleton className="h-16 w-full rounded-xl" />
    <Skeleton className="h-64 w-full rounded-xl" />
  </div>
);

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

const LifeCycle = () => {
  const { projectId } = useParams() as { projectId: string };
  const { currentRole } = useAuthData();
  const canEdit = !!currentRole && WRITE_ROLES.includes(currentRole);

  const { data, isLoading, isError, error, refetch, isFetching } = useGetLifeCycleGates(projectId);
  const initMutation = useInitializeLifeCycleGates(projectId);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [isInitConfirmOpen, setIsInitConfirmOpen] = useState(false);

  const gates = useMemo(() => data ?? [], [data]);

  const counts = useMemo(() => {
    const by = (s: GateStatus) => gates.filter((g) => g.status === s).length;
    const locked = by('LOCKED');
    return {
      total: gates.length,
      locked,
      draft: by('DRAFT'),
      review: by('REVIEW_REQUIRED'),
      percent: gates.length ? Math.round((locked / gates.length) * 100) : 0,
    };
  }, [gates]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gates.filter(
      (g) =>
        (statusFilter === 'all' || g.status === statusFilter) &&
        (!q || g.gateId.toLowerCase().includes(q) || g.title.toLowerCase().includes(q))
    );
  }, [gates, search, statusFilter]);

  const phases = useMemo(() => groupByPhase(filtered), [filtered]);
  const hasFilters = !!search || statusFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('all');
  };

  const handleInitialize = () => {
    initMutation.mutate(undefined, {
      onSuccess: () => {
        toast.success('Lifecycle gates initialized');
        setIsInitConfirmOpen(false);
      },
      onError: (err) => {
        toast.error(err.message);
        setIsInitConfirmOpen(false);
      },
    });
  };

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
          leftIcon={<RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />}
          onClick={() => refetch()}
          disabled={isFetching}
          className="w-full sm:w-auto"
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

  // Gates not created yet for this project
  if (gates.length === 0) {
    return (
      <section aria-labelledby="lifecycle-heading" className="flex flex-col gap-3">
        {header}
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-table-header text-muted">
              <Workflow className="size-6" />
            </div>
            <div className="max-w-md">
              <p className="text-base font-semibold text-heading">Lifecycle gates not set up</p>
              <p className="mt-1 text-sm text-muted">
                {canEdit
                  ? 'Initialize the standard gates for this project. Evidence can be attached to a gate once it exists.'
                  : 'Lifecycle gates have not been initialized for this project yet.'}
              </p>
            </div>
            {canEdit && (
              <Button
                type="button"
                leftIcon={<Play className="size-4" />}
                onClick={() => setIsInitConfirmOpen(true)}
              >
                Initialize gates
              </Button>
            )}
          </CardContent>
        </Card>

        <ConfirmDialog
          open={isInitConfirmOpen}
          title="Initialize lifecycle gates?"
          description="This creates the standard set of gates and checklists for this project."
          confirmText="Initialize"
          loading={initMutation.isPending}
          onConfirm={handleInitialize}
          onCancel={() => setIsInitConfirmOpen(false)}
        />
      </section>
    );
  }

  return (
    <section aria-labelledby="lifecycle-heading" className="flex flex-col gap-3">
      {header}

      {/* Overview */}
      <Card>
        <CardContent className="flex flex-col gap-4 p-4 sm:p-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-heading">Overall progress</p>
              <p className="text-xs text-muted">
                {counts.locked} of {counts.total} gates locked
              </p>
            </div>
            <span className="text-2xl font-semibold text-heading">{counts.percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Gates locked"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={counts.percent}
            className="h-2 w-full overflow-hidden rounded-full bg-surface-hover"
          >
            <div
              className="h-full rounded-full bg-success transition-[width]"
              style={{ width: `${counts.percent}%` }}
            />
          </div>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatItem label="Total" value={counts.total} dot="bg-primary" />
            <StatItem label="Locked" value={counts.locked} dot="bg-success" />
            <StatItem label="Draft" value={counts.draft} dot="bg-muted" />
            <StatItem label="Review" value={counts.review} dot="bg-warning" />
          </dl>
        </CardContent>
      </Card>

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-3 sm:grid-cols-[1fr_14rem_auto] sm:items-end sm:p-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="gate-search" className="text-sm font-medium">
              Search
            </Label>
            <Input
              id="gate-search"
              placeholder="Gate ID or title"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              autoComplete="off"
            />
          </div>
          <SearchSelect
            label="Status"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(opt) => setStatusFilter(opt.value as StatusFilter)}
            isClearable={false}
          />
          <Button
            type="button"
            variant="outline"
            leftIcon={<X className="size-4" />}
            onClick={clearFilters}
            disabled={!hasFilters}
            className="h-11 w-full sm:w-auto"
          >
            Clear
          </Button>
        </CardContent>
      </Card>

      {/* Gates grouped by phase */}
      {phases.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-table-header text-muted">
              <SearchX className="size-6" />
            </div>
            <p className="text-base font-semibold text-heading">No gates match your filters</p>
            <Button type="button" variant="outline" leftIcon={<X className="size-4" />} onClick={clearFilters}>
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        phases.map(({ phase, gates: phaseGates }, index) => {
          const lockedInPhase = phaseGates.filter((g) => g.status === 'LOCKED').length;
          const headingId = `phase-${index}`;
          return (
            <section key={phase} aria-labelledby={headingId} className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3 px-1">
                <h3
                  id={headingId}
                  className="text-xs font-semibold uppercase tracking-wide text-muted"
                >
                  {phase}
                </h3>
                <span className="text-xs text-muted">
                  {lockedInPhase}/{phaseGates.length} locked
                </span>
              </div>
              <Card>
                <ul className="divide-y divide-border">
                  {phaseGates.map((gate) => (
                    <GateRow key={gate._id} gate={gate} projectId={projectId} />
                  ))}
                </ul>
              </Card>
            </section>
          );
        })
      )}
    </section>
  );
};

export default LifeCycle;