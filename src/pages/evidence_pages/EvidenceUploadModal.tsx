import { useEffect, useMemo, useRef, useState } from 'react';
import type { DragEvent } from 'react';
import { FolderOpen, Loader2, Trash2, Upload, UploadCloud, X } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { toast } from '../../components/ui/toast/Toast';
import { cn } from '../../lib/cn';
import {
  useCreateEvidence,
  type EvidenceContextKind,
} from '../../api_service/evidence_api/evidenceApi'; // adjust path
import {
  ACCEPT_ATTR,
  CONTEXT_OPTIONS,
  CONTEXT_REF_HINTS,
  FILE_TYPE_META,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  detectFileType,
  formatFileSize,
  needsRefId,
} from './evidenceUtils';

interface EvidenceUploadModalProps {
  open: boolean;
  projectId: string;
  onClose: () => void;
}

interface UploadErrors {
  file?: string;
  refId?: string;
}

export const EvidenceUploadModal = ({ open, projectId, onClose }: EvidenceUploadModalProps) => {
  const createMutation = useCreateEvidence(projectId);
  const isUploading = createMutation.isPending;

  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [kind, setKind] = useState<EvidenceContextKind>('general');
  const [refId, setRefId] = useState('');
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<UploadErrors>({});

  const previewUrl = useMemo(
    () => (file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null),
    [file]
  );
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  // Reset everything whenever the modal closes
  useEffect(() => {
    if (open) return;
    setFile(null);
    setKind('general');
    setRefId('');
    setErrors({});
    setDragging(false);
  }, [open]);

  const selectFile = (selected?: File) => {
    if (!selected) return;
    if (selected.size > MAX_FILE_SIZE_BYTES) {
      setFile(null);
      setErrors((p) => ({ ...p, file: `File is too large. Maximum size is ${MAX_FILE_SIZE_MB} MB.` }));
      return;
    }
    setFile(selected);
    setErrors((p) => ({ ...p, file: undefined }));
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (isUploading) return;
    selectFile(e.dataTransfer.files?.[0]);
  };

  const handleSubmit = () => {
    const next: UploadErrors = {};
    if (!file) next.file = 'Choose a file to upload';
    if (needsRefId(kind) && !refId.trim()) next.refId = `${CONTEXT_REF_HINTS[kind]} is required`;
    setErrors(next);
    if (next.file || next.refId || !file) return;

    createMutation.mutate(
      {
        file,
        contextKind: kind,
        contextRefId: kind === 'general' ? null : refId.trim(),
      },
      {
        onSuccess: () => {
          toast.success('Evidence uploaded');
          onClose();
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  const fileMeta = file ? FILE_TYPE_META[detectFileType(file)] : null;
  const FileTypeIcon = fileMeta?.icon;

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isUploading}
      size="md"
      title="Upload evidence"
      subtitle="Files are fingerprinted (SHA-256) on upload for tamper detection."
      footer={
        <>
          <Button type="button" variant="outline" leftIcon={<X className="size-4" />}
            onClick={onClose} disabled={isUploading} className="w-full sm:w-auto">
            Cancel
          </Button>
          <Button type="button"
            leftIcon={isUploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            onClick={handleSubmit} disabled={isUploading} className="w-full sm:w-auto">
            {isUploading ? 'Uploading…' : 'Upload'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {/* File picker / dropzone */}
        <div className="flex flex-col gap-1.5">
          <Label>File</Label>
          {file && fileMeta && FileTypeIcon ? (
            <div className="flex items-center gap-3 rounded-xl border border-border bg-table-header p-3">
              <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface text-muted">
                {previewUrl ? (
                  <img src={previewUrl} alt="" className="size-full object-cover" />
                ) : (
                  <FileTypeIcon className="size-6" strokeWidth={1.5} />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-heading" title={file.name}>
                  {file.name}
                </p>
                <p className="text-xs text-muted">
                  {fileMeta.label} · {formatFileSize(file.size)}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                aria-label="Remove file"
                onClick={() => setFile(null)}
                disabled={isUploading}
                className="size-9 shrink-0 p-0"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ) : (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors',
                dragging ? 'border-primary bg-primary/5' : 'border-border bg-table-header',
                errors.file && 'border-danger'
              )}
            >
              <UploadCloud className="size-9 text-muted" strokeWidth={1.5} />
              <div>
                <p className="text-sm font-medium text-heading">Drag &amp; drop a file here</p>
                <p className="mt-0.5 text-xs text-muted">
                  Images, PDFs or videos · up to {MAX_FILE_SIZE_MB} MB
                </p>
              </div>
              {/* <Button type="button" variant="outline" onClick={() => inputRef.current?.click()}>
                Browse files
              </Button> */}
              <Button type="button" variant="outline" leftIcon={<FolderOpen className="size-4" />}
                onClick={() => inputRef.current?.click()}>
                Browse files
              </Button>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT_ATTR}
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              selectFile(e.target.files?.[0]);
              e.target.value = ''; // allow re-selecting the same file
            }}
          />
          {errors.file && (
            <p role="alert" className="text-xs text-danger">
              {errors.file}
            </p>
          )}
        </div>

        {/* Context */}
        <SearchSelect
          label="Attach to"
          options={CONTEXT_OPTIONS}
          value={kind}
          onChange={(opt) => {
            setKind(opt.value as EvidenceContextKind);
            setErrors((p) => ({ ...p, refId: undefined }));
          }}
          isClearable={false}
          disabled={isUploading}
        />

        {needsRefId(kind) && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="evidence-ref-id">{CONTEXT_REF_HINTS[kind]}</Label>
            <Input
              id="evidence-ref-id"
              value={refId}
              onChange={(e) => {
                setRefId(e.target.value);
                setErrors((p) => ({ ...p, refId: undefined }));
              }}
              disabled={isUploading}
              autoComplete="off"
              aria-invalid={!!errors.refId}
              aria-describedby={errors.refId ? 'evidence-ref-id-error' : undefined}
            />
            {errors.refId && (
              <p id="evidence-ref-id-error" role="alert" className="text-xs text-danger">
                {errors.refId}
              </p>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};