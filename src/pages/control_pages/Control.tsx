// import { useEffect, useMemo, useRef, useState } from 'react';
// import { ClipboardList, Eye, Filter as FilterIcon, Search, SlidersHorizontal } from 'lucide-react';

// import { PageHeader } from '../../components/ui/PageHeader';
// import { SideModal } from '../../components/ui/SideModal';
// import { SearchSelect } from '../../components/ui/SearchSelect';
// import { Button } from '../../components/ui/Button';
// import { Label } from '../../components/ui/Label';
// import { Notice } from '../../components/ui/Notice';
// import { Skeleton } from '../../components/ui/Skeleton';
// import { TableContainer, THead, Th, TBody, Tr, Td } from '../../components/ui/Table';
// import { cn } from '../../lib/cn';
// import { formatDateTime } from '../evidence_pages/evidenceUtils';

// import {
//     useGetControls,
//     useGetControlById,
//     type IControl,
//     type ControlType,
//     type ControlStatus,
//     type ControlSeverity,
// } from '../../api_service/control_api/controlApi';
// import { useParams } from 'react-router-dom';

// const PAGE_LIMIT = 20;

// // ============================================================================
// // Filter option sets
// // ============================================================================

// const STATUS_OPTIONS = [
//     { label: 'All Statuses', value: '' },
//     { label: 'Open', value: 'OPEN' },
//     { label: 'Closed', value: 'CLOSED' },
// ];

// const TYPE_OPTIONS = [
//     { label: 'All Types', value: '' },
//     { label: 'STOP-WORK', value: 'STOP' },
//     { label: 'Change', value: 'CHANGE' },
//     { label: 'NCR', value: 'NCR' },
//     { label: 'RFI', value: 'RFI' },
// ];

// const SEVERITY_OPTIONS = [
//     { label: 'All Severities', value: '' },
//     { label: 'Low', value: 'LOW' },
//     { label: 'Medium', value: 'MEDIUM' },
//     { label: 'High', value: 'HIGH' },
//     { label: 'Critical', value: 'CRITICAL' },
// ];

// // ============================================================================
// // Lightweight status pill — uses only confirmed design tokens, not an assumed
// // Badge variant union. Swap for <Badge variant="..."> if those variants exist.
// // ============================================================================

// const PILL_TONES = {
//     neutral: 'border-border bg-surface-hover text-body',
//     info: 'border-primary/30 bg-primary/10 text-primary',
//     warn: 'border-amber-300 bg-amber-50 text-amber-700',
//     danger: 'border-danger/30 bg-danger/10 text-danger',
//     success: 'border-emerald-300 bg-emerald-50 text-emerald-700',
// } as const;

// function Pill({ tone, children }: { tone: keyof typeof PILL_TONES; children: React.ReactNode }) {
//     return (
//         <span
//             className={cn(
//                 'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
//                 PILL_TONES[tone]
//             )}
//         >
//             {children}
//         </span>
//     );
// }

// const TYPE_META: Record<ControlType, { label: string; tone: keyof typeof PILL_TONES }> = {
//     STOP: { label: 'STOP-WORK', tone: 'danger' },
//     CHANGE: { label: 'CHANGE', tone: 'warn' },
//     NCR: { label: 'NCR', tone: 'info' },
//     RFI: { label: 'RFI', tone: 'neutral' },
// };

// const SEVERITY_TONE: Record<ControlSeverity, keyof typeof PILL_TONES> = {
//     LOW: 'neutral',
//     MEDIUM: 'info',
//     HIGH: 'warn',
//     CRITICAL: 'danger',
// };

// const STATUS_TONE: Record<ControlStatus, keyof typeof PILL_TONES> = {
//     OPEN: 'warn',
//     CLOSED: 'success',
// };

// // ============================================================================
// // Small debounce helper for the search box
// // ============================================================================

// function useDebouncedValue<T>(value: T, delay = 350): T {
//     const [debounced, setDebounced] = useState(value);
//     useEffect(() => {
//         const t = setTimeout(() => setDebounced(value), delay);
//         return () => clearTimeout(t);
//     }, [value, delay]);
//     return debounced;
// }

// // ============================================================================
// // Detail panel — fetched fully populated via getControlById
// // ============================================================================

// const DetailRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
//     <div className="flex flex-col gap-0.5 border-b border-border py-2 last:border-b-0">
//         <dt className="text-[10px] font-medium uppercase tracking-wide text-muted">{label}</dt>
//         <dd className="text-sm text-body break-words">{children}</dd>
//     </div>
// );

// function ControlDetail({ control }: { control: IControl }) {
//     const evidenceDocs = control.evidenceIds.filter(
//         (e): e is Exclude<typeof e, string> => typeof e !== 'string'
//     );
//     const createdByName = typeof control.createdBy === 'string' ? control.createdBy : control.createdBy.userName;

//     return (
//         <div className="flex flex-col gap-4">
//             <div className="flex flex-wrap items-center gap-2">
//                 <Pill tone={TYPE_META[control.type].tone}>{TYPE_META[control.type].label}</Pill>
//                 <Pill tone={SEVERITY_TONE[control.severity]}>{control.severity}</Pill>
//                 <Pill tone={STATUS_TONE[control.status]}>{control.status}</Pill>
//                 {control.blocksWork && <Pill tone="danger">Blocks work</Pill>}
//             </div>

//             <dl className="flex flex-col">
//                 <DetailRow label="Description">{control.description}</DetailRow>
//                 <DetailRow label="Gate">
//                     <span className="font-mono text-xs">{control.affectedFromGateId}</span>
//                 </DetailRow>
//                 <DetailRow label="Raised by">{createdByName}</DetailRow>
//                 <DetailRow label="Raised at">{formatDateTime(control.createdAt)}</DetailRow>
//             </dl>

//             {control.status === 'CLOSED' && control.closure && (
//                 <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3">
//                     <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Closure</p>
//                     <p className="mt-1 text-sm text-body">{control.resolution}</p>
//                     <p className="mt-2 text-xs text-muted">
//                         {control.closure.actorName} · {control.closure.actorRole} · {control.closure.actorReg}
//                         <br />
//                         {formatDateTime(control.closure.closedAt)}
//                     </p>
//                 </div>
//             )}

//             <div className="flex flex-col gap-2">
//                 <Label className="text-xs font-semibold">Evidence ({evidenceDocs.length})</Label>
//                 {evidenceDocs.length === 0 ? (
//                     <p className="text-xs text-muted">No evidence attached.</p>
//                 ) : (
//                     <ul className="flex flex-col gap-1.5">
//                         {evidenceDocs.map((e) => (
//                             <li key={e._id}>
//                                 <a
//                                     href={e.proof?.url}
//                                     target="_blank"
//                                     rel="noopener noreferrer"
//                                     className="flex items-center gap-2 rounded-md border border-border px-2.5 py-1.5 text-xs text-body hover:bg-surface-hover"
//                                 >
//                                     {e.proof?.originalName ?? 'Attachment'}
//                                 </a>
//                             </li>
//                         ))}
//                     </ul>
//                 )}
//             </div>
//         </div>
//     );
// }

// // ============================================================================
// // Main page
// // ============================================================================

// const Control = () => {

//     const { projectId } = useParams() as { projectId: string };
//     const [search, setSearch] = useState('');
//     const [status, setStatus] = useState('');
//     const [type, setType] = useState('');
//     const [severity, setSeverity] = useState(''); // client-side only — backend has no severity filter yet
//     const [showMobileFilters, setShowMobileFilters] = useState(false);

//     const debouncedSearch = useDebouncedValue(search);

//     const [page, setPage] = useState(1);
//     const [items, setItems] = useState<IControl[]>([]);

//     const { data, isLoading, isFetching, isError, error } = useGetControls(projectId, {
//         page,
//         limit: PAGE_LIMIT,
//         search: debouncedSearch || undefined,
//         status: (status || undefined) as ControlStatus | undefined,
//         type: (type || undefined) as ControlType | undefined,
//     });

//     // Server-side filters changed — start over from page 1.
//     useEffect(() => {
//         setPage(1);
//         setItems([]);
//     }, [debouncedSearch, status, type]);

//     // New page arrived — append (or replace, if it's page 1).
//     useEffect(() => {
//         if (!data) return;
//         setItems((prev) => (data.page === 1 ? data.controls : [...prev, ...data.controls]));
//     }, [data]);

//     const visibleItems = useMemo(
//         () => (severity ? items.filter((c) => c.severity === severity) : items),
//         [items, severity]
//     );

//     const hasMore = !!data && data.page * data.limit < data.total;

//     const sentinelRef = useRef<HTMLTableRowElement>(null);
//     useEffect(() => {
//         const node = sentinelRef.current;
//         if (!node || !hasMore || isFetching) return;
//         const observer = new IntersectionObserver(
//             (entries) => {
//                 if (entries[0].isIntersecting) setPage((p) => p + 1);
//             },
//             { rootMargin: '250px' }
//         );
//         observer.observe(node);
//         return () => observer.disconnect();
//     }, [hasMore, isFetching]);

//     const [selectedId, setSelectedId] = useState<string | null>(null);
//     const detail = useGetControlById(projectId, selectedId ?? undefined);
//     const selectedType = detail.data?.control.type;

//     const clearFilters = () => {
//         setSearch('');
//         setStatus('');
//         setType('');
//         setSeverity('');
//     };

//     return (
//         <div className="flex flex-col gap-4">
//             <PageHeader
//                 id="controls-heading"
//                 icon={ClipboardList}
//                 title="Controls"
//                 description="STOP-WORK, Change, NCR and RFI records raised against this project's lifecycle gates."
//             />

//             <Button
//                 type="button"
//                 variant="outline"
//                 size="sm"
//                 leftIcon={<SlidersHorizontal className="size-3.5" />}
//                 onClick={() => setShowMobileFilters((p) => !p)}
//                 className="w-full lg:hidden"
//             >
//                 {showMobileFilters ? 'Hide filters' : 'Show filters'}
//             </Button>

//             <div className="grid gap-4 lg:grid-cols-10">
//                 {/* Filters — ~30% on desktop, collapsible on mobile */}
//                 <aside
//                     className={cn(
//                         'flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm lg:col-span-3 lg:flex',
//                         showMobileFilters ? 'flex' : 'hidden'
//                     )}
//                 >
//                     <div className="flex items-center gap-2">
//                         <FilterIcon className="size-4 text-muted" />
//                         <h2 className="text-sm font-semibold text-heading">Advanced Filters</h2>
//                     </div>
//                     <hr className="border-border" />

//                     <div className="flex flex-col gap-1.5">
//                         <Label className="text-xs font-medium">Search</Label>
//                         <div className="relative">
//                             <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
//                             <input
//                                 value={search}
//                                 onChange={(e) => setSearch(e.target.value)}
//                                 placeholder="Description…"
//                                 className={cn(
//                                     'w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-sm text-body outline-none transition-colors',
//                                     'placeholder:text-muted focus:border-primary'
//                                 )}
//                             />
//                         </div>
//                     </div>

//                     <div className="flex flex-col gap-1.5">
//                         <Label className="text-xs font-medium">Status</Label>
//                         <SearchSelect options={STATUS_OPTIONS} value={status} onChange={(opt) => setStatus(String(opt.value))} placeholder="All Statuses" />
//                     </div>

//                     <div className="flex flex-col gap-1.5">
//                         <Label className="text-xs font-medium">Control Type</Label>
//                         <SearchSelect options={TYPE_OPTIONS} value={type} onChange={(opt) => setType(String(opt.value))} placeholder="All Types" />
//                     </div>

//                     <div className="flex flex-col gap-1.5">
//                         <Label className="text-xs font-medium">Severity</Label>
//                         <SearchSelect options={SEVERITY_OPTIONS} value={severity} onChange={(opt) => setSeverity(String(opt.value))} placeholder="All Severities" />
//                     </div>

//                     <Button type="button" variant="outline" size="sm" onClick={clearFilters} className="mt-1 w-full">
//                         Clear Filters
//                     </Button>
//                 </aside>

//                 {/* Table — ~70% */}
//                 <section className="lg:col-span-7">
//                     {isError ? (
//                         <Notice tone="danger" title="Unable to load controls">
//                             <span>{error?.message ?? 'Something went wrong'}</span>
//                         </Notice>
//                     ) : (
//                         <TableContainer ariaLabel="Project controls" caption="List of STOP-WORK, change, NCR and RFI controls">
//                             <THead>
//                                 <tr>
//                                     <Th>S.No</Th>
//                                     <Th>Type</Th>
//                                     <Th>Severity</Th>
//                                     <Th>Gate</Th>
//                                     <Th>Status</Th>
//                                     <Th>Raised</Th>
//                                     <Th className="text-right">Actions</Th>
//                                 </tr>
//                             </THead>
//                             <TBody>
//                                 {isLoading && items.length === 0 ? (
//                                     Array.from({ length: 5 }).map((_, i) => (
//                                         <tr key={i}>
//                                             <Td colSpan={7}>
//                                                 <Skeleton className="h-5 w-full" />
//                                             </Td>
//                                         </tr>
//                                     ))
//                                 ) : visibleItems.length === 0 ? (
//                                     <tr>
//                                         <Td colSpan={7} className="text-center text-muted">
//                                             No controls match these filters.
//                                         </Td>
//                                     </tr>
//                                 ) : (
//                                     visibleItems.map((c, idx) => (
//                                         <Tr key={c._id} onClick={() => setSelectedId(c._id)} ariaLabel={`View control: ${c.description}`}>
//                                             <Td>{idx + 1}</Td>
//                                             <Td>
//                                                 <Pill tone={TYPE_META[c.type].tone}>{TYPE_META[c.type].label}</Pill>
//                                             </Td>
//                                             <Td>
//                                                 <Pill tone={SEVERITY_TONE[c.severity]}>{c.severity}</Pill>
//                                             </Td>
//                                             <Td>
//                                                 <span className="font-mono text-xs">{c.affectedFromGateId}</span>
//                                             </Td>
//                                             <Td>
//                                                 <Pill tone={STATUS_TONE[c.status]}>{c.status}</Pill>
//                                             </Td>
//                                             <Td className="text-xs text-muted">{formatDateTime(c.createdAt)}</Td>
//                                             <Td className="text-right">
//                                                 <Button
//                                                     type="button"
//                                                     size="sm"
//                                                     variant="outline"
//                                                     leftIcon={<Eye className="size-3.5" />}
//                                                     onClick={(e) => {
//                                                         e.stopPropagation();
//                                                         setSelectedId(c._id);
//                                                     }}
//                                                 >
//                                                     View
//                                                 </Button>
//                                             </Td>
//                                         </Tr>
//                                     ))
//                                 )}
//                                 {hasMore && (
//                                     <tr ref={sentinelRef}>
//                                         <Td colSpan={7} className="text-center text-xs text-muted">
//                                             {isFetching ? 'Loading more…' : ''}
//                                         </Td>
//                                     </tr>
//                                 )}
//                             </TBody>
//                         </TableContainer>
//                     )}
//                 </section>
//             </div>

//             <SideModal
//                 isOpen={!!selectedId}
//                 onClose={() => setSelectedId(null)}
//                 title={selectedType ? TYPE_META[selectedType].label : 'Control'}
//             >
//                 {detail.isLoading ? (
//                     <div className="flex flex-col gap-3">
//                         <Skeleton className="h-5 w-2/3" />
//                         <Skeleton className="h-20 w-full" />
//                         <Skeleton className="h-5 w-1/2" />
//                     </div>
//                 ) : detail.isError ? (
//                     <Notice tone="danger" title="Unable to load this control">
//                         <span>{detail.error?.message ?? 'Something went wrong'}</span>
//                     </Notice>
//                 ) : detail.data?.control ? (
//                     <ControlDetail control={detail.data.control} />
//                 ) : null}
//             </SideModal>
//         </div>
//     );
// };

// export default Control;




import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Ban, CheckCircle2, CircleDot, ClipboardList, Clock, Download,
    Eye, FileText, Filter as FilterIcon, Gauge, Milestone, Search, SlidersHorizontal, Trash2, Upload, User,
    Video,
} from 'lucide-react';

import { PageHeader } from '../../components/ui/PageHeader';
import { SideModal } from '../../components/ui/SideModal';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { Button } from '../../components/ui/Button';
import { Label } from '../../components/ui/Label';
import { Notice } from '../../components/ui/Notice';
import { Skeleton } from '../../components/ui/Skeleton';
import { Badge } from '../../components/ui/Badge';
import { TableContainer, THead, Th, TBody, Tr, Td } from '../../components/ui/Table';
import { cn } from '../../lib/cn';
import { formatDateTime } from '../evidence_pages/evidenceUtils';

import {
    useGetControls,
    useGetControlById,
    useCloseControl,
    type IControl,
    type ControlType,
    type ControlStatus,
    type ControlSeverity,
    type ICloseControlInput,
} from '../../api_service/control_api/controlApi';
import {
    useCreateMultipleEvidence,
    useDeleteEvidence,
} from '../../api_service/evidence_api/evidenceApi'; // NOTE: path guessed to mirror control_api's layout
import { useParams, useSearchParams } from 'react-router-dom';
import { toast } from '../../components/ui/toast/Toast';
import { ImageGallery, type IFileUpload } from '../../components/shared/ImageGallery';

const PAGE_LIMIT = 20;

// ============================================================================
// Filter option sets
// ============================================================================

const STATUS_OPTIONS = [
    { label: 'All Statuses', value: '' },
    { label: 'Open', value: 'OPEN' },
    { label: 'Closed', value: 'CLOSED' },
];

const TYPE_OPTIONS = [
    { label: 'All Types', value: '' },
    { label: 'STOP-WORK', value: 'STOP' },
    { label: 'Change', value: 'CHANGE' },
    { label: 'NCR', value: 'NCR' },
    { label: 'RFI', value: 'RFI' },
];

const SEVERITY_OPTIONS = [
    { label: 'All Severities', value: '' },
    { label: 'Low', value: 'LOW' },
    { label: 'Medium', value: 'MEDIUM' },
    { label: 'High', value: 'HIGH' },
    { label: 'Critical', value: 'CRITICAL' },
];

// ============================================================================
// Lightweight status pill — uses only confirmed design tokens, not an assumed
// Badge variant union. Swap for <Badge variant="..."> if those variants exist.
// ============================================================================

const PILL_TONES = {
    neutral: 'border-border bg-surface-hover text-body',
    info: 'border-primary/30 bg-primary/10 text-primary',
    warn: 'border-amber-300 bg-amber-50 text-amber-700',
    danger: 'border-danger/30 bg-danger/10 text-danger',
    success: 'border-emerald-300 bg-emerald-50 text-emerald-700',
} as const;

function Pill({
    tone,
    icon,
    children,
}: {
    tone: keyof typeof PILL_TONES;
    icon?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
                PILL_TONES[tone]
            )}
        >
            {icon}
            {children}
        </span>
    );
}

// Same visual language as Pill (same tone names), but as a labeled tile —
// label on top, value below — so each badge says what it's a badge *of*.
const TILE_TONES: Record<keyof typeof PILL_TONES, { badge: string; value: string }> = {
    neutral: { badge: 'bg-surface-hover text-muted', value: 'text-heading' },
    info: { badge: 'bg-primary/10 text-primary', value: 'text-heading' },
    warn: { badge: 'bg-amber-100 text-amber-700', value: 'text-amber-700' },
    danger: { badge: 'bg-danger/10 text-danger', value: 'text-danger' },
    success: { badge: 'bg-emerald-100 text-emerald-700', value: 'text-emerald-700' },
};

function MetaTile({
    tone = 'info',
    icon,
    label,
    value,
}: {
    tone?: keyof typeof PILL_TONES;
    icon: React.ReactNode;
    label: string;
    value: React.ReactNode;
}) {
    return (
        <div className="flex items-center gap-2 rounded-lg border border-border bg-surface  px-2.5 py-2">
            <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full', TILE_TONES[tone].badge)}>
                {icon}
            </span>
            <div className="flex min-w-0 flex-col">
                <dt className="text-[10px] font-medium uppercase tracking-wide text-muted">{label}</dt>
                <dd className={cn('truncate text-xs font-semibold', TILE_TONES[tone].value)}>{value}</dd>
            </div>
        </div>
    );
}


const TYPE_META: Record<ControlType, { label: string; tone: keyof typeof PILL_TONES }> = {
    STOP: { label: 'STOP-WORK', tone: 'danger' },
    CHANGE: { label: 'CHANGE', tone: 'warn' },
    NCR: { label: 'NCR', tone: 'info' },
    RFI: { label: 'RFI', tone: 'neutral' },
};

const SEVERITY_TONE: Record<ControlSeverity, keyof typeof PILL_TONES> = {
    LOW: 'neutral',
    MEDIUM: 'info',
    HIGH: 'warn',
    CRITICAL: 'danger',
};

const STATUS_TONE: Record<ControlStatus, keyof typeof PILL_TONES> = {
    OPEN: 'warn',
    CLOSED: 'success',
};

// ============================================================================
// Small debounce helper for the search box
// ============================================================================

function useDebouncedValue<T>(value: T, delay = 350): T {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delay);
        return () => clearTimeout(t);
    }, [value, delay]);
    return debounced;
}

// ============================================================================
// Evidence proof shape — mirrors the uploadSchema / evidenceSchema you pasted.
// evidenceIds on a populated control come back as IEvidence (not just ids),
// per getControlById's `.populate("evidenceIds", "_id proof context")`.
// ============================================================================

type EvidenceKind = 'image' | 'pdf' | 'video' | 'other';

interface IEvidenceProof {
    type: EvidenceKind;
    key?: string;
    url?: string;
    originalName?: string;
    uploadedAt?: string;
}

interface IEvidence {
    _id: string;
    proof?: IEvidenceProof | null;
    context?: { kind: string; refId?: unknown };
}

interface IGalleryImage {
    evidenceId: string;
    type: 'image';
    key?: string;
    url?: string;
    originalName?: string;
    uploadedAt: string;
}

// ============================================================================
// Evidence section — grouped by proof type (image / pdf / video), with
// upload (useCreateMultipleEvidence, bulk) and delete (useDeleteEvidence).
// No drag-and-drop here — just a plain file-picker button, per the ask.
// ============================================================================

function ControlEvidence({
    control,
    projectId,
    editable,
    getControlIdRefetch
}: {
    control: IControl;
    projectId: string;
    editable: boolean;
    getControlIdRefetch: () => void
}) {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const createEvidenceMutation = useCreateMultipleEvidence(projectId);
    const deleteEvidenceMutation = useDeleteEvidence(projectId);

    const { images, pdfs, videoCount } = useMemo(() => {
        const evidences = (control.evidenceIds ?? []).filter(
            (e) => typeof e !== 'string' && !!(e as unknown as IEvidence).proof
        ) as unknown as IEvidence[];
        return {
            images: evidences
                .filter((e) => e.proof!.type === 'image')
                .map<IGalleryImage>((e) => ({
                    evidenceId: e._id,
                    type: 'image',
                    key: e.proof!.key,
                    url: e.proof!.url,
                    originalName: e.proof!.originalName,
                    uploadedAt: e.proof!.uploadedAt ?? new Date().toISOString(),
                })),
            pdfs: evidences.filter((e) => e.proof!.type === 'pdf'),
            videoCount: evidences.filter((e) => e.proof!.type === 'video').length,
        };
    }, [control]);

    const handleFilesSelected = async (fileList: FileList | null) => {
        if (!fileList || fileList.length === 0) return;
        try {
            await createEvidenceMutation.mutateAsync({
                files: Array.from(fileList),
                contextKind: 'control',
                contextRefId: control._id,
            });
            toast.success('Evidence uploaded');
            getControlIdRefetch()
        } catch (err: any) {
            toast.error(err.message || 'Failed to upload evidence');
        }
    };

    // const handleDeleteImage = async (image: IGalleryImage) => {
    //     if (!editable) return;
    //     try {
    //         await deleteEvidenceMutation.mutateAsync({ evidenceId: image.evidenceId });
    //         toast.success('Evidence removed');
    //     } catch (err: any) {
    //         toast.error(err.message || 'Failed to remove evidence');
    //     }
    // };

    const handleDeleteImage = async (image: IFileUpload) => {
        const evidenceId = (image as IGalleryImage).evidenceId;
        if (!evidenceId || !editable) return;
        try {
            await deleteEvidenceMutation.mutateAsync({ evidenceId });
            toast.success('Evidence removed');
            getControlIdRefetch()
        } catch (err: any) {
            toast.error(err.message || 'Failed to remove evidence');
        }
    };


    const handleDeletePdf = async (evidenceId: string) => {
        if (!editable) return;
        try {
            await deleteEvidenceMutation.mutateAsync({ evidenceId });
            toast.success('Evidence removed');
            getControlIdRefetch()
        } catch (err: any) {
            toast.error(err.message || 'Failed to remove evidence');
        }
    };


    const isDeletingEvidence = (evidenceId: string) =>
        deleteEvidenceMutation.isPending && deleteEvidenceMutation.variables?.evidenceId === evidenceId;

    const isUploading = createEvidenceMutation.isPending;


    return (
        <div className="flex flex-col gap-3 border-t border-border pt-3">
            <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-heading">Evidence</h3>
                <Badge size="sm" role="presentation">
                    {images.length + pdfs.length + videoCount}
                </Badge>
            </div>

            {editable && (
                <div className="flex flex-col gap-1.5">
                    <input
                        ref={fileInputRef}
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
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        leftIcon={<Upload className="size-3.5" />}
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isUploading}
                    >
                        {isUploading ? 'Uploading…' : 'Upload evidence'}
                    </Button>
                    <p className="text-[11px] text-muted">Image, PDF or video proof — up to 20 files at once.</p>
                </div>
            )}

            {!editable && images.length === 0 && pdfs.length === 0 && videoCount === 0 && (
                <p className="text-xs text-muted">No evidence attached.</p>
            )}

            {images.length > 0 && (
                <div className="flex flex-col gap-1.5">
                    <Label className="text-[11px] font-medium text-muted">Image proofs</Label>
                    <ImageGallery
                        images={images}
                        handleDelete={editable ? handleDeleteImage : undefined}
                        heightClass="h-16 sm:h-20"
                        widthClass="w-16 sm:w-20"
                    />
                </div>
            )}

            {pdfs.length > 0 && (
                <div className="flex flex-col gap-1.5">
                    <Label className="text-[11px] font-medium text-muted">Document proofs (PDF)</Label>
                    <div className="flex flex-col gap-1.5">
                        {pdfs.map((e) => (
                            <div
                                key={e._id}
                                className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5"
                            >
                                <div className="flex min-w-0 items-center gap-1.5">
                                    <FileText className="size-4 shrink-0 text-danger" />
                                    <p className="truncate text-xs font-medium text-heading">
                                        {e.proof?.originalName ?? 'PDF Document'}
                                    </p>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5">
                                    <a href={e.proof?.url} target="_blank" rel="noopener noreferrer">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            leftIcon={<Download className="size-3.5" />}
                                            className="h-7 px-2 text-xs"
                                        >
                                            Open
                                        </Button>
                                    </a>
                                    {editable && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            leftIcon={<Trash2 className="size-3.5" />}
                                            isLoading={isDeletingEvidence(e._id)}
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
    );
}

// ============================================================================
// Close-control form — only shown while the control is OPEN. Mirrors
// ICloseControlInput: role, registrationNumber, resolution (>= 15 chars).
// Backend also requires at least one evidence file before it'll let this
// through, so this sits below the evidence section in the detail panel.
// ============================================================================

function CloseControlForm({ control, projectId }: { control: IControl; projectId: string }) {
    const closeControlMutation = useCloseControl(projectId);
    const [role, setRole] = useState('');
    const [registrationNumber, setRegistrationNumber] = useState('');
    const [resolution, setResolution] = useState('');

    const hasEvidence = (control.evidenceIds ?? []).length > 0;
    const resolutionValid = resolution.trim().length >= 15;
    const canSubmit = hasEvidence && resolutionValid && !!role && !!registrationNumber;

    const handleClose = async () => {
        if (!canSubmit) return;
        const payload: ICloseControlInput = {
            role,
            registrationNumber,
            resolution: resolution.trim(),
        };
        try {
            await closeControlMutation.mutateAsync({ controlId: control._id, payload });
            toast.success('Control closed');
        } catch (err: any) {
            toast.error(err.message || 'Failed to close control');
        }
    };

    return (
        <div className="flex flex-col gap-3 border-t border-border pt-3">
            <h3 className="text-xs font-semibold text-heading">Close this control</h3>

            {!hasEvidence && (
                <Notice tone="warn" title="Evidence required">
                    <span>Attach at least one evidence file above before this control can be closed.</span>
                </Notice>
            )}

            <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Your role</Label>
                {/* NOTE: swap for the project's real role enum/options if there's a shared constant for it */}
                <input
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="e.g. Compliance Manager"
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus:border-primary"
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Registration number</Label>
                <input
                    value={registrationNumber}
                    onChange={(e) => setRegistrationNumber(e.target.value)}
                    placeholder="Registration / license no."
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus:border-primary"
                />
            </div>

            <div className="flex flex-col gap-1.5">
                <Label className="text-xs font-medium">Resolution</Label>
                <textarea
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    rows={3}
                    placeholder="Describe how this was resolved (min. 15 characters)…"
                    className="w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus:border-primary"
                />
                {!resolutionValid && resolution.length > 0 && (
                    <p className="text-[11px] text-danger">Resolution needs to be at least 15 characters.</p>
                )}
            </div>

            <Button
                type="button"
                size="sm"
                onClick={() => void handleClose()}
                disabled={!canSubmit || closeControlMutation.isPending}
            >
                {closeControlMutation.isPending ? 'Closing…' : 'Close control'}
            </Button>
        </div>
    );
}

// ============================================================================
// Detail panel — fetched fully populated via getControlById
// ============================================================================

const DetailRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="flex flex-col gap-0.5 border-b border-border py-2 last:border-b-0">
        <dt className="text-[10px] font-medium uppercase tracking-wide text-muted">{label}</dt>
        <dd className="text-sm text-body break-words">{children}</dd>
    </div>
);

function ControlDetail({ control, projectId, getControlIdRefetch }: { control: IControl; projectId: string, getControlIdRefetch: () => void }) {
    const createdByName = typeof control.createdBy === 'string' ? control.createdBy : control.createdBy.userName;
    const editable = control.status === 'OPEN';

    return (
        <div className="flex flex-col gap-4">
            {/* <div className="flex flex-wrap items-center gap-2">
                <Pill tone={TYPE_META[control.type].tone}>{TYPE_META[control.type].label}</Pill>
                <Pill tone={SEVERITY_TONE[control.severity]}>{control.severity}</Pill>
                <Pill tone={STATUS_TONE[control.status]}>{control.status}</Pill>
                {control.blocksWork && <Pill tone="danger">Blocks work</Pill>}
            </div> */}

            {/* <div className="flex flex-wrap items-center gap-2">
                <Pill tone={TYPE_META[control.type].tone}>{TYPE_META[control.type].label}</Pill>
                <Pill tone={SEVERITY_TONE[control.severity]} icon={<Gauge className="size-3" />}>
                    {control.severity} severity
                </Pill>
                <Pill
                    tone={STATUS_TONE[control.status]}
                    icon={control.status === 'OPEN' ? <CircleDot className="size-3" /> : <CheckCircle2 className="size-3" />}
                >
                    {control.status === 'OPEN' ? 'Open' : 'Closed'}
                </Pill>
                {control.blocksWork && (
                    <Pill tone="danger" icon={<Ban className="size-3" />}>
                        Blocks work
                    </Pill>
                )}
            </div> */}


            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <MetaTile
                    tone={TYPE_META[control.type].tone}
                    icon={<ClipboardList className="size-3.5" />}
                    label="Type"
                    value={TYPE_META[control.type].label}
                />
                <MetaTile
                    tone={SEVERITY_TONE[control.severity]}
                    icon={<Gauge className="size-3.5" />}
                    label="Severity"
                    value={control.severity}
                />
                <MetaTile
                    tone={STATUS_TONE[control.status]}
                    icon={control.status === 'OPEN' ? <CircleDot className="size-3.5" /> : <CheckCircle2 className="size-3.5" />}
                    label="Status"
                    value={control.status === 'OPEN' ? 'Open' : 'Closed'}
                />
                {control.blocksWork && (
                    <MetaTile tone="danger" icon={<Ban className="size-3.5" />} label="Impact" value="Blocks work" />
                )}
            </div>


            <dl className="flex flex-col gap-3">
                <DetailRow label="Description">{control.description}</DetailRow>
                <div className="grid grid-cols-3 gap-2">
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-hover px-2.5 py-2">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Milestone className="size-3.5" />
                        </span>
                        <div className="flex min-w-0 flex-col">
                            <dt className="text-[10px] font-medium uppercase tracking-wide text-muted">Gate</dt>
                            <dd className="truncate font-mono text-xs font-semibold text-heading">{control.affectedFromGateId}</dd>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-hover px-2.5 py-2">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <User className="size-3.5" />
                        </span>
                        <div className="flex min-w-0 flex-col">
                            <dt className="text-[10px] font-medium uppercase tracking-wide text-muted">Raised by</dt>
                            <dd className="truncate text-xs font-semibold text-heading">{createdByName}</dd>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-surface-hover px-2.5 py-2">
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Clock className="size-3.5" />
                        </span>
                        <div className="flex min-w-0 flex-col">
                            <dt className="text-[10px] font-medium uppercase tracking-wide text-muted">Raised at</dt>
                            <dd className="truncate text-xs font-semibold text-heading">{formatDateTime(control.createdAt)}</dd>

                        </div>
                    </div>
                </div>
            </dl>

            {control.status === 'CLOSED' && control.closure && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Closure</p>
                    <p className="mt-1 text-sm text-body">{control.resolution}</p>
                    <p className="mt-2 text-xs text-muted">
                        {control.closure.actorName} · {control.closure.actorRole} · {control.closure.actorReg}
                        <br />
                        {formatDateTime(control.closure.closedAt)}
                    </p>
                </div>
            )}

            <ControlEvidence control={control} projectId={projectId} editable={editable} getControlIdRefetch={getControlIdRefetch} />

            {editable && <CloseControlForm control={control} projectId={projectId} />}
        </div>
    );
}

// ============================================================================
// Main page
// ============================================================================

const Control = () => {

    const { projectId } = useParams() as { projectId: string };
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const [type, setType] = useState('');
    const [severity, setSeverity] = useState(''); // client-side only — backend has no severity filter yet
    const [showMobileFilters, setShowMobileFilters] = useState(false);

    const debouncedSearch = useDebouncedValue(search);

    const [page, setPage] = useState(1);
    const [items, setItems] = useState<IControl[]>([]);

    const { data, isLoading, isFetching, isError, error } = useGetControls(projectId, {
        page,
        limit: PAGE_LIMIT,
        search: debouncedSearch || undefined,
        status: (status || undefined) as ControlStatus | undefined,
        type: (type || undefined) as ControlType | undefined,
    });

    // Server-side filters changed — start over from page 1.
    useEffect(() => {
        setPage(1);
        setItems([]);
    }, [debouncedSearch, status, type]);

    // New page arrived — append (or replace, if it's page 1).
    useEffect(() => {
        if (!data) return;
        setItems((prev) => (data.page === 1 ? data.controls : [...prev, ...data.controls]));
    }, [data]);

    const visibleItems = useMemo(
        () => (severity ? items.filter((c) => c.severity === severity) : items),
        [items, severity]
    );

    const hasMore = !!data && data.page * data.limit < data.total;

    const sentinelRef = useRef<HTMLTableRowElement>(null);
    useEffect(() => {
        const node = sentinelRef.current;
        if (!node || !hasMore || isFetching) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) setPage((p) => p + 1);
            },
            { rootMargin: '250px' }
        );
        observer.observe(node);
        return () => observer.disconnect();
    }, [hasMore, isFetching]);

    const [searchParams, setSearchParams] = useSearchParams();

    // const [selectedId, setSelectedId] = useState<string | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(searchParams.get('controlId'));
    const detail = useGetControlById(projectId, selectedId ?? undefined);
    const selectedType = detail.data?.control.type;
    const getControlIdRefetch = detail.refetch

    const clearFilters = () => {
        setSearch('');
        setStatus('');
        setType('');
        setSeverity('');
    };

    return (
        <div className="flex flex-col gap-4">
            <PageHeader
                id="controls-heading"
                icon={ClipboardList}
                title="Controls"
                description="STOP-WORK, Change, NCR and RFI records raised against this project's lifecycle gates."
            />

            <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<SlidersHorizontal className="size-3.5" />}
                onClick={() => setShowMobileFilters((p) => !p)}
                className="w-full lg:hidden"
            >
                {showMobileFilters ? 'Hide filters' : 'Show filters'}
            </Button>

            <div className="grid gap-4 lg:grid-cols-10">
                {/* Filters — ~30% on desktop, collapsible on mobile */}
                <aside
                    className={cn(
                        'flex-col gap-4 rounded-xl border border-border bg-surface p-4 shadow-sm lg:col-span-3 lg:flex',
                        showMobileFilters ? 'flex' : 'hidden'
                    )}
                >
                    <div className="flex items-center gap-2">
                        <FilterIcon className="size-4 text-muted" />
                        <h2 className="text-sm font-semibold text-heading">Advanced Filters</h2>
                    </div>
                    <hr className="border-border" />

                    <div className="flex flex-col gap-1.5">
                        <Label className="text-xs font-medium">Search</Label>
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
                            <input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Description…"
                                className={cn(
                                    'w-full rounded-md border border-border bg-surface py-2 pl-9 pr-3 text-sm text-body outline-none transition-colors',
                                    'placeholder:text-muted focus:border-primary'
                                )}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label className="text-xs font-medium">Status</Label>
                        <SearchSelect options={STATUS_OPTIONS} value={status} onChange={(opt) => setStatus(String(opt.value))} placeholder="All Statuses" />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label className="text-xs font-medium">Control Type</Label>
                        <SearchSelect options={TYPE_OPTIONS} value={type} onChange={(opt) => setType(String(opt.value))} placeholder="All Types" />
                    </div>

                    <div className="flex flex-col gap-1.5">
                        <Label className="text-xs font-medium">Severity</Label>
                        <SearchSelect options={SEVERITY_OPTIONS} value={severity} onChange={(opt) => setSeverity(String(opt.value))} placeholder="All Severities" />
                    </div>

                    <Button type="button" variant="outline" size="sm" onClick={clearFilters} className="mt-1 w-full">
                        Clear Filters
                    </Button>
                </aside>

                {/* Table — ~70% */}
                <section className="lg:col-span-7">
                    {isError ? (
                        <Notice tone="danger" title="Unable to load controls">
                            <span>{error?.message ?? 'Something went wrong'}</span>
                        </Notice>
                    ) : (
                        <TableContainer ariaLabel="Project controls" caption="List of STOP-WORK, change, NCR and RFI controls">
                            <THead>
                                <tr>
                                    <Th>S.No</Th>
                                    <Th>Type</Th>
                                    <Th>Severity</Th>
                                    <Th>Gate</Th>
                                    <Th>Status</Th>
                                    <Th>Raised</Th>
                                    <Th className="text-right">Actions</Th>
                                </tr>
                            </THead>
                            <TBody>
                                {isLoading && items.length === 0 ? (
                                    Array.from({ length: 5 }).map((_, i) => (
                                        <tr key={i}>
                                            <Td colSpan={7}>
                                                <Skeleton className="h-5 w-full" />
                                            </Td>
                                        </tr>
                                    ))
                                ) : visibleItems.length === 0 ? (
                                    <tr>
                                        <Td colSpan={7} className="text-center text-muted">
                                            No controls match these filters.
                                        </Td>
                                    </tr>
                                ) : (
                                    visibleItems.map((c, idx) => (
                                        <Tr key={c._id} onClick={() => setSelectedId(c._id)} ariaLabel={`View control: ${c.description}`}>
                                            <Td>{idx + 1}</Td>
                                            <Td>
                                                <Pill tone={TYPE_META[c.type].tone}>{TYPE_META[c.type].label}</Pill>
                                            </Td>
                                            <Td>
                                                <Pill tone={SEVERITY_TONE[c.severity]}>{c.severity}</Pill>
                                            </Td>
                                            <Td>
                                                <span className="font-mono text-xs">{c.affectedFromGateId}</span>
                                            </Td>
                                            <Td>
                                                <Pill tone={STATUS_TONE[c.status]}>{c.status}</Pill>
                                            </Td>
                                            <Td className="text-xs text-muted">{formatDateTime(c.createdAt)}</Td>
                                            <Td className="text-right">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    leftIcon={<Eye className="size-3.5" />}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedId(c._id);
                                                    }}
                                                >
                                                    View
                                                </Button>
                                            </Td>
                                        </Tr>
                                    ))
                                )}
                                {hasMore && (
                                    <tr ref={sentinelRef}>
                                        <Td colSpan={7} className="text-center text-xs text-muted">
                                            {isFetching ? 'Loading more…' : ''}
                                        </Td>
                                    </tr>
                                )}
                            </TBody>
                        </TableContainer>
                    )}
                </section>
            </div>

            <SideModal
                isOpen={!!selectedId}
                // onClose={() => setSelectedId(null)}
                onClose={() => {
                    setSelectedId(null);
                    if (searchParams.has('controlId')) {
                        searchParams.delete('controlId');
                        setSearchParams(searchParams, { replace: true });
                    }
                }}
                title={selectedType ? TYPE_META[selectedType].label : 'Control'}
            >
                {detail.isLoading ? (
                    <div className="flex flex-col gap-3">
                        <Skeleton className="h-5 w-2/3" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-5 w-1/2" />
                    </div>
                ) : detail.isError ? (
                    <Notice tone="danger" title="Unable to load this control">
                        <span>{detail.error?.message ?? 'Something went wrong'}</span>
                    </Notice>
                ) : detail.data?.control ? (
                    <ControlDetail control={detail.data.control} getControlIdRefetch={getControlIdRefetch} projectId={projectId} />
                ) : null}
            </SideModal>
        </div>
    );
};

export default Control;