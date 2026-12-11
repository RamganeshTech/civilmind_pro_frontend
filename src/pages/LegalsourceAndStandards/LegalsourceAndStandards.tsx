

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import {
  AlertCircle, CheckCircle2, Loader2,
  RefreshCw, ShieldCheck,
} from 'lucide-react';

import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { Skeleton } from '../../components/ui/Skeleton';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Button } from '../../components/ui/Button';
import { toast } from '../../components/ui/toast/Toast';
import { cn } from '../../lib/cn';
import { useAuthData } from '../../hooks/useAuthData';
import type { UserRole } from '../../features/slices/authSlice';
import {
  useCreateLegalSource, useGetLegalSources, useUpdateLegalSource,
  useVerifyLegalSource, type ILegalSource,
} from '../../api_service/legalSource_api/legalSourceApi'; // Adjust import to your legalSourceApi path
import { useParams } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';

// ============================================================================
// Constants
// ============================================================================

// Mirrors WRITE_ROLES in the API hooks file (export it there and import it here to avoid drift).
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto', 'staff'];

// ============================================================================
// Fixed legal source registry (matches regCode set on the backend model)
// ============================================================================

const REQUIRED_SOURCES: { regCode: string; name: string }[] = [
  { regCode: 'SRC-TNCDBR', name: 'Tamil Nadu Combined Development and Building Rules base text' },
  { regCode: 'SRC-AMEND', name: 'Applicable TNCDBR amendment / Gazette set' },
  { regCode: 'SRC-LOCAL', name: 'Local authority conditions / circulars' },
  { regCode: 'SRC-NBC', name: 'NBC project source set (licensed copy / citations only)' },
  { regCode: 'SRC-IS', name: 'Project-specific Indian Standards register' },
];

const sourceOrderIndex = (regCode: string) => {
  const i = REQUIRED_SOURCES.findIndex((r) => r.regCode === regCode);
  return i === -1 ? REQUIRED_SOURCES.length : i;
};

// ============================================================================
// Form state helpers
// ============================================================================

interface RowFormState {
  editionOrRevision: string;
  amendmentOrGazetteReference: string;
}

type RowErrors = Partial<Record<keyof RowFormState, string>>;

const toRowForm = (s: ILegalSource): RowFormState => ({
  editionOrRevision: s.editionOrRevision ?? '',
  amendmentOrGazetteReference: s.amendmentOrGazetteReference ?? '',
});

// ============================================================================
// Small presentational pieces
// ============================================================================

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

const Field = ({ id, label, hint, error, children }: FieldProps) => (
  <div className="flex flex-col gap-1">
    <Label htmlFor={id} className="text-xs">{label}</Label>
    {children}
    {error ? (
      <p id={`${id}-error`} role="alert" className="text-xs text-danger">
        {error}
      </p>
    ) : hint ? (
      <p className="text-xs text-muted">{hint}</p>
    ) : null}
  </div>
);

interface NoticeProps {
  tone: 'danger' | 'info';
  title: string;
  children?: ReactNode;
}

const Notice = ({ tone, title, children }: NoticeProps) => (
  <div
    role={tone === 'danger' ? 'alert' : 'status'}
    className={cn(
      'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm',
      tone === 'danger'
        ? 'border-danger/30 bg-danger/10 text-danger'
        : 'border-border bg-surface-hover text-body'
    )}
  >
    <AlertCircle className="mt-0.5 size-4 shrink-0" />
    <div className="flex min-w-0 flex-col gap-2">
      <p className="font-medium">{title}</p>
      {children}
    </div>
  </div>
);

const VerifiedBadge = ({ verified }: { verified: boolean }) => (
  <span
    className={cn(
      'inline-flex w-fit shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
      verified ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
    )}
  >
    {verified ? 'VERIFIED' : 'UNVERIFIED'}
  </span>
);

const SourcesSkeleton = () => (
  <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading legal sources">
    {[0, 1, 2].map((i) => (
      <Card key={i}>
        <div className="flex flex-col gap-1 border-b border-border px-4 py-2.5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
        <CardContent className="grid gap-3 py-3 sm:grid-cols-2">
          {[0, 1].map((j) => (
            <div key={j} className="flex flex-col gap-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-9 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    ))}
  </div>
);

// ============================================================================
// Confirm dialog config
// ============================================================================

type PendingAction =
  | { type: 'update'; sourceId: string; name: string }
  | { type: 'verify'; sourceId: string; name: string }
  | null;

// ============================================================================
// Main component
// ============================================================================

const LegalsourceAndStandards = () => {
  const { projectId } = useParams() as { projectId: string };
  const { currentRole } = useAuthData();
  const canEdit = !!currentRole && WRITE_ROLES.includes(currentRole);

  const { data: sources, isLoading, isError, error, refetch, isFetching } =
    useGetLegalSources(projectId);

  const createMutation = useCreateLegalSource(projectId);
  const updateMutation = useUpdateLegalSource(projectId);
  const verifyMutation = useVerifyLegalSource(projectId);

  const [rowForms, setRowForms] = useState<Record<string, RowFormState>>({});
  const [rowErrors, setRowErrors] = useState<Record<string, RowErrors>>({});
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const seededRef = useRef(false);

  // Keep local per-row edit state in sync with server data (initial load, refetch, after save).
  useEffect(() => {
    if (!sources) return;
    setRowForms((prev) => {
      const next: Record<string, RowFormState> = {};
      sources.forEach((s) => {
        next[s._id] = prev[s._id] ?? toRowForm(s);
      });
      return next;
    });
  }, [sources]);

  // Auto-create any missing fixed registry entries (name + regCode prefilled)
  // so all 5 sources are always visible to verify.
  useEffect(() => {
    if (!sources || !canEdit || seededRef.current) return;
    const existingCodes = new Set(sources.map((s) => s.regCode));
    const missing = REQUIRED_SOURCES.filter((r) => !existingCodes.has(r.regCode));
    if (missing.length === 0) return;
    seededRef.current = true;
    (async () => {
      for (const m of missing) {
        try {
          await createMutation.mutateAsync({ name: m.name, regCode: m.regCode });
        } catch (err: any) {
          toast.error(err.message || `Failed to initialize ${m.regCode}`);
          seededRef.current = false;
        }
      }
    })();
  }, [sources, canEdit, createMutation]);

  const setRowField = useCallback(
    (sourceId: string, key: keyof RowFormState, value: string) => {
      setRowForms((prev) => ({
        ...prev,
        [sourceId]: {
          ...(prev[sourceId] ?? { editionOrRevision: '', amendmentOrGazetteReference: '' }),
          [key]: value,
        },
      }));
      setRowErrors((prev) => {
        if (!prev[sourceId]?.[key]) return prev;
        return { ...prev, [sourceId]: { ...prev[sourceId], [key]: undefined } };
      });
    },
    []
  );

  const isRowDirty = (source: ILegalSource) => {
    const form = rowForms[source._id];
    if (!form) return false;
    return (
      form.editionOrRevision !== (source.editionOrRevision ?? '') ||
      form.amendmentOrGazetteReference !== (source.amendmentOrGazetteReference ?? '')
    );
  };

  // --------------------------------------------------------------------------
  // Step 1: collect intent, then ask for confirmation
  // --------------------------------------------------------------------------

  const handleRowSave = (source: ILegalSource) => {
    if (!canEdit || isSubmitting) return;
    setPendingAction({ type: 'update', sourceId: source._id, name: source.name });
  };

  const handleVerify = (source: ILegalSource) => {
    if (!canEdit || isSubmitting || source.verificationStatus === 'VERIFIED') return;
    setPendingAction({ type: 'verify', sourceId: source._id, name: source.name });
  };

  // --------------------------------------------------------------------------
  // Step 2: user confirmed — mutateAsync + try/catch (no onSuccess/onError here;
  // query invalidation already happens inside the hooks themselves)
  // --------------------------------------------------------------------------

  const performUpdate = async (sourceId: string) => {
    const form = rowForms[sourceId];
    if (!form) return;
    setIsSubmitting(true);
    try {
      await updateMutation.mutateAsync({
        sourceId,
        payload: {
          editionOrRevision: form.editionOrRevision.trim() || undefined,
          amendmentOrGazetteReference: form.amendmentOrGazetteReference.trim() || undefined,
        },
      });
      toast.success('Legal source updated');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update legal source');
    } finally {
      setIsSubmitting(false);
      setPendingAction(null);
    }
  };

  const performVerify = async (sourceId: string) => {
    setIsSubmitting(true);
    try {
      await verifyMutation.mutateAsync(sourceId);
      toast.success('Legal source verified');
    } catch (err: any) {
      toast.error(err.message || 'Failed to verify legal source');
    } finally {
      setIsSubmitting(false);
      setPendingAction(null);
    }
  };

  const handleConfirm = () => {
    if (!pendingAction) return;
    if (pendingAction.type === 'update') return performUpdate(pendingAction.sourceId);
    return performVerify(pendingAction.sourceId);
  };

  const dialog = useMemo(() => {
    if (!pendingAction) return null;
    if (pendingAction.type === 'update') {
      return {
        title: 'Save changes?',
        description: `Changing "${pendingAction.name}" will invalidate any prior approvals that relied on it, for re-review.`,
        confirmText: 'Save changes',
        variant: 'primary' as const,
      };
    }
    return {
      title: 'Verify this source entry?',
      description: `Confirm that "${pendingAction.name}" has been checked against the current controlled source by a competent person.`,
      confirmText: 'Verify',
      variant: 'primary' as const,
    };
  }, [pendingAction]);

  // --------------------------------------------------------------------------
  // Render states
  // --------------------------------------------------------------------------

  if (isLoading) return <SourcesSkeleton />;

  if (isError) {
    return (
      <Notice tone="danger" title="Unable to load legal sources">
        <span>{error.message}</span>
        <Button
          type="button"
          variant="outline"
          leftIcon={<RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />}
          onClick={() => refetch()}
          disabled={isFetching}
          className="w-fit"
        >
          Try again
        </Button>
      </Notice>
    );
  }

  const list = [...(sources ?? [])].sort(
    (a, b) => sourceOrderIndex(a.regCode) - sourceOrderIndex(b.regCode)
  );
  const fieldsDisabled = !canEdit || isSubmitting;

  return (
    <>
      <section aria-labelledby="legal-sources-heading" className="flex flex-col gap-2.5">
        <PageHeader
          id="legal-sources-heading"
          icon={ShieldCheck}
          title="Legal Sources & Standards"
          description="Controlled legal source register for this project. Changing a verified source entry invalidates prior approvals for re-review."
        />

        {!canEdit && (
          <Notice tone="info" title="View only">
            <span>Your role doesn&apos;t have permission to edit legal sources.</span>
          </Notice>
        )}

        {list?.length === 0 && (
          <Card>
            <CardContent className="py-6 text-center text-sm text-muted">
              No legal sources recorded for this project yet.
            </CardContent>
          </Card>
        )}

        {list?.map((source) => {
          const form = rowForms[source._id] ?? toRowForm(source);
          const errors = rowErrors[source._id] ?? {};
          const dirty = isRowDirty(source);
          const isVerified = source.verificationStatus === 'VERIFIED';
          const rowBusy =
            isSubmitting && !!pendingAction && pendingAction.sourceId === source._id;

          return (
            <Card key={source._id}>
              <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-heading">{source.name}</p>
                  <p className="font-mono text-xs text-muted">{source.regCode}</p>
                </div>
                <VerifiedBadge verified={isVerified} />
              </div>

              <CardContent className="flex flex-col gap-2.5 py-3">
                {/* {isVerified && (
                  <p className="text-xs text-muted">
                    Verified by {source.verifiedBy ?? 'unknown'}
                    {source.verifiedAt ? ` on ${new Date(source.verifiedAt).toLocaleString()}` : ''}
                  </p>
                )} */}

                {isVerified && (
                  <p className="text-xs text-muted">
                    Verified by {typeof source.verifiedBy === 'object' && source.verifiedBy !== null
                      ? source.verifiedBy.userName
                      : 'unknown'}
                    {source.verifiedAt ? ` on ${new Date(source.verifiedAt).toLocaleString()}` : ''}
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <Field
                    id={`edition-${source._id}`}
                    label="Edition / controlled version"
                    error={errors.editionOrRevision}
                  >
                    <Input
                      id={`edition-${source._id}`}
                      value={form.editionOrRevision}
                      onChange={(e) =>
                        setRowField(source._id, 'editionOrRevision', e.target.value)
                      }
                      disabled={fieldsDisabled}
                      autoComplete="off"
                    />
                  </Field>
                  <Field
                    id={`amendment-${source._id}`}
                    label="Amendment / Gazette / authority reference"
                    error={errors.amendmentOrGazetteReference}
                  >
                    <Input
                      id={`amendment-${source._id}`}
                      value={form.amendmentOrGazetteReference}
                      onChange={(e) =>
                        setRowField(source._id, 'amendmentOrGazetteReference', e.target.value)
                      }
                      disabled={fieldsDisabled}
                      autoComplete="off"
                    />
                  </Field>
                </div>
              </CardContent>

              {canEdit && (
                <footer className="flex flex-col-reverse gap-2 border-t border-border px-4 py-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleRowSave(source)}
                    disabled={!dirty || isSubmitting}
                    className="w-full sm:w-auto"
                  >
                    Save changes
                  </Button>
                  <Button
                    type="button"
                    leftIcon={
                      rowBusy && pendingAction?.type === 'verify' ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-4" />
                      )
                    }
                    onClick={() => handleVerify(source)}
                    disabled={isSubmitting || isVerified}
                    className="w-full sm:w-auto"
                  >
                    {isVerified ? 'Verified' : 'Verify Source Entry'}
                  </Button>
                </footer>
              )}
            </Card>
          );
        })}
      </section>

      {dialog && (
        <ConfirmDialog
          open={pendingAction !== null}
          title={dialog.title}
          description={dialog.description}
          confirmText={dialog.confirmText}
          variant={dialog.variant}
          loading={isSubmitting}
          onConfirm={handleConfirm}
          onCancel={() => setPendingAction(null)}
        />
      )}
    </>
  );
};

export default LegalsourceAndStandards;