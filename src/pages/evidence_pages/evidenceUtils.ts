import { File as FileIcon, FileText, FileVideo, Image as ImageIcon } from 'lucide-react';
import type { ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';
import type { SelectOption } from '../../components/ui/SearchSelect';
// import type { BadgeVariant  } from '../../components/ui/Badge';
import type { BadgeVariant } from '../../components/ui/Badge';

import type {
  EvidenceContextKind,
  EvidenceFileType,
  IEvidence,
} from '../../api_service/evidence_api/evidenceApi'; // adjust path

// Keep in sync with the multer limit on the backend.
export const MAX_FILE_SIZE_MB = 25;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
export const ACCEPT_ATTR = 'image/*,application/pdf,video/*';

export const FILE_TYPE_META: Record<
  EvidenceFileType,
  { label: string; icon: ComponentType<LucideProps>; variant: BadgeVariant  }
> = {
  image: { label: 'Image', icon: ImageIcon, variant: 'accent' },
  pdf: { label: 'PDF', icon: FileText, variant: 'danger' },
  video: { label: 'Video', icon: FileVideo, variant: 'warning' },
  other: { label: 'File', icon: FileIcon, variant: 'default' },
};

export const CONTEXT_LABELS: Record<EvidenceContextKind, string> = {
  gate: 'Gate',
  lot: 'Inspection lot',
  control: 'Control',
  form: 'Form',
  general: 'General',
};

export const CONTEXT_REF_HINTS: Record<EvidenceContextKind, string> = {
  gate: 'Gate ID, e.g. CLS-01',
  lot: 'Inspection lot ID',
  control: 'Control ID',
  form: 'Form ID',
  general: '',
};

export const CONTEXT_OPTIONS: SelectOption[] = (
  Object.keys(CONTEXT_LABELS) as EvidenceContextKind[]
).map((k) => ({ value: k, label: CONTEXT_LABELS[k] }));

export const CONTEXT_FILTER_OPTIONS: SelectOption[] = [
  { value: 'all', label: 'All contexts' },
  ...CONTEXT_OPTIONS,
];

export const needsRefId = (kind: EvidenceContextKind | 'all'): boolean =>
  kind !== 'all' && kind !== 'general';

export const detectFileType = (file: File): EvidenceFileType => {
  if (file.type.startsWith('image/')) return 'image';
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type.startsWith('video/')) return 'video';
  return 'other';
};

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export const formatDateTime = (value?: string | Date | null): string => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : dateTimeFormatter.format(d);
};

export const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const shortHash = (hash: string): string => (hash ? `${hash.slice(0, 8)}…${hash.slice(-4)}` : '—');

export const getUploaderName = (e: IEvidence): string =>
  typeof e.uploadedBy === 'object' && e.uploadedBy ? e.uploadedBy.userName : 'Unknown user';

export const getContextText = (e: IEvidence): string => {
  const label = CONTEXT_LABELS[e.context.kind];
  return e.context.refId !== null && e.context.refId !== '' ? `${label} · ${e.context.refId}` : label;
};