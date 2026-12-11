
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { AlertTriangle, ChevronRight, Download, FileText, Lock, RotateCcw, Save, Scale, ShieldAlert, Trash2, Upload, Video } from 'lucide-react';

// import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Label } from '../../components/ui/Label';
import { Notice } from '../../components/ui/Notice';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { Skeleton } from '../../components/ui/Skeleton';
import { toast } from '../../components/ui/toast/Toast';
import { cn } from '../../lib/cn';

import { LockGateModal } from './LockGateModal';
import { APPLICABILITY_OPTIONS, STATUS_META, getChecklistProgress, toGateStage, type GateStage } from './lifeCycleUtils';
import {
  useGetLifeCycleGateById,
  useUpdateLifeCycleGateDraft,
  useUploadGateEvidence,
  type GateApplicability,
  type IControlIds,
  type IGateChecklistItem,
  type IGateEvidence,
  // type ILifeCycle,
} from '../../api_service/lifeCycle_api/lifeCycleApi';
import { formatDateTime } from '../evidence_pages/evidenceUtils';
import InfoTooltip from '../../components/ui/InfoTooltip';
import { ImageGallery, type IFileUpload } from '../../components/shared/ImageGallery';
import { useDeleteEvidence } from '../../api_service/evidence_api/evidenceApi';
// import { useRaiseGateControl } from '../../api_service/gateControl_api/gateControlApi';
import RaiseControlButtons from '../gateControlls_pages/RaiseControlButtons';
import { useNavigate } from 'react-router-dom';
import { FORM_LABELS } from '../statutoryForm_pages/StatutoryForms';
import { useGetStatutoryFormsByGate } from '../../api_service/statutoryForm_api/statutoryFormApi';
import { useGetIsAllLegalSourcesVerified } from '../../api_service/legalSource_api/legalSourceApi';

interface IImageProofItem extends IFileUpload {
  evidenceId: string;
}



interface GateForm {
  applicability: GateApplicability;
  naReason: string;
  notes: string;
  checklist: IGateChecklistItem[];
}

const toForm = (stage: GateStage): GateForm => ({
  applicability: stage.applicability,
  naReason: stage.naReason ?? '',
  notes: stage.notes ?? '',
  checklist: stage.checklist.map((i) => ({ _id: i._id, label: i.label, checked: i.checked })),
});

// type EvidenceRef = ILifeCycle['evidenceIds'][number];

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-col gap-0.5">
    <dt className="text-[10px] font-medium uppercase tracking-wide text-muted">{label}</dt>
    <dd className="min-w-0 break-words text-xs text-body">{children}</dd>
  </div>
);

const GateDetailSkeleton = () => (
  <div className="grid gap-3 lg:grid-cols-3" aria-busy="true" aria-label="Loading gate">
    <Skeleton className="h-64 w-full rounded-xl lg:col-span-2" />
    <Skeleton className="h-64 w-full rounded-xl" />
  </div>
);

interface LifeCycleGateProps {
  projectId: string;
  gateId: string;
  canEdit: boolean;
}

const LifeCycleGate = ({ projectId, gateId, canEdit }: LifeCycleGateProps) => {
  const navigate = useNavigate();
  // `record` is undefined while loading, ILifeCycle while initialized, and null once the
  // fetch completes but this project hasn't saved this gate yet — all three are distinct,
  // and only the first is a loading state. `isFetched` tells them apart.
  const { data: record, isLoading, isFetched, isError, error } = useGetLifeCycleGateById(projectId, gateId);
  const updateMutation = useUpdateLifeCycleGateDraft(projectId, gateId);
  const uploadMutation = useUploadGateEvidence(projectId, gateId);
  const deleteMutation = useDeleteEvidence(projectId);
  const { data: gateForms } = useGetStatutoryFormsByGate(projectId, gateId);
  const { data: legalSources = [] } = useGetIsAllLegalSourcesVerified(projectId);

  const pendingMandatoryForms = useMemo(
    () => (gateForms ?? []).filter((f) => f.applicability === 'REQUIRED' && f.status === 'DRAFT'),
    [gateForms]
  );

  const stage = useMemo(
    () => (isFetched ? toGateStage(record ?? null, gateId) : null),
    [isFetched, record, gateId]
  );

  // Hook-derived, so it has to live above the early returns below — grouping proofs by
  // type mirrors how the statutory form screen shows its evidence.
  const { images, pdfs, videoCount } = useMemo(() => {
    const evidences = (stage?.evidenceIds ?? []).filter(
      (e): e is IGateEvidence => typeof e !== 'string' && !!e.proof
    );
    return {
      images: evidences
        .filter((e) => e.proof!.type === 'image')
        .map<IFileUpload>((e) => ({
          evidenceId: e._id,

          type: 'image',
          key: e.proof!.key,
          url: e.proof!.url,
          originalName: e.proof!.originalName,
          uploadedAt: e.proof!.uploadedAt ?? new Date().toISOString(),
        })),
      pdfs: evidences.filter((e) => e.proof!.type === 'pdf'),
      videoCount: evidences.filter((e) => e.proof!.type === 'video')?.length,
    };
  }, [stage]);

  const initialForm = useMemo(() => (stage ? toForm(stage) : null), [stage]);
  const [form, setForm] = useState<GateForm | null>(initialForm);
  const [reasonError, setReasonError] = useState<string>();
  const [isLockOpen, setIsLockOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // New gate selected, or a poll brought in a fresh record — resync the draft form.
  useEffect(() => {
    setForm(initialForm);
    setReasonError(undefined);
  }, [initialForm]);

  const isDirty = useMemo(
    () => !!form && JSON.stringify(form) !== JSON.stringify(initialForm),
    [form, initialForm]
  );

  const blockers = useMemo(
    () => (stage?.record?.controlIds ?? []).filter((c): c is IControlIds => typeof c !== 'string'),
    [stage]
  );

  const requiredForms = useMemo(
    () => Object.entries(FORM_LABELS).filter(([, meta]) => meta.gateId === gateId),
    [gateId]
  );

  if (isLoading || !form || !stage) {
    return <GateDetailSkeleton />;
  }

  if (isError) {
    return (
      <Notice tone="danger" title="Unable to load this gate">
        <span>{error?.message ?? 'Something went wrong'}</span>
      </Notice>
    );
  }

  const isLocked = stage.status === 'LOCKED';
  const editable = canEdit && !isLocked;
  const isSaving = updateMutation.isPending;
  const isUploading = uploadMutation.isPending;

  const status = STATUS_META[stage.status];
  const { done, total } = getChecklistProgress({ checklist: form.checklist });
  const signOff = stage.signOff;

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !editable) return;
    try {
      await uploadMutation.mutateAsync({ files: Array.from(fileList) });
      toast.success('Evidence uploaded');
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload evidence');
    }
  };


  const handleDeleteImage = async (image: IFileUpload) => {
    const evidenceId = (image as IImageProofItem).evidenceId;
    if (!evidenceId || !editable) return;
    try {
      await deleteMutation.mutateAsync({ evidenceId });
      toast.success('Evidence removed');
    } catch (err: any) {
      toast.error(err.message || 'Failed to remove evidence');
    }
  };

  const handleDeletePdf = async (evidenceId: string) => {
    if (!editable) return;
    try {
      await deleteMutation.mutateAsync({ evidenceId });
      toast.success('Evidence removed');
    } catch (err: any) {
      toast.error(err.message || 'Failed to remove evidence');
    }
  };


  const toggleItem = (index: number) =>
    setForm((prev) =>
      prev
        ? {
          ...prev,
          checklist: prev.checklist.map((it, i) => (i === index ? { ...it, checked: !it.checked } : it)),
        }
        : prev
    );


  const checklistRequired = form.applicability === 'REQUIRED';
  const checklistEditable = form.applicability !== 'NA';
  const checklistIncomplete = checklistRequired && total > 0 && done < total;
  // const hasEvidence = evidenceRefs.length > 0;
  const hasEvidence = images?.length + pdfs?.length + videoCount > 0;
  const hasNotes = !!form.notes.trim();
  const naReasonMissing = form.applicability === 'NA' && !form.naReason.trim();
  const hasRecord = hasEvidence || hasNotes || (total > 0 && done === total);


  const isFirstGate = stage.gateId === 'REG-00';
  const legalSourcesUnverified =
    isFirstGate && (legalSources.length === 0 || legalSources.some((s) => s.verificationStatus !== 'VERIFIED'));


  // Priority order matches why the button is actually disabled, not just "is dirty".
  const lockDisabledReason = !stage.record
    ? 'This stage has never been saved. Make a change (check an item, add a note, or set applicability) and save a draft before you can lock it.'
    : isDirty
      ? 'Save your draft before locking.'
      : isSaving
        ? 'Saving in progress…'
         : legalSourcesUnverified
        ? `Legal source register is not fully verified (${legalSources.filter((s) => s.verificationStatus === 'VERIFIED').length}/${legalSources.length || 5} verified). Verify all entries on the Legal Sources & Standards page before locking this gate.`
        : naReasonMissing
          ? 'A reason is required when the gate is marked not applicable.'
          : checklistIncomplete
            ? `${total - done} checklist item(s) are still open.`
            : !hasRecord
              // ? 'Add at least a note or attach evidence before locking.'
              ? 'Complete the checklist, or add a note or attach evidence before locking.'
              : null;

  const lockHint = lockDisabledReason;

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editable || !isDirty || isSaving) return;

    if (form.applicability === 'NA' && !form.naReason.trim()) {
      setReasonError('A reason is required when the gate is not applicable');
      return;
    }

    try {
      await updateMutation.mutateAsync({
        checklist: form.checklist,
        notes: form.notes,
        applicability: form.applicability,
        naReason: form.applicability === 'NA' ? form.naReason.trim() : '',
      });
      toast.success('Draft saved');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save draft');
    }
  };



  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 lg:grid-cols-3 lg:items-start">
        <form onSubmit={handleSave} noValidate className="flex flex-col rounded-xl border border-border bg-surface shadow-none lg:col-span-2">
          <div className="flex flex-col gap-2 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="shrink-0 rounded border border-border bg-table-header px-1.5 py-0.5 font-mono text-[10px] font-semibold text-heading">
                {stage.gateId}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted">{stage.phase}</span>
              <Badge
                size="sm"
                variant={status.variant}
                icon={<status.icon className="size-2.5" />}
                role="presentation"
                className="ml-auto"
              >
                {status.label}
              </Badge>
            </div>
            <h2 className="text-lg font-semibold text-heading">{stage.title}</h2>
            <p className="text-xs text-muted">{stage.description}</p>

            {stage.status === 'REVIEW_REQUIRED' && (
              <Notice tone="danger" title="Review required">
                <span>{stage.reviewReason || 'This gate needs to be reviewed before it can be locked again.'}</span>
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
          </div>

          <div className="flex flex-col gap-3 border-t border-border p-3">
            <SearchSelect
              label="Applicability"
              options={APPLICABILITY_OPTIONS}
              value={form.applicability}
              onChange={(opt) => {
                setForm((p) => (p ? { ...p, applicability: opt.value as GateApplicability } : p));
                setReasonError(undefined);
              }}
              isClearable={false}
              disabled={!editable || isSaving}
            />
            {form.applicability === 'NA' && (
              <div className="flex flex-col gap-1">
                <Label htmlFor={`na-reason-${stage.gateId}`} className="text-xs font-medium">
                  Reason for not applicable
                </Label>
                <textarea
                  id={`na-reason-${stage.gateId}`}
                  rows={2}
                  value={form.naReason}
                  onChange={(e) => {
                    setForm((p) => (p ? { ...p, naReason: e.target.value } : p));
                    setReasonError(undefined);
                  }}
                  disabled={!editable || isSaving}
                  aria-invalid={!!reasonError}
                  aria-describedby={reasonError ? `na-reason-error-${stage.gateId}` : undefined}
                  className={cn(
                    'w-full rounded-md border bg-surface px-2.5 py-2 text-xs text-body outline-none transition-colors',
                    'placeholder:text-muted disabled:cursor-not-allowed disabled:bg-surface-hover disabled:text-muted',
                    reasonError ? 'border-danger focus:border-danger' : 'border-border focus:border-primary'
                  )}
                />
                {reasonError && (
                  <p id={`na-reason-error-${stage.gateId}`} role="alert" className="text-[11px] text-danger">
                    {reasonError}
                  </p>
                )}
              </div>
            )}
          </div>


          <div className="flex flex-col gap-2 border-t border-border p-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-heading">Checklist</h3>
              <Badge size="sm" variant={total > 0 && done === total ? 'success' : 'default'} role="presentation">
                {done}/{total}
              </Badge>
            </div>
            {!checklistEditable && (
              <p className="text-[11px] text-muted">
                Not applicable for this gate — checklist is disabled.
              </p>
            )}
            {!checklistRequired && checklistEditable && (
              <p className="text-[11px] text-muted">
                Not yet required for this gate's applicability — you may still check items.
              </p>
            )}
            {form.checklist.length === 0 ? (
              <p className="text-xs text-muted">This gate has no checklist items.</p>
            ) : (
              <ul className={cn('flex flex-col gap-1.5', !checklistEditable && 'opacity-50')}>
                {form.checklist.map((item, index) => (
                  <li key={item._id ?? index}>
                    <label
                      className={cn(
                        'flex items-start gap-2 rounded-md border border-border px-2.5 py-2 text-xs transition-colors',
                        item.checked && 'bg-surface-hover',
                        editable && !isSaving && checklistEditable ? 'cursor-pointer hover:bg-surface-hover' : 'cursor-not-allowed'
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => toggleItem(index)}
                        disabled={!editable || isSaving || !checklistEditable}
                        className="mt-0.5 size-3.5 shrink-0 accent-primary disabled:cursor-not-allowed"
                      />
                      <span className={cn('min-w-0 text-body', item.checked && 'text-muted line-through')}>
                        {item.label}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-border p-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-heading">Evidence</h3>
              <Badge size="sm" role="presentation">
                {images.length + pdfs.length + videoCount}
              </Badge>
            </div>

            {editable && (
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  if (!isUploading) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  void handleFilesSelected(e.dataTransfer.files);
                }}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-md border-2 border-dashed border-border px-3 py-6 text-center transition-colors',
                  isDragging && 'border-primary bg-primary/5',
                  isUploading && 'pointer-events-none opacity-60'
                )}
              >
                <Upload className={cn('size-5', isDragging ? 'text-primary' : 'text-muted')} />
                <p className="text-xs font-medium text-heading">
                  {isUploading ? 'Uploading…' : 'Drag and drop files here'}
                </p>
                <p className="text-[11px] text-muted">
                  Image, PDF or video proof — or <span className="font-medium text-primary">browse files</span>
                </p>
                <input
                  type="file"
                  multiple
                  accept="image/*,application/pdf,video/*"
                  className="sr-only"
                  disabled={isUploading}
                  onChange={(e) => {
                    void handleFilesSelected(e.target.files);
                    e.target.value = '';
                  }}
                />
              </label>
            )}

            <div className="flex flex-col gap-1.5">
              <Label className="text-[11px] font-medium text-muted">Image proofs</Label>
              {/* <ImageGallery images={images} heightClass="h-16 sm:h-20" widthClass="w-16 sm:w-20" /> */}

              <ImageGallery
                images={images}
                handleDelete={editable ? handleDeleteImage : undefined}
                heightClass="h-16 sm:h-20"
                widthClass="w-16 sm:w-20"
              />

            </div>

            {pdfs.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <Label className="text-[11px] font-medium text-muted">Document proofs (PDF)</Label>
                <div className="flex flex-col gap-1.5">
                  {pdfs.map((e) => (
                    <div key={e._id} className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <FileText className="size-4 shrink-0 text-danger" />
                        <p className="truncate text-xs font-medium text-heading">
                          {e.proof?.originalName ?? 'PDF Document'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <a href={e.proof?.url} target="_blank" rel="noopener noreferrer">
                          <Button type="button" size="sm" variant="outline" leftIcon={<Download className="size-3.5" />} className="h-7 px-2 text-xs">
                            Open
                          </Button>
                        </a>
                        {editable && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            leftIcon={<Trash2 className="size-3.5" />}
                            className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                            onClick={() => void handleDeletePdf(e._id)}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {videoCount > 0 && (
              <div className="flex items-center gap-2 rounded-md border border-border px-2.5 py-2 text-xs text-muted">
                <Video className="size-4 shrink-0" />
                {`${videoCount} video(s) attached — viewer coming soon`}
              </div>
            )}

          </div>


          <div className="flex flex-col gap-2 border-t border-border p-3">
            <Label htmlFor={`gate-notes-${stage.gateId}`} className="text-xs font-semibold text-heading">
              Notes
            </Label>
            <textarea
              id={`gate-notes-${stage.gateId}`}
              rows={3}
              placeholder="Add notes…"
              value={form.notes}
              onChange={(e) => setForm((p) => (p ? { ...p, notes: e.target.value } : p))}
              disabled={!editable || isSaving}
              className={cn(
                'w-full rounded-md border-2 border-border bg-surface px-2.5 py-2 text-xs text-body outline-none transition-colors',
                'placeholder:text-muted focus:border-primary disabled:cursor-not-allowed disabled:bg-surface-hover disabled:text-muted'
              )}
            />
          </div>


          {(editable || canEdit) && (
            <footer className="flex flex-col gap-2 border-t border-border p-3">
              {editable && (
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    leftIcon={<RotateCcw className="size-3.5" />}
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
                    size="sm"
                    leftIcon={<Save className="size-3.5" />}
                    isLoading={isSaving}
                    loadingText="Saving…"
                    disabled={!isDirty}
                    className="w-full sm:w-auto"
                  >
                    Save draft
                  </Button>
                </div>
              )}

              {canEdit && (
                <div className="flex flex-col gap-1.5 border-t border-border pt-2 first:border-t-0 first:pt-0">
                  <Label className="text-[11px] font-medium text-muted">Raise a control</Label>
                  <RaiseControlButtons projectId={projectId} gateId={gateId} />
                </div>
              )}
            </footer>
          )}

        </form>

        <aside className="flex flex-col rounded-xl border border-border bg-surface shadow-none">
          <div className="flex flex-col gap-3 p-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-heading">Status & sign-off</h3>
              <Badge size="sm" variant={status.variant} icon={<status.icon className="size-3" />} role="presentation">
                {status.label}
              </Badge>
            </div>
            {signOff ? (
              <dl className="flex flex-col gap-2">
                <Detail label="Signed by">{signOff.actorName}</Detail>
                <Detail label="Role">{signOff.actorRole}</Detail>
                <Detail label="Registration no.">{signOff.actorReg}</Detail>
                <Detail label="Signed at">{formatDateTime(signOff.signedAt)}</Detail>
              </dl>
            ) : (
              <p className="text-xs text-muted">Not signed off yet.</p>
            )}



            {stage?.gateId === "REG-00" && legalSources.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t border-border pt-3 first:border-t-0 first:pt-0">
                <h3 className="text-xs font-semibold text-heading">
                  Legal source verification{" "}
                  <span className="font-normal text-muted">
                    ({legalSources.filter((s) => s.verificationStatus === "VERIFIED").length}/{legalSources.length})
                  </span>
                </h3>
                <div className="flex flex-col gap-1.5">
                  {legalSources.map((s) => (
                    <button
                      key={s._id}
                      type="button"
                      onClick={() => navigate(`/project-layout/${projectId}/legalsource`)}
                      className="flex cursor-pointer items-start gap-2 rounded-md border border-border px-2.5 py-2 text-left text-xs transition-colors hover:bg-surface-hover"
                    >
                      <Scale
                        className={`mt-0.5 size-3.5 shrink-0 ${s.verificationStatus === "VERIFIED" ? "text-success" : "text-danger"
                          }`}
                      />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center gap-1.5">
                          {s.regCode && <span className="font-mono text-xs font-semibold text-heading">{s.regCode}</span>}
                          <Badge size="sm" variant={s.verificationStatus === "VERIFIED" ? "success" : "danger"} role="presentation">
                            {s.verificationStatus === "VERIFIED" ? "Verified" : "Unverified"}
                          </Badge>
                        </div>
                        <p className="line-clamp-2 text-[11px] text-muted">{s.name}</p>
                      </div>
                      <ChevronRight className="mt-0.5 size-3.5 shrink-0 text-muted" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {blockers.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t border-border pt-3 first:border-t-0 first:pt-0">
                <h3 className="text-xs font-semibold text-heading">
                  Blockers <span className="font-normal text-muted">({blockers.length})</span>
                </h3>
                <div className="flex flex-col gap-1.5">
                  {blockers.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      // onClick={() =>
                      //   navigate(`/project-layout/${projectId}/controls`, { state: { focusControlId: c._id } })
                      // }

                      onClick={() =>
                        navigate(`/project-layout/${projectId}/controls?controlId=${c._id}`)
                      }
                      className="flex cursor-pointer items-start gap-2 rounded-md border border-border px-2.5 py-2 text-left text-xs transition-colors hover:bg-surface-hover"
                    >
                      <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-danger" />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        {/* <div className="flex items-center gap-1.5">
                          <Badge size="sm" variant="danger" role="presentation">
                            {c.type}
                          </Badge>
                        </div> */}
                        <div className="flex items-center gap-1.5">
                          {c.controlNo && (
                            <span className="font-mono text-xs font-semibold text-heading">{c.controlNo}</span>
                          )}
                          <Badge size="sm" variant="danger" role="presentation">
                            {c.type}
                          </Badge>
                        </div>
                        <p className="line-clamp-2 text-[11px] text-muted">{c.description}</p>
                      </div>
                      <ChevronRight className="mt-0.5 size-3.5 shrink-0 text-muted" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {requiredForms.length > 0 && (
              <div className="flex flex-col gap-1.5 border-t border-border pt-3 first:border-t-0 first:pt-0">
                <h3 className="text-xs font-semibold text-heading">
                  Required forms <span className="font-normal text-muted">({requiredForms.length})</span>
                </h3>
                <div className="flex flex-col gap-1.5">
                  {requiredForms.map(([formId, meta]) => (
                    <button
                      key={formId}
                      type="button"
                      onClick={() =>
                        navigate(`/project-layout/${projectId}/statutory-forms`, { state: { focusFormId: formId } })
                      }
                      className="flex cursor-pointer items-start gap-2 rounded-md border border-border px-2.5 py-2 text-left text-xs transition-colors hover:bg-surface-hover"
                    >
                      <FileText className="mt-0.5 size-3.5 shrink-0 text-warning" />
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <div className="flex items-center gap-1.5">
                          <Badge size="sm" variant="warning" role="presentation">
                            {formId}
                          </Badge>
                        </div>
                        <p className="line-clamp-2 text-[11px] text-muted">{meta.title}</p>
                      </div>
                      <ChevronRight className="mt-0.5 size-3.5 shrink-0 text-muted" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {canEdit && !isLocked && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    leftIcon={<Lock className="size-3.5" />}
                    onClick={() => setIsLockOpen(true)}
                    disabled={!!lockDisabledReason}
                    className="w-full"
                  >
                    Lock gate
                  </Button>
                  <InfoTooltip
                    title="Locking this gate"
                    description={
                      lockDisabledReason ??
                      'Locking requires a saved draft, a completed checklist (or an N/A reason), attached evidence, and a verified professional sign-off.'
                    }
                  />
                </div>
                {lockHint && (
                  <p className="flex items-center gap-1 text-[11px] text-muted">
                    <AlertTriangle className="size-3 shrink-0" /> {lockHint}
                  </p>
                )}

                {pendingMandatoryForms?.length > 0 && (
                  <p className="flex items-center gap-1 text-[11px] text-warning">
                    <AlertTriangle className="size-3 shrink-0" />
                    {pendingMandatoryForms.length} mandatory form{pendingMandatoryForms.length > 1 ? 's' : ''} not
                    yet signed: {pendingMandatoryForms.map((f) => f.formId).join(', ')}
                  </p>
                )}

              </div>
            )}
          </div>
        </aside>

      </div>

      <LockGateModal
        open={isLockOpen}
        projectId={projectId}
        gateId={stage.gateId}
        gateTitle={stage.title}
        onClose={() => setIsLockOpen(false)}
      />
    </div>
  );
};

export default LifeCycleGate;