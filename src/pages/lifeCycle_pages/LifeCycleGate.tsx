import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Loader2, Lock, Paperclip, RotateCcw, Save, Workflow } from 'lucide-react';
import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Label } from '../../components/ui/Label';
import { Notice } from '../../components/ui/Notice';
import { PageHeader } from '../../components/ui/PageHeader';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { Skeleton } from '../../components/ui/Skeleton';
// import { Textarea } from '../../components/ui/Textarea';
import { toast } from '../../components/ui/toast/Toast';
import { cn } from '../../lib/cn';
import { useAuthData } from '../../hooks/useAuthData';
import type { UserRole } from '../../features/slices/authSlice';
// import {
//   useGetLifeCycleGateById,
//   useUpdateLifeCycleGateDraft,
//   type GateApplicability,
//   type IGateChecklistItem,
//   type ILifeCycle,
// } from '../../api_service/lifeCycleApi';
import { LockGateModal } from './LockGateModal';
import {
  APPLICABILITY_OPTIONS,
  STATUS_META,
  getChecklistProgress,
} from './lifeCycleUtils';
import { useGetLifeCycleGateById, useUpdateLifeCycleGateDraft, type GateApplicability, type IGateChecklistItem, type ILifeCycle } from '../../api_service/lifeCycle_api/lifeCycleApi';
import { formatDateTime } from '../evidence_pages/evidenceUtils';

const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

interface GateForm {
  applicability: GateApplicability;
  naReason: string;
  notes: string;
  checklist: IGateChecklistItem[];
}

const toForm = (g?: ILifeCycle | null): GateForm => ({
  applicability: g?.applicability ?? 'PENDING',
  naReason: g?.naReason ?? '',
  notes: g?.notes ?? '',
  checklist: (g?.checklist ?? []).map((i) => ({ _id: i._id, label: i.label, checked: i.checked })),
});

type EvidenceRef = ILifeCycle['evidenceIds'][number];

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-0.5">
    <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
    <dd className="min-w-0 break-words text-sm text-body">{children}</dd>
  </div>
);

const GateSkeleton = () => (
  <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading gate">
    <div className="grid gap-3 lg:grid-cols-3">
      <div className="flex flex-col gap-3 lg:col-span-2">
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-72 w-full rounded-xl" />
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  </div>
);

const LifeCycleGate = () => {
  const { projectId, gateId } = useParams() as { projectId: string; gateId: string };
  const navigate = useNavigate();
  const { currentRole } = useAuthData();
  const canEdit = !!currentRole && WRITE_ROLES.includes(currentRole);

  const { data: gate, isLoading, isError, error } = useGetLifeCycleGateById(projectId, gateId);
  const updateMutation = useUpdateLifeCycleGateDraft(projectId, gateId);

  const initialForm = useMemo(() => toForm(gate), [gate]);
  const [form, setForm] = useState<GateForm>(initialForm);
  const [reasonError, setReasonError] = useState<string>();
  const [isLockOpen, setIsLockOpen] = useState(false);

  useEffect(() => {
    setForm(initialForm);
    setReasonError(undefined);
  }, [initialForm]);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialForm),
    [form, initialForm]
  );

  const listPath = `/project-layout/${projectId}/lifecycle`;
  const backButton = (
    <Button
      type="button"
      variant="outline"
      leftIcon={<ArrowLeft className="size-4" />}
      onClick={() => navigate(listPath)}
      className="w-full sm:w-auto"
    >
      All gates
    </Button>
  );

  if (isLoading) return <GateSkeleton />;

  if (isError || !gate) {
    return (
      <section className="flex flex-col gap-3">
        <Notice tone="danger" title="Unable to load this gate">
          <span>{error?.message ?? 'Gate not found'}</span>
        </Notice>
        <div>{backButton}</div>
      </section>
    );
  }

  const isLocked = gate.status === 'LOCKED';
  const editable = canEdit && !isLocked;
  const isSaving = updateMutation.isPending;
  const status = STATUS_META[gate.status];
  const { done, total } = getChecklistProgress({ checklist: form.checklist });
  const evidenceRefs: EvidenceRef[] = gate.evidenceIds;
  const signOff = gate.signOff;

  const toggleItem = (index: number) =>
    setForm((prev) => ({
      ...prev,
      checklist: prev.checklist.map((it, i) => (i === index ? { ...it, checked: !it.checked } : it)),
    }));

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editable || !isDirty || isSaving) return;

    if (form.applicability === 'NA' && !form.naReason.trim()) {
      setReasonError('A reason is required when the gate is not applicable');
      return;
    }

    updateMutation.mutate(
      {
        checklist: form.checklist,
        notes: form.notes,
        applicability: form.applicability,
        naReason: form.applicability === 'NA' ? form.naReason.trim() : '',
      },
      {
        onSuccess: () => toast.success('Draft saved'),
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <>
      <section aria-labelledby="gate-heading" className="flex flex-col gap-3">
        <PageHeader
          id="gate-heading"
          icon={Workflow}
          title={gate.title}
          description={`${gate.gateId} · ${gate.phase}`}
          action={backButton}
        />

        {gate.status === 'REVIEW_REQUIRED' && (
          <Notice tone="danger" title="Review required">
            <span>{gate.reviewReason || 'This gate needs to be reviewed before it can be locked again.'}</span>
          </Notice>
        )}
        {isLocked && (
          <Notice tone="info" title="This gate is locked">
            <span>It is read-only. Sign-off details are shown on the right.</span>
          </Notice>
        )}
        {!canEdit && !isLocked && (
          <Notice tone="info" title="View only">
            <span>Your role doesn&apos;t have permission to edit lifecycle gates.</span>
          </Notice>
        )}

        <div className="grid gap-3 lg:grid-cols-3 lg:items-start">
          <form onSubmit={handleSave} noValidate className="flex flex-col gap-3 lg:col-span-2">
            {/* Applicability */}
            <Card>
              <CardHeader title="Applicability" subtitle="Whether this gate applies to the project." />
              <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
                <SearchSelect
                  label="Applicability"
                  options={APPLICABILITY_OPTIONS}
                  value={form.applicability}
                  onChange={(opt) => {
                    setForm((p) => ({ ...p, applicability: opt.value as GateApplicability }));
                    setReasonError(undefined);
                  }}
                  isClearable={false}
                  disabled={!editable || isSaving}
                />
                {form.applicability === 'NA' && (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="na-reason" className="text-sm font-medium">
                      Reason for not applicable
                    </Label>
                    <textarea
                      id="na-reason"
                      rows={3}
                      value={form.naReason}
                      onChange={(e) => {
                        setForm((p) => ({ ...p, naReason: e.target.value }));
                        setReasonError(undefined);
                      }}
                      disabled={!editable || isSaving}
                      aria-invalid={!!reasonError}
                      aria-describedby={reasonError ? 'na-reason-error' : undefined}
                    />
                    {reasonError && (
                      <p id="na-reason-error" role="alert" className="text-xs text-danger">
                        {reasonError}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Checklist */}
            <Card>
              <CardHeader
                title="Checklist"
                subtitle="Confirm each item before sign-off."
                action={
                  <Badge size="sm" variant={total > 0 && done === total ? 'success' : 'default'} role="presentation">
                    {done}/{total} done
                  </Badge>
                }
              />
              <CardContent className="p-4 sm:p-5">
                {form.checklist.length === 0 ? (
                  <p className="text-sm text-muted">This gate has no checklist items.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {form.checklist.map((item, index) => (
                      <li key={item._id ?? index}>
                        <label
                          className={cn(
                            'flex items-start gap-3 rounded-lg border border-border px-3 py-2.5 text-sm transition-colors',
                            item.checked && 'bg-surface-hover',
                            editable && !isSaving ? 'cursor-pointer hover:bg-surface-hover' : 'cursor-default'
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() => toggleItem(index)}
                            disabled={!editable || isSaving}
                            className="mt-0.5 size-4 shrink-0 accent-primary"
                          />
                          <span className={cn('min-w-0 text-body', item.checked && 'text-muted line-through')}>
                            {item.label}
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {/* Notes */}
            <Card>
              <CardHeader title="Notes" subtitle="Observations recorded against this gate." />
              <CardContent className="p-4 sm:p-5">
                <Label htmlFor="gate-notes" className="sr-only">
                  Notes
                </Label>
                <textarea
                  id="gate-notes"
                  rows={4}
                  placeholder="Add notes…"
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  disabled={!editable || isSaving}
                />
              </CardContent>
            </Card>

            {editable && (
              <footer className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={<RotateCcw className="size-4" />}
                  onClick={() => {
                    setForm(initialForm);
                    setReasonError(undefined);
                  }}
                  disabled={!isDirty || isSaving}
                  className="w-full sm:w-auto"
                >
                  Reset
                </Button>
                <Button
                  type="submit"
                  leftIcon={isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  disabled={!isDirty || isSaving}
                  className="w-full sm:w-auto"
                >
                  Save draft
                </Button>
              </footer>
            )}
          </form>

          <aside className="flex flex-col gap-3">
            {/* Status & sign-off */}
            <Card>
              <CardHeader
                title="Status & sign-off"
                action={
                  <Badge size="sm" variant={status.variant} icon={<status.icon className="size-3" />} role="presentation">
                    {status.label}
                  </Badge>
                }
              />
              <CardContent className="flex flex-col gap-4 p-4 sm:p-5">
                {signOff ? (
                  <dl className="flex flex-col gap-3">
                    <Detail label="Signed by">{signOff.actorName}</Detail>
                    <Detail label="Role">{signOff.actorRole}</Detail>
                    <Detail label="Registration no.">{signOff.actorReg}</Detail>
                    <Detail label="Signed at">{formatDateTime(signOff.signedAt)}</Detail>
                  </dl>
                ) : (
                  <p className="text-sm text-muted">Not signed off yet.</p>
                )}

                {canEdit && !isLocked && (
                  <div className="flex flex-col gap-2">
                    <Button
                      type="button"
                      leftIcon={<Lock className="size-4" />}
                      onClick={() => setIsLockOpen(true)}
                      disabled={isDirty || isSaving}
                      className="w-full"
                    >
                      Lock gate
                    </Button>
                    {isDirty ? (
                      <p className="text-xs text-muted">Save your draft before locking.</p>
                    ) : total > 0 && done < total && form.applicability !== 'NA' ? (
                      <p className="text-xs text-muted">{total - done} checklist item(s) are still open.</p>
                    ) : null}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Evidence */}
            <Card>
              <CardHeader
                title="Evidence"
                action={
                  <Badge size="sm" role="presentation">
                    {evidenceRefs.length}
                  </Badge>
                }
              />
              <CardContent className="flex flex-col gap-3 p-4 sm:p-5">
                {evidenceRefs.length === 0 ? (
                  <p className="text-sm text-muted">No evidence attached to this gate yet.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {evidenceRefs.map((ref, i) => {
                      const isObject = typeof ref === 'object' && ref !== null;
                      const name = isObject ? ref.originalName || 'Evidence file' : `Evidence file ${i + 1}`;
                      const url = isObject ? ref.url : undefined;
                      return (
                        <li
                          key={isObject ? ref._id : ref}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                        >
                          <span className="min-w-0 truncate text-body" title={name}>
                            {name}
                          </span>
                          {url && (
                            <a
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Open ${name}`}
                              className="shrink-0 text-primary hover:text-primary-hover"
                            >
                              <ExternalLink className="size-4" />
                            </a>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
                <Button
                  type="button"
                  variant="outline"
                  leftIcon={<Paperclip className="size-4" />}
                  onClick={() => navigate(`/project-layout/${projectId}/evidence`)}
                  className="w-full"
                >
                  Go to evidence
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </section>

      <LockGateModal
        open={isLockOpen}
        projectId={projectId}
        gateId={gateId}
        gateTitle={gate.title}
        onClose={() => setIsLockOpen(false)}
      />
    </>
  );
};

export default LifeCycleGate;