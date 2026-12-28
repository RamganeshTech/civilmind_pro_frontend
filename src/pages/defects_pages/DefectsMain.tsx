// // pages/defects/DefectMain.tsx
// //
// // Defect register: project picker -> filterable list -> detail side panel
// // (full lifecycle timeline + proof gallery) -> raise-defect side panel.
// //
// // NOTE ON IMPORT PATHS
// // ---------------------------------------------------------------------------
// // This file was written outside your repo, so the import paths below are my
// // best guess based on the files you pasted (useAuthData is imported from
// // "../../hooks/useAuthData" in your defect hooks file, SideModal lives at
// // "components/ui/SideModal.tsx", etc). Adjust the paths in this block to
// // match where things actually live in your project — nothing else needs to
// // change.
// // ---------------------------------------------------------------------------
// import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
// import {
//     AlertTriangle,
//     Calendar,
//     Download,
//     FileText,
//     History,
//     Loader2,
//     MapPin,
//     Plus,
//     RotateCcw,
//     Search,
//     Trash2,
//     User,
//     Video,
//     X,
// } from "lucide-react";

// import { cn } from "../../lib/cn";
// import { useAuthData } from "../../hooks/useAuthData";

// import {
//     useGetDefects,
//     useGetInactiveDefects,
//     useGetDefectById,
//     useCreateDefect,
//     useUpdateDefectDetails,
//     useUpdateDefectStatus,
//     useUpdateDefectMedia,
//     useSoftDeleteDefect,
//     useRecoverDefect,
//     type IDefect,
//     type IDefectProof,
//     type IDefectHistoryEntry,
//     type DefectSeverity,
//     type DefectStatus,
//     type DefectPhotoStage,
//     type DefectHistoryColor,
//     type ICreateDefectInput,
//     type IUpdateDefectDetailsInput,
//     type IDefectMutationResult,
//     type IDefectsListResult,
// } from "../../api_service/defect_api/defectApi";
// import { SearchSelect, type SelectOption } from "../../components/ui/SearchSelect";
// import { Label } from "../../components/ui/Label";
// import { ImageGallery } from "../../components/shared/ImageGallery";
// import { Button } from "../../components/ui/Button";
// import { toast } from "../../components/ui/toast/Toast";
// import { SideModal } from "../../components/ui/SideModal";
// import { Input } from "../../components/ui/Input";
// import { useGetProjectsDropdown } from "../../api_service/project_api/projectApi";

// // =============================================================================
// // Small local types / constants
// // =============================================================================

// interface IProjectDropdownItem {
//     _id: string;
//     projectName: string;
//     projectCode: string;
// }

// const SEVERITY_OPTIONS: SelectOption[] = [
//     { label: "Critical", value: "Critical" },
//     { label: "Major", value: "Major" },
//     { label: "Minor", value: "Minor" },
// ];

// const STAGE_OPTIONS: SelectOption[] = [
//     { label: "Foundation", value: "Foundation" },
//     { label: "Plinth", value: "Plinth" },
//     { label: "Ground Floor", value: "Ground Floor" },
//     { label: "First Floor", value: "First Floor" },
//     { label: "Terrace", value: "Terrace" },
//     { label: "Plastering", value: "Plastering" },
//     { label: "Flooring", value: "Flooring" },
//     { label: "Electrical", value: "Electrical" },
//     { label: "Plumbing", value: "Plumbing" },
//     { label: "Finishing", value: "Finishing" },
// ];


// const STATUS_FILTERS: { label: string; value: DefectStatus | "all" }[] = [
//     { label: "All", value: "all" },
//     { label: "Open", value: "open" },
//     { label: "In Progress", value: "inprogress" },
//     { label: "Rectified", value: "rectified" },
//     { label: "Closed", value: "closed" },
// ];

// const STATUS_ORDER: DefectStatus[] = ["open", "inprogress", "rectified", "closed"];
// const STATUS_LABELS: Record<DefectStatus, string> = {
//     open: "Open",
//     inprogress: "In Progress",
//     rectified: "Rectified",
//     closed: "Closed",
// };
// const STATUS_BADGE_STYLES: Record<DefectStatus, string> = {
//     open: "bg-red-500/10 text-red-600 border-red-500/20",
//     inprogress: "bg-amber-500/10 text-amber-600 border-amber-500/20",
//     rectified: "bg-purple-500/10 text-purple-600 border-purple-500/20",
//     closed: "bg-green-500/10 text-green-600 border-green-500/20",
// };
// const SEVERITY_BADGE_STYLES: Record<DefectSeverity, string> = {
//     Critical: "bg-red-500/10 text-red-600 border-red-500/20",
//     Major: "bg-amber-500/10 text-amber-600 border-amber-500/20",
//     Minor: "bg-blue-500/10 text-blue-600 border-blue-500/20",
// };
// const HISTORY_DOT_STYLES: Record<DefectHistoryColor, string> = {
//     red: "bg-red-500 ring-red-500/15",
//     amber: "bg-amber-500 ring-amber-500/15",
//     purple: "bg-purple-500 ring-purple-500/15",
//     green: "bg-green-500 ring-green-500/15",
// };

// const WRITE_ROLES = ["owner", "admin", "cto", "staff"];
// const DELETE_ROLES = ["owner", "admin", "cto", "staff"];

// // =============================================================================
// // Helpers — the hooks' return types are typed as "shape A | shape B" because
// // the controller payload isn't nailed down yet, so unwrap defensively.
// // =============================================================================

// function unwrapDefect(raw: IDefectMutationResult | IDefect | undefined): IDefect | undefined {
//     if (!raw) return undefined;
//     return (raw as IDefectMutationResult).defect ?? (raw as IDefect);
// }

// function unwrapDefectList(raw: IDefectsListResult | IDefect[] | undefined): IDefect[] {
//     if (!raw) return [];
//     return Array.isArray(raw) ? raw : raw.defects ?? [];
// }

// function formatDate(value: string | Date | null | undefined): string {
//     if (!value) return "—";
//     const d = new Date(value);
//     if (Number.isNaN(d.getTime())) return "—";
//     return d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
// }

// function formatDateTime(value: string | Date | null | undefined): string {
//     if (!value) return "—";
//     const d = new Date(value);
//     if (Number.isNaN(d.getTime())) return "—";
//     return d.toLocaleString(undefined, {
//         day: "2-digit",
//         month: "short",
//         year: "numeric",
//         hour: "2-digit",
//         minute: "2-digit",
//     });
// }

// function isOverdue(defect: IDefect): boolean {
//     if (defect.status === "closed") return false;
//     const due = new Date(defect.dueDate);
//     if (Number.isNaN(due.getTime())) return false;
//     return due.getTime() < Date.now();
// }

// // =============================================================================
// // Shared bits of UI
// // =============================================================================

// function SeverityBadge({ severity }: { severity: DefectSeverity }) {
//     return (
//         <span
//             className={cn(
//                 "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
//                 SEVERITY_BADGE_STYLES[severity]
//             )}
//         >
//             {severity}
//         </span>
//     );
// }

// function StatusBadge({ status }: { status: DefectStatus }) {
//     return (
//         <span
//             className={cn(
//                 "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
//                 STATUS_BADGE_STYLES[status]
//             )}
//         >
//             {STATUS_LABELS[status]}
//         </span>
//     );
// }

// /** Compact 4-step progress indicator derived from the defect's current status. */
// function DefectStageStepper({ status }: { status: DefectStatus }) {
//     const currentIndex = STATUS_ORDER.indexOf(status);
//     return (
//         <div className="flex items-center">
//             {STATUS_ORDER.map((step, i) => {
//                 const done = i <= currentIndex;
//                 const isLast = i === STATUS_ORDER.length - 1;
//                 return (
//                     <div key={step} className={cn("flex items-center", !isLast && "flex-1")}>
//                         <div className="flex flex-col items-center gap-1">
//                             <div
//                                 className={cn(
//                                     "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
//                                     done ? "bg-primary text-white" : "bg-surface-hover text-muted border border-border"
//                                 )}
//                             >
//                                 {i + 1}
//                             </div>
//                             <span className={cn("text-[10px] font-medium leading-none", done ? "text-heading" : "text-muted")}>
//                                 {STATUS_LABELS[step]}
//                             </span>
//                         </div>
//                         {!isLast && (
//                             <div className={cn("mx-1.5 mb-4 h-px flex-1", i < currentIndex ? "bg-primary" : "bg-border")} />
//                         )}
//                     </div>
//                 );
//             })}
//         </div>
//     );
// }

// /** Chronological, color-coded log of every lifecycle action on the defect. */
// function DefectTimeline({ history }: { history: IDefectHistoryEntry[] }) {
//     if (!history || history.length === 0) {
//         return <p className="text-xs text-muted">No activity recorded yet.</p>;
//     }

//     const sorted = [...history].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

//     return (
//         <ol className="flex flex-col">
//             {sorted.map((entry, idx) => {
//                 const isLast = idx === sorted.length - 1;
//                 return (
//                     <li key={entry._id ?? idx} className="relative flex gap-3 pb-4 last:pb-0">
//                         {!isLast && <span className="absolute left-[5px] top-3 h-full w-px bg-border" aria-hidden="true" />}
//                         <span
//                             className={cn("relative z-10 mt-1 size-[11px] shrink-0 rounded-full ring-4", HISTORY_DOT_STYLES[entry.color])}
//                             aria-hidden="true"
//                         />
//                         <div className="min-w-0 flex-1">
//                             <div className="flex flex-wrap items-baseline justify-between gap-x-2">
//                                 <p className="text-sm font-medium text-heading">{entry.action}</p>
//                                 <time className="shrink-0 text-[11px] text-muted">{formatDateTime(entry.date)}</time>
//                             </div>
//                             <p className="text-xs text-muted">{entry.by?.actorName ?? "System"}</p>
//                         </div>
//                     </li>
//                 );
//             })}
//         </ol>
//     );
// }

// /**
//  * Groups a stage's (before/after) proofs by file type.
//  * Images -> ImageGallery. PDFs -> custom row list. Videos -> count placeholder.
//  *
//  * TODO: wire up real per-proof deletion once a delete-defect-evidence hook
//  * exists on the backend/frontend. Until then `editable` only gates the
//  * upload control below this component, not deletion.
//  */
// function DefectMediaGroup({ title, proofs }: { title: string; proofs: IDefectProof[] }) {
//     const images = proofs.filter((p) => p.type === "image");
//     const pdfs = proofs.filter((p) => p.type === "pdf");
//     const videoCount = proofs.filter((p) => p.type === "video").length;
//     const others = proofs.filter((p) => !["image", "pdf", "video"].includes(p.type));

//     if (proofs.length === 0) {
//         return (
//             <div className="flex flex-col gap-1.5">
//                 <Label className="text-[11px] font-medium text-muted">{title}</Label>
//                 <p className="rounded-md border border-dashed border-border px-2.5 py-2 text-xs text-muted">
//                     No {title.toLowerCase()} yet.
//                 </p>
//             </div>
//         );
//     }

//     return (
//         <div className="flex flex-col gap-3">
//             {images.length > 0 && (
//                 <div className="flex flex-col gap-1.5">
//                     <Label className="text-[11px] font-medium text-muted">{title} — Images</Label>
//                     <ImageGallery images={images} heightClass="h-16 sm:h-20" widthClass="w-16 sm:w-20" />
//                 </div>
//             )}

//             {pdfs.length > 0 && (
//                 <div className="flex flex-col gap-1.5">
//                     <Label className="text-[11px] font-medium text-muted">{title} — Documents (PDF)</Label>
//                     <div className="flex flex-col gap-1.5">
//                         {pdfs.map((p) => (
//                             <div
//                                 key={p._id}
//                                 className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5"
//                             >
//                                 <div className="flex min-w-0 items-center gap-1.5">
//                                     <FileText className="size-4 shrink-0 text-danger" />
//                                     <p className="truncate text-xs font-medium text-heading">{p.originalName ?? "PDF Document"}</p>
//                                 </div>
//                                 <a href={p.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
//                                     <Button type="button" size="sm" variant="outline" leftIcon={<Download className="size-3.5" />} className="h-7 px-2 text-xs">
//                                         Open
//                                     </Button>
//                                 </a>
//                             </div>
//                         ))}
//                     </div>
//                 </div>
//             )}

//             {videoCount > 0 && (
//                 <div className="flex items-center gap-2 rounded-md border border-border px-2.5 py-2 text-xs text-muted">
//                     <Video className="size-4 shrink-0" />
//                     {`${videoCount} video(s) attached — viewer coming soon`}
//                 </div>
//             )}

//             {others.length > 0 && (
//                 <div className="flex flex-col gap-1.5">
//                     <Label className="text-[11px] font-medium text-muted">{title} — Other files</Label>
//                     <div className="flex flex-col gap-1.5">
//                         {others.map((p) => (
//                             <a
//                                 key={p._id}
//                                 href={p.url}
//                                 target="_blank"
//                                 rel="noopener noreferrer"
//                                 className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5 text-xs text-heading hover:bg-surface-hover"
//                             >
//                                 <span className="truncate">{p.originalName ?? "Attachment"}</span>
//                                 <Download className="size-3.5 shrink-0 text-muted" />
//                             </a>
//                         ))}
//                     </div>
//                 </div>
//             )}
//         </div>
//     );
// }

// // =============================================================================
// // Create Defect — side modal with a form
// // =============================================================================

// interface CreateDefectModalProps {
//     isOpen: boolean;
//     onClose: () => void;
//     projectId?: string;
// }

// interface CreateDefectFormState {
//     stage: string;
//     location: string;
//     description: string;
//     govtCode: string;
//     severity: DefectSeverity | "";
//     assignedToName: string;
//     dueDate: string;
// }

// const EMPTY_CREATE_FORM: CreateDefectFormState = {
//     stage: "",
//     location: "",
//     description: "",
//     govtCode: "",
//     severity: "",
//     assignedToName: "",
//     dueDate: "",
// };

// function CreateDefectModal({ isOpen, onClose, projectId }: CreateDefectModalProps) {
//     const createMutation = useCreateDefect(projectId);
//     const [form, setForm] = useState<CreateDefectFormState>(EMPTY_CREATE_FORM);
//     const [files, setFiles] = useState<File[]>([]);

//     const resetAndClose = () => {
//         setForm(EMPTY_CREATE_FORM);
//         setFiles([]);
//         onClose();
//     };

//     const handleFilesPicked = (e: ChangeEvent<HTMLInputElement>) => {
//         if (!e.target.files) return;
//         setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
//         e.target.value = "";
//     };

//     const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
//         e.preventDefault();
//         if (!projectId) {
//             toast.error("Select a project first");
//             return;
//         }
//         if (!form.severity) {
//             toast.error("Severity is required");
//             return;
//         }
//         if (!form.assignedToName.trim()) {
//             toast.error("Assigned to is required");
//             return;
//         }

//         const payload: ICreateDefectInput = {
//             stage: form.stage || undefined,
//             location: form.location || undefined,
//             description: form.description || undefined,
//             govtCode: form.govtCode || undefined,
//             severity: form.severity,
//             assignedToName: form.assignedToName.trim(),
//             dueDate: form.dueDate || undefined,
//             files,
//         };

//         try {
//             await createMutation.mutateAsync(payload);
//             toast.success("Defect raised successfully");
//             resetAndClose();
//         } catch (err: any) {
//             toast.error(err.message || "Failed to raise defect");
//         }
//     };

//     return (
//         <SideModal isOpen={isOpen} onClose={resetAndClose} title="Raise Defect">
//             <form onSubmit={handleSubmit} className="flex h-full flex-col gap-4">
//                 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
//                     <div className="flex flex-col gap-1.5">
//                         <Label>Stage</Label>
//                         <SearchSelect
//                             options={STAGE_OPTIONS}
//                             value={form.stage || null}
//                             onChange={(opt) => setForm((f) => ({ ...f, stage: String(opt.value) }))}
//                             onClear={() => setForm((f) => ({ ...f, stage: "" }))}
//                             placeholder="Select stage"
//                         />
//                     </div>
//                     <div className="flex flex-col gap-1.5">
//                         <Label>Location</Label>
//                         <Input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="e.g. Block B, Floor 3" />
//                     </div>
//                 </div>

//                 <div className="flex flex-col gap-1.5">
//                     <Label required>Severity</Label>
//                     <SearchSelect
//                         options={SEVERITY_OPTIONS}
//                         value={form.severity || null}
//                         onChange={(opt) => setForm((f) => ({ ...f, severity: opt.value as DefectSeverity }))}
//                         placeholder="Select severity"
//                         isClearable={false}
//                     />
//                 </div>

//                 <div className="flex flex-col gap-1.5">
//                     <Label>Description</Label>
//                     <textarea
//                         value={form.description}
//                         onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
//                         rows={3}
//                         placeholder="What's wrong, and where exactly"
//                         className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
//                     />
//                 </div>

//                 <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
//                     <div className="flex flex-col gap-1.5">
//                         <Label>Govt. code</Label>
//                         <Input value={form.govtCode} onChange={(e) => setForm((f) => ({ ...f, govtCode: e.target.value }))} placeholder="Optional reference code" />
//                     </div>
//                     <div className="flex flex-col gap-1.5">
//                         <Label>Due date</Label>
//                         <Input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} />
//                     </div>
//                 </div>

//                 <div className="flex flex-col gap-1.5">
//                     <Label required>Assigned to</Label>
//                     <Input
//                         value={form.assignedToName}
//                         onChange={(e) => setForm((f) => ({ ...f, assignedToName: e.target.value }))}
//                         placeholder="Name of the responsible person"
//                     />
//                 </div>

//                 <div className="flex flex-col gap-1.5">
//                     <Label>Before photos / documents</Label>
//                     <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border px-3 py-3 text-xs text-muted hover:bg-surface-hover">
//                         <Plus className="size-4" />
//                         Attach files
//                         <input type="file" multiple className="hidden" onChange={handleFilesPicked} accept="image/*,video/*,.pdf" />
//                     </label>
//                     {files.length > 0 && (
//                         <ul className="flex flex-col gap-1">
//                             {files.map((f, i) => (
//                                 <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-md border border-border px-2 py-1 text-xs text-body">
//                                     <span className="truncate">{f.name}</span>
//                                     <button type="button" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))} className="shrink-0 cursor-pointer text-muted hover:text-danger">
//                                         <X className="size-3.5" />
//                                     </button>
//                                 </li>
//                             ))}
//                         </ul>
//                     )}
//                 </div>

//                 <div className="mt-auto flex items-center justify-end gap-2 border-t border-border pt-3">
//                     <Button type="button" variant="outline" onClick={resetAndClose}>
//                         Cancel
//                     </Button>
//                     <Button type="submit" isLoading={createMutation.isPending}>
//                         Raise Defect
//                     </Button>
//                 </div>
//             </form>
//         </SideModal>
//     );
// }

// // =============================================================================
// // Defect Detail — side modal, fetched via useGetDefectById
// // =============================================================================

// interface DefectDetailModalProps {
//     isOpen: boolean;
//     onClose: () => void;
//     projectId?: string;
//     defectId?: string;
//     canWrite: boolean;
//     canDelete: boolean;
// }

// function DefectDetailModal({ isOpen, onClose, projectId, defectId, canWrite, canDelete }: DefectDetailModalProps) {
//     const { data, isLoading } = useGetDefectById(projectId, defectId);
//     const defect = unwrapDefect(data);

//     const updateStatusMutation = useUpdateDefectStatus(projectId);
//     const updateMediaMutation = useUpdateDefectMedia(projectId);
//     const softDeleteMutation = useSoftDeleteDefect(projectId);

//     const handleStatusChange = async (status: DefectStatus) => {
//         if (!defectId) return;
//         if (status === "closed" && (defect?.media.after.length ?? 0) === 0) {
//             toast.error("An after photo is required before this defect can be closed");
//             return;
//         }
//         try {
//             await updateStatusMutation.mutateAsync({ defectId, status });
//             toast.success(`Defect marked as ${STATUS_LABELS[status]}`);
//         } catch (err: any) {
//             toast.error(err.message || "Failed to update status");
//         }
//     };

//     const handleUploadMedia = async (stage: DefectPhotoStage, e: ChangeEvent<HTMLInputElement>) => {
//         if (!defectId || !e.target.files || e.target.files.length === 0) return;
//         const files = Array.from(e.target.files);
//         e.target.value = "";
//         try {
//             await updateMediaMutation.mutateAsync({ defectId, payload: { mediaStage: stage, files } });
//             toast.success(`${stage === "before" ? "Before" : "After"} proof uploaded`);
//         } catch (err: any) {
//             toast.error(err.message || "Failed to upload proof");
//         }
//     };

//     const handleSoftDelete = async () => {
//         if (!defectId) return;
//         if (!window.confirm("Move this defect to the recycle bin?")) return;
//         try {
//             await softDeleteMutation.mutateAsync(defectId);
//             toast.success("Defect deleted");
//             onClose();
//         } catch (err: any) {
//             toast.error(err.message || "Failed to delete defect");
//         }
//     };

//     const nextStatus: DefectStatus | null = defect ? STATUS_ORDER[STATUS_ORDER.indexOf(defect.status) + 1] ?? null : null;

//     return (
//         <SideModal
//             isOpen={isOpen}
//             onClose={onClose}
//             title={defect ? defect.defectNo : "Defect"}
//             width="w-full sm:w-[480px] md:w-[560px]"
//             actions={
//                 defect && canDelete ? (
//                     <Button
//                         type="button"
//                         variant="outline"
//                         size="sm"
//                         className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
//                         leftIcon={<Trash2 className="size-3.5" />}
//                         isLoading={softDeleteMutation.isPending}
//                         onClick={() => void handleSoftDelete()}
//                     >
//                         Delete
//                     </Button>
//                 ) : undefined
//             }
//         >
//             {isLoading && (
//                 <div className="flex h-full items-center justify-center text-muted">
//                     <Loader2 className="size-5 animate-spin" />
//                 </div>
//             )}

//             {!isLoading && !defect && (
//                 <p className="text-sm text-muted">Defect not found.</p>
//             )}

//             {!isLoading && defect && (
//                 <div className="flex flex-col gap-5">
//                     {/* Header */}
//                     <div className="flex flex-col gap-2">
//                         <div className="flex flex-wrap items-center gap-2">
//                             <SeverityBadge severity={defect.severity} />
//                             <StatusBadge status={defect.status} />
//                             {isOverdue(defect) && (
//                                 <span className="inline-flex items-center gap-1 rounded-full border border-red-500/20 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-600">
//                                     <AlertTriangle className="size-3" /> Overdue
//                                 </span>
//                             )}
//                         </div>
//                         <DefectStageStepper status={defect.status} />
//                     </div>

//                     {/* Meta grid */}
//                     <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-md border border-border p-2.5 text-xs">
//                         <div className="flex items-center gap-1.5 text-muted">
//                             <MapPin className="size-3.5 shrink-0" /> Location
//                         </div>
//                         <div className="truncate text-heading">{defect.location ?? "—"}</div>

//                         <div className="flex items-center gap-1.5 text-muted">Stage</div>
//                         <div className="truncate text-heading">{defect.stage ?? "—"}</div>

//                         <div className="flex items-center gap-1.5 text-muted">Govt. code</div>
//                         <div className="truncate text-heading">{defect.govtCode ?? "—"}</div>

//                         <div className="flex items-center gap-1.5 text-muted">
//                             <User className="size-3.5 shrink-0" /> Assigned to
//                         </div>
//                         <div className="truncate text-heading">{defect.assignedTo?.name ?? "—"}</div>

//                         <div className="flex items-center gap-1.5 text-muted">
//                             <Calendar className="size-3.5 shrink-0" /> Due date
//                         </div>
//                         <div className={cn("truncate", isOverdue(defect) ? "font-medium text-danger" : "text-heading")}>
//                             {formatDate(defect.dueDate)}
//                         </div>

//                         <div className="flex items-center gap-1.5 text-muted">Raised on</div>
//                         <div className="truncate text-heading">{formatDate(defect.raisedOn)}</div>

//                         {defect.closedOn && (
//                             <>
//                                 <div className="flex items-center gap-1.5 text-muted">Closed on</div>
//                                 <div className="truncate text-heading">{formatDate(defect.closedOn)}</div>
//                             </>
//                         )}
//                     </div>

//                     {defect.description && (
//                         <div className="flex flex-col gap-1">
//                             <Label className="text-[11px] font-medium text-muted">Description</Label>
//                             <p className="text-sm leading-relaxed text-body">{defect.description}</p>
//                         </div>
//                     )}

//                     {/* Status actions */}
//                     {canWrite && defect.status !== "closed" && (
//                         <div className="flex flex-col gap-1.5">
//                             <Label className="text-[11px] font-medium text-muted">Move to next stage</Label>
//                             <div className="flex flex-wrap gap-2">
//                                 {nextStatus && (
//                                     <Button
//                                         type="button"
//                                         size="sm"
//                                         isLoading={updateStatusMutation.isPending}
//                                         onClick={() => void handleStatusChange(nextStatus)}
//                                     >
//                                         Mark as {STATUS_LABELS[nextStatus]}
//                                     </Button>
//                                 )}
//                                 {defect.status !== "open" && (
//                                     <Button
//                                         type="button"
//                                         size="sm"
//                                         variant="outline"
//                                         isLoading={updateStatusMutation.isPending}
//                                         onClick={() => void handleStatusChange("open")}
//                                     >
//                                         Reopen
//                                     </Button>
//                                 )}
//                             </div>
//                         </div>
//                     )}

//                     {/* Media */}
//                     <div className="flex flex-col gap-4 border-t border-border pt-4">
//                         <div className="flex flex-col gap-2">
//                             <div className="flex items-center justify-between">
//                                 <Label className="text-[11px] font-medium text-muted">Before proof</Label>
//                                 {canWrite && (
//                                     <label className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline">
//                                         <Plus className="size-3" /> Add
//                                         <input type="file" multiple className="hidden" accept="image/*,video/*,.pdf" onChange={(e) => void handleUploadMedia("before", e)} />
//                                     </label>
//                                 )}
//                             </div>
//                             <DefectMediaGroup title="Before" proofs={defect.media.before} />
//                         </div>

//                         <div className="flex flex-col gap-2">
//                             <div className="flex items-center justify-between">
//                                 <Label className="text-[11px] font-medium text-muted">After proof</Label>
//                                 {canWrite && (
//                                     <label className="flex cursor-pointer items-center gap-1 text-[11px] font-medium text-primary hover:underline">
//                                         <Plus className="size-3" /> Add
//                                         <input type="file" multiple className="hidden" accept="image/*,video/*,.pdf" onChange={(e) => void handleUploadMedia("after", e)} />
//                                     </label>
//                                 )}
//                             </div>
//                             <DefectMediaGroup title="After" proofs={defect.media.after} />
//                         </div>
//                     </div>

//                     {/* Timeline */}
//                     <div className="flex flex-col gap-2 border-t border-border pt-4">
//                         <Label className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
//                             <History className="size-3.5" /> Timeline
//                         </Label>
//                         <DefectTimeline history={defect.history} />
//                     </div>
//                 </div>
//             )}
//         </SideModal>
//     );
// }

// // =============================================================================
// // Main page
// // =============================================================================

// export default function DefectMain() {
//     const { currentRole } = useAuthData();
//     const canWrite = !!currentRole && WRITE_ROLES.includes(currentRole);
//     const canDelete = !!currentRole && DELETE_ROLES.includes(currentRole);

//     const [project, setProject] = useState<SelectOption | null>(null);
//     const projectId = project ? String(project.value) : undefined;

//     const [statusFilter, setStatusFilter] = useState<DefectStatus | "all">("all");
//     const [severityFilter, setSeverityFilter] = useState<DefectSeverity | "all">("all");
//     const [search, setSearch] = useState("");
//     const [showInactive, setShowInactive] = useState(false);

//     const [selectedDefectId, setSelectedDefectId] = useState<string | null>(null);
//     const [isCreateOpen, setIsCreateOpen] = useState(false);

//     const { data: projectsData, isLoading: isLoadingProjects } = useGetProjectsDropdown();
//     const projectOptions: SelectOption[] = useMemo(
//         () =>
//             ((projectsData?.projects ?? []) as IProjectDropdownItem[]).map((p) => ({
//                 label: `${p.projectName} (${p.projectCode})`,
//                 value: p._id,
//             })),
//         [projectsData]
//     );

//     const { data: defectsData, isLoading: isLoadingDefects, isFetching } = useGetDefects(projectId, {
//         status: statusFilter !== "all" ? statusFilter : undefined,
//         severity: severityFilter !== "all" ? severityFilter : undefined,
//     });
//     const { data: inactiveData, isLoading: isLoadingInactive } = useGetInactiveDefects(projectId);
//     const recoverMutation = useRecoverDefect(projectId);

//     const defects = useMemo(() => {
//         const list = unwrapDefectList(showInactive ? inactiveData : defectsData);
//         if (!search.trim()) return list;
//         const q = search.trim().toLowerCase();
//         return list.filter(
//             (d) =>
//                 d.defectNo?.toLowerCase().includes(q) ||
//                 d.location?.toLowerCase().includes(q) ||
//                 d.description?.toLowerCase().includes(q) ||
//                 d.assignedTo?.name?.toLowerCase().includes(q)
//         );
//     }, [defectsData, inactiveData, showInactive, search]);

//     const counts = useMemo(() => {
//         const base = unwrapDefectList(defectsData);
//         return {
//             open: base.filter((d) => d.status === "open").length,
//             inprogress: base.filter((d) => d.status === "inprogress").length,
//             rectified: base.filter((d) => d.status === "rectified").length,
//             closed: base.filter((d) => d.status === "closed").length,
//         };
//     }, [defectsData]);

//     const handleRecover = async (defectId: string) => {
//         try {
//             await recoverMutation.mutateAsync(defectId);
//             toast.success("Defect recovered");
//         } catch (err: any) {
//             toast.error(err.message || "Failed to recover defect");
//         }
//     };

//     return (
//         <div className="flex flex-col gap-4">
//             {/* Top bar */}
//             <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
//                 <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-end">
//                     <div className="w-full sm:w-64">
//                         <SearchSelect
//                             label="Project"
//                             options={projectOptions}
//                             value={project?.value ?? null}
//                             onChange={(opt) => {
//                                 setProject(opt);
//                                 setSelectedDefectId(null);
//                             }}
//                             onClear={() => setProject(null)}
//                             placeholder={isLoadingProjects ? "Loading projects..." : "Select a project"}
//                             disabled={isLoadingProjects}
//                             emptyMessage="No projects found"
//                         />
//                     </div>

//                     <div className="w-full sm:w-56">
//                         <Label className="text-[11px] font-medium text-muted">Search</Label>
//                         <div className="relative">
//                             <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
//                             <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Defect no., location..." className="pl-8" />
//                         </div>
//                     </div>
//                 </div>

//                 {canWrite && (
//                     <Button type="button" leftIcon={<Plus className="size-4" />} onClick={() => setIsCreateOpen(true)} disabled={!projectId}>
//                         Raise Defect
//                     </Button>
//                 )}
//             </div>

//             {!projectId && (
//                 <div className="rounded-md border border-dashed border-border px-4 py-10 text-center text-sm text-muted">
//                     Select a project above to view its defects.
//                 </div>
//             )}

//             {projectId && (
//                 <>
//                     {/* Stat row */}
//                     <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
//                         {(
//                             [
//                                 ["open", "Open"],
//                                 ["inprogress", "In Progress"],
//                                 ["rectified", "Rectified"],
//                                 ["closed", "Closed"],
//                             ] as [DefectStatus, string][]
//                         ).map(([key, label]) => (
//                             <button
//                                 key={key}
//                                 type="button"
//                                 onClick={() => setStatusFilter((prev) => (prev === key ? "all" : key))}
//                                 className={cn(
//                                     "flex flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left transition-colors",
//                                     statusFilter === key ? "border-primary bg-primary/5" : "border-border hover:bg-surface-hover"
//                                 )}
//                             >
//                                 <span className="text-lg font-semibold text-heading">{counts[key]}</span>
//                                 <span className="text-[11px] text-muted">{label}</span>
//                             </button>
//                         ))}
//                     </div>

//                     {/* Filters */}
//                     <div className="flex flex-wrap items-center gap-2">
//                         {STATUS_FILTERS.map((f) => (
//                             <button
//                                 key={f.value}
//                                 type="button"
//                                 onClick={() => setStatusFilter(f.value)}
//                                 className={cn(
//                                     "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
//                                     statusFilter === f.value ? "border-primary bg-primary text-white" : "border-border text-muted hover:bg-surface-hover"
//                                 )}
//                             >
//                                 {f.label}
//                             </button>
//                         ))}
//                         <span className="mx-1 h-4 w-px bg-border" />
//                         {(["all", "Critical", "Major", "Minor"] as const).map((s) => (
//                             <button
//                                 key={s}
//                                 type="button"
//                                 onClick={() => setSeverityFilter(s as DefectSeverity | "all")}
//                                 className={cn(
//                                     "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
//                                     severityFilter === s ? "border-primary bg-primary text-white" : "border-border text-muted hover:bg-surface-hover"
//                                 )}
//                             >
//                                 {s === "all" ? "All severities" : s}
//                             </button>
//                         ))}
//                         <span className="mx-1 h-4 w-px bg-border" />
//                         <button
//                             type="button"
//                             onClick={() => setShowInactive((v) => !v)}
//                             className={cn(
//                                 "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
//                                 showInactive ? "border-primary bg-primary text-white" : "border-border text-muted hover:bg-surface-hover"
//                             )}
//                         >
//                             Recycle bin
//                         </button>
//                     </div>

//                     {/* List */}
//                     {(isLoadingDefects || isLoadingInactive) && (
//                         <div className="flex items-center justify-center py-10 text-muted">
//                             <Loader2 className="size-5 animate-spin" />
//                         </div>
//                     )}

//                     {!isLoadingDefects && !isLoadingInactive && defects.length === 0 && (
//                         <div className="rounded-md border border-dashed border-border px-4 py-10 text-center text-sm text-muted">
//                             {showInactive ? "Recycle bin is empty." : "No defects match the current filters."}
//                         </div>
//                     )}

//                     {!isLoadingDefects && !isLoadingInactive && defects.length > 0 && (
//                         <>
//                             {/* Desktop table */}
//                             <div className="hidden overflow-hidden rounded-md border border-border sm:block">
//                                 <table className="w-full text-sm">
//                                     <thead>
//                                         <tr className="border-b border-border bg-surface-hover text-left text-[11px] uppercase tracking-wide text-muted">
//                                             <th className="px-3 py-2 font-medium">Defect No.</th>
//                                             <th className="px-3 py-2 font-medium">Location</th>
//                                             <th className="px-3 py-2 font-medium">Severity</th>
//                                             <th className="px-3 py-2 font-medium">Status</th>
//                                             <th className="px-3 py-2 font-medium">Assigned to</th>
//                                             <th className="px-3 py-2 font-medium">Due date</th>
//                                             {showInactive && <th className="px-3 py-2 font-medium text-right">Action</th>}
//                                         </tr>
//                                     </thead>
//                                     <tbody>
//                                         {defects.map((d) => (
//                                             <tr
//                                                 key={d._id}
//                                                 onClick={() => !showInactive && setSelectedDefectId(d._id)}
//                                                 className={cn("border-b border-border last:border-0", !showInactive && "cursor-pointer hover:bg-surface-hover")}
//                                             >
//                                                 <td className="px-3 py-2 font-medium text-heading">{d.defectNo}</td>
//                                                 <td className="max-w-[160px] truncate px-3 py-2 text-body">{d.location ?? "—"}</td>
//                                                 <td className="px-3 py-2">
//                                                     <SeverityBadge severity={d.severity} />
//                                                 </td>
//                                                 <td className="px-3 py-2">
//                                                     <StatusBadge status={d.status} />
//                                                 </td>
//                                                 <td className="px-3 py-2 text-body">{d.assignedTo?.name ?? "—"}</td>
//                                                 <td className={cn("px-3 py-2", isOverdue(d) ? "font-medium text-danger" : "text-body")}>{formatDate(d.dueDate)}</td>
//                                                 {showInactive && (
//                                                     <td className="px-3 py-2 text-right">
//                                                         <Button
//                                                             type="button"
//                                                             size="sm"
//                                                             variant="outline"
//                                                             leftIcon={<RotateCcw className="size-3.5" />}
//                                                             className="h-7 px-2 text-xs"
//                                                             isLoading={recoverMutation.isPending}
//                                                             onClick={(e) => {
//                                                                 e.stopPropagation();
//                                                                 void handleRecover(d._id);
//                                                             }}
//                                                         >
//                                                             Recover
//                                                         </Button>
//                                                     </td>
//                                                 )}
//                                             </tr>
//                                         ))}
//                                     </tbody>
//                                 </table>
//                             </div>

//                             {/* Mobile cards */}
//                             <div className="flex flex-col gap-2 sm:hidden">
//                                 {defects.map((d) => (
//                                     <div
//                                         key={d._id}
//                                         onClick={() => !showInactive && setSelectedDefectId(d._id)}
//                                         className={cn("flex flex-col gap-1.5 rounded-md border border-border p-3", !showInactive && "active:bg-surface-hover")}
//                                     >
//                                         <div className="flex items-center justify-between gap-2">
//                                             <span className="text-sm font-medium text-heading">{d.defectNo}</span>
//                                             <StatusBadge status={d.status} />
//                                         </div>
//                                         <p className="truncate text-xs text-body">{d.location ?? "—"}</p>
//                                         <div className="flex items-center justify-between gap-2">
//                                             <SeverityBadge severity={d.severity} />
//                                             <span className={cn("text-[11px]", isOverdue(d) ? "font-medium text-danger" : "text-muted")}>
//                                                 Due {formatDate(d.dueDate)}
//                                             </span>
//                                         </div>
//                                         {showInactive && (
//                                             <Button
//                                                 type="button"
//                                                 size="sm"
//                                                 variant="outline"
//                                                 leftIcon={<RotateCcw className="size-3.5" />}
//                                                 className="mt-1 h-7 self-start px-2 text-xs"
//                                                 isLoading={recoverMutation.isPending}
//                                                 onClick={(e) => {
//                                                     e.stopPropagation();
//                                                     void handleRecover(d._id);
//                                                 }}
//                                             >
//                                                 Recover
//                                             </Button>
//                                         )}
//                                     </div>
//                                 ))}
//                             </div>
//                         </>
//                     )}
//                     {isFetching && !isLoadingDefects && <p className="text-right text-[11px] text-muted">Refreshing…</p>}
//                 </>
//             )}

//             <CreateDefectModal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} projectId={projectId} />

//             <DefectDetailModal
//                 isOpen={!!selectedDefectId}
//                 onClose={() => setSelectedDefectId(null)}
//                 projectId={projectId}
//                 defectId={selectedDefectId ?? undefined}
//                 canWrite={canWrite}
//                 canDelete={canDelete}
//             />
//         </div>
//     );
// }


// pages/defects/DefectMain.tsx
//
// Defect register: project-scoped (or fallback picker) -> filterable list ->
// detail side panel (edit details, status flow, media proofs, timeline, soft delete)
// -> raise-defect side panel -> recycle bin (recover & permanent hard delete).
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
    AlertTriangle,
    BarChart3,
    Calendar,
    Download,
    FileText,
    Filter as FilterIcon,
    History,
    MapPin,
    Pencil,
    Plus,
    RotateCcw,
    Search,
    SlidersHorizontal,
    Trash2,
    Upload,
    User,
    Video,
    X,
} from "lucide-react";

import { cn } from "../../lib/cn";
import { useAuthData } from "../../hooks/useAuthData";
import { useGetAllUsersDropDown, type UserData } from "../../api_service/auth_api/authApi";

import {
    useGetDefects,
    useGetInactiveDefects,
    useGetDefectById,
    useCreateDefect,
    useUpdateDefectDetails,
    useUpdateDefectStatus,
    useUpdateDefectMedia,
    useDeleteDefectMedia,
    useSoftDeleteDefect,
    useRecoverDefect,
    useHardDeleteDefect,
    type IDefect,
    type IDefectProof,
    type IDefectHistoryEntry,
    type DefectSeverity,
    type DefectStatus,
    type DefectPhotoStage,
    type DefectHistoryColor,
    type ICreateDefectInput,
    type IUpdateDefectDetailsInput,
    type IDefectMutationResult,
    type IDefectsListResult,
} from "../../api_service/defect_api/defectApi";
import { SearchSelect, type SelectOption } from "../../components/ui/SearchSelect";
import { Label } from "../../components/ui/Label";
import { ImageGallery, type IFileUpload } from "../../components/shared/ImageGallery";
import { Button } from "../../components/ui/Button";
import { toast } from "../../components/ui/toast/Toast";
import { SideModal } from "../../components/ui/SideModal";
import { Input } from "../../components/ui/Input";
import { PageHeader } from "../../components/ui/PageHeader";
import { TableContainer, THead, Th, TBody, Tr, Td } from "../../components/ui/Table";
import { Notice } from "../../components/ui/Notice";
import { Skeleton } from "../../components/ui/Skeleton";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { useGetProjectsDropdown } from "../../api_service/project_api/projectApi";


// =============================================================================
// Small local types / constants
// =============================================================================

interface IProjectDropdownItem {
  _id: string;
  projectName: string;
  projectCode: string;
}

const SEVERITY_OPTIONS: SelectOption[] = [
  { label: "Critical", value: "Critical" },
  { label: "Major", value: "Major" },
  { label: "Minor", value: "Minor" },
];

const SEVERITY_FILTER_OPTIONS: SelectOption[] = [
  { label: "All Severities", value: "all" },
  ...SEVERITY_OPTIONS,
];

const DUE_STATUS_OPTIONS: SelectOption[] = [
  { label: "All Due Dates", value: "all" },
  { label: "Overdue Only", value: "overdue" },
  { label: "On Track", value: "ontrack" },
];

const PROOF_FILTER_OPTIONS: SelectOption[] = [
  { label: "All Proofs", value: "all" },
  { label: "Has Before Proof", value: "has_before" },
  { label: "Has After Proof", value: "has_after" },
  { label: "Missing After Proof", value: "missing_after" },
];

type DueFilterValue = "all" | "overdue" | "ontrack";
type ProofFilterValue = "all" | "has_before" | "has_after" | "missing_after";

const STATUS_FILTERS: { label: string; value: DefectStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Open", value: "open" },
  { label: "In Progress", value: "inprogress" },
  { label: "Rectified", value: "rectified" },
  { label: "Closed", value: "closed" },
];

const STATUS_ORDER: DefectStatus[] = ["open", "inprogress", "rectified", "closed"];
const STATUS_LABELS: Record<DefectStatus, string> = {
  open: "Open",
  inprogress: "In Progress",
  rectified: "Rectified",
  closed: "Closed",
};
const STATUS_BADGE_STYLES: Record<DefectStatus, string> = {
  open: "bg-red-500/10 text-red-600 border-red-500/20",
  inprogress: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  rectified: "bg-purple-500/10 text-purple-600 border-purple-500/20",
  closed: "bg-green-500/10 text-green-600 border-green-500/20",
};
const SEVERITY_BADGE_STYLES: Record<DefectSeverity, string> = {
  Critical: "bg-red-500/10 text-red-600 border-red-500/20",
  Major: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  Minor: "bg-blue-500/10 text-blue-600 border-blue-500/20",
};
const HISTORY_DOT_STYLES: Record<DefectHistoryColor, string> = {
  red: "bg-red-500 ring-red-500/15",
  amber: "bg-amber-500 ring-amber-500/15",
  purple: "bg-purple-500 ring-purple-500/15",
  green: "bg-green-500 ring-green-500/15",
};

const WRITE_ROLES = ["owner", "admin", "cto", "staff"];
const DELETE_ROLES = ["owner", "admin", "cto", "staff"];
const MAX_UPLOAD_FILES = 20;

function toDateInputValue(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function getAssignedUserId(userId: IDefect["assignedTo"]["userId"]): string | undefined {
  if (!userId) return undefined;
  return typeof userId === "string" ? userId : userId._id;
}

// =============================================================================
// Helpers — the hooks' return types are typed as "shape A | shape B" because
// the controller payload isn't nailed down yet, so unwrap defensively.
// =============================================================================

function unwrapDefect(raw: IDefectMutationResult | IDefect | undefined): IDefect | undefined {
  if (!raw) return undefined;
  return (raw as IDefectMutationResult).defect ?? (raw as IDefect);
}

function unwrapDefectList(raw: IDefectsListResult | IDefect[] | undefined): IDefect[] {
  if (!raw) return [];
  return Array.isArray(raw) ? raw : raw.defects ?? [];
}

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function isOverdue(defect: IDefect): boolean {
  if (defect.status === "closed") return false;
  const due = new Date(defect.dueDate);
  if (Number.isNaN(due.getTime())) return false;
  return due.getTime() < Date.now();
}

// =============================================================================
// Shared bits of UI
// =============================================================================

function SeverityBadge({ severity }: { severity: DefectSeverity }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        SEVERITY_BADGE_STYLES[severity]
      )}
    >
      {severity}
    </span>
  );
}

function StatusBadge({ status }: { status: DefectStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        STATUS_BADGE_STYLES[status]
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}

/** Compact 4-step progress indicator derived from the defect's current status. */
function DefectStageStepper({ status }: { status: DefectStatus }) {
  const currentIndex = STATUS_ORDER.indexOf(status);
  return (
    <div className="flex items-center">
      {STATUS_ORDER.map((step, i) => {
        const done = i <= currentIndex;
        const isLast = i === STATUS_ORDER.length - 1;
        return (
          <div key={step} className={cn("flex items-center", !isLast && "flex-1")}>
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold",
                  done ? "bg-primary text-white" : "bg-surface-hover text-muted border border-border"
                )}
              >
                {i + 1}
              </div>
              <span className={cn("text-[10px] font-medium leading-none", done ? "text-heading" : "text-muted")}>
                {STATUS_LABELS[step]}
              </span>
            </div>
            {!isLast && (
              <div className={cn("mx-1.5 mb-4 h-px flex-1", i < currentIndex ? "bg-primary" : "bg-border")} />
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Chronological, color-coded log of every lifecycle action on the defect. */
function DefectTimeline({ history }: { history: IDefectHistoryEntry[] }) {
  if (!history || history.length === 0) {
    return <p className="text-xs text-muted">No activity recorded yet.</p>;
  }

  const sorted = [...history].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  return (
    <ol className="flex flex-col">
      {sorted.map((entry, idx) => {
        const isLast = idx === sorted.length - 1;
        return (
          <li key={entry._id ?? idx} className="relative flex gap-3 pb-4 last:pb-0">
            {!isLast && <span className="absolute left-[5px] top-3 h-full w-px bg-border" aria-hidden="true" />}
            <span
              className={cn("relative z-10 mt-1 size-[11px] shrink-0 rounded-full ring-4", HISTORY_DOT_STYLES[entry.color])}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                <p className="text-sm font-medium text-heading">{entry.action}</p>
                <time className="shrink-0 text-[11px] text-muted">{formatDateTime(entry.date)}</time>
              </div>
              <p className="text-xs text-muted">{entry.by?.actorName ?? "System"}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Groups a stage's (before/after) proofs by file type with per-proof deletion.
 */
function DefectMediaGroup({
  title,
  proofs,
  canDelete = false,
  deletingKey = null,
  onDeleteProof,
}: {
  title: string;
  proofs: IDefectProof[];
  canDelete?: boolean;
  deletingKey?: string | null;
  onDeleteProof?: (key: string) => Promise<void>;
}) {
  // ImageGallery expects the narrower IFileUpload shape (type: "image" | "pdf" | "video",
  // no "other"), while IDefectProof.type is typed loosely as a string — so build
  // literal-typed objects for it instead of passing the filtered proofs straight through.
  const images: IFileUpload[] = proofs
    .filter((p) => p.type === "image")
    .map((p) => ({
      type: "image" as const,
      key: p.key,
      url: p.url,
      originalName: p.originalName,
      uploadedAt: p.uploadedAt,
    }));
  const pdfs = proofs.filter((p) => p.type === "pdf");
  const videos = proofs.filter((p) => p.type === "video");
  const others = proofs.filter((p) => !["image", "pdf", "video"].includes(p.type));

  if (proofs.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border px-2.5 py-2 text-xs text-muted">
        No {title.toLowerCase()} proof uploaded yet.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {images.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-[11px] font-medium text-muted">{title} — Images</Label>
            {canDelete && (
              <span className="text-[10px] text-muted">Click an image to preview or delete</span>
            )}
          </div>
          <ImageGallery
            images={images}
            handleDelete={
              canDelete && onDeleteProof
                ? async (img) => {
                    if (img.key) await onDeleteProof(img.key);
                  }
                : undefined
            }
            heightClass="h-16 sm:h-20"
            widthClass="w-16 sm:w-20"
          />
        </div>
      )}

      {pdfs.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-[11px] font-medium text-muted">{title} — Documents (PDF)</Label>
          <div className="flex flex-col gap-1.5">
            {pdfs.map((p) => (
              <div
                key={p._id ?? p.key}
                className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <FileText className="size-4 shrink-0 text-danger" />
                  <p className="truncate text-xs font-medium text-heading">{p.originalName ?? "PDF Document"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
                      <Button type="button" size="sm" variant="outline" leftIcon={<Download className="size-3.5" />} className="h-7 px-2 text-xs">
                        Open
                      </Button>
                    </a>
                  )}
                  {canDelete && p.key && onDeleteProof && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Trash2 className="size-3.5" />}
                      isLoading={deletingKey === p.key}
                      className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                      onClick={() => void onDeleteProof(p.key!)}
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

      {videos.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-[11px] font-medium text-muted">{title} — Videos</Label>
          <div className="flex flex-col gap-1.5">
            {videos.map((p) => (
              <div
                key={p._id ?? p.key}
                className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <Video className="size-4 shrink-0 text-muted" />
                  <p className="truncate text-xs font-medium text-heading">{p.originalName ?? "Video attachment"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
                      <Button type="button" size="sm" variant="outline" leftIcon={<Download className="size-3.5" />} className="h-7 px-2 text-xs">
                        Open
                      </Button>
                    </a>
                  )}
                  {canDelete && p.key && onDeleteProof && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Trash2 className="size-3.5" />}
                      isLoading={deletingKey === p.key}
                      className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                      onClick={() => void onDeleteProof(p.key!)}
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

      {others.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-[11px] font-medium text-muted">{title} — Other files</Label>
          <div className="flex flex-col gap-1.5">
            {others.map((p) => (
              <div
                key={p._id ?? p.key}
                className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5 text-xs text-heading"
              >
                <span className="truncate">{p.originalName ?? "Attachment"}</span>
                <div className="flex shrink-0 items-center gap-1.5">
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
                      <Button type="button" size="sm" variant="outline" leftIcon={<Download className="size-3.5" />} className="h-7 px-2 text-xs">
                        Open
                      </Button>
                    </a>
                  )}
                  {canDelete && p.key && onDeleteProof && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Trash2 className="size-3.5" />}
                      isLoading={deletingKey === p.key}
                      className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                      onClick={() => void onDeleteProof(p.key!)}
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
    </div>
  );
}

/** Drag-and-drop + Button upload control with built-in loading indicator. */
function DefectMediaDropzone({
  stage,
  isUploading,
  onUploadFiles,
}: {
  stage: DefectPhotoStage;
  isUploading: boolean;
  onUploadFiles: (stage: DefectPhotoStage, files: File[]) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || isUploading) return;
    void onUploadFiles(stage, Array.from(fileList));
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!isUploading) setIsDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        setIsDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={cn(
        "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-3 text-center transition-colors sm:flex-row sm:justify-between sm:text-left",
        isDragging ? "border-primary bg-primary/5" : "border-border bg-surface-hover/40"
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/*,video/*,.pdf"
        className="hidden"
        disabled={isUploading}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <p className="text-[11px] text-muted">
        {isDragging
          ? "Drop files here to upload"
          : `Drag & drop ${stage} proof here, or use the upload button (max ${MAX_UPLOAD_FILES} files)`}
      </p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        leftIcon={<Upload className="size-3.5" />}
        isLoading={isUploading}
        loadingText="Uploading..."
        onClick={() => inputRef.current?.click()}
        className="shrink-0"
      >
        {`Upload ${stage === "before" ? "Before" : "After"} Proof`}
      </Button>
    </div>
  );
}

// =============================================================================
// Create Defect — side modal with a form
// =============================================================================

interface CreateDefectModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProjectId?: string;
  projectOptions: SelectOption[];
  isLoadingProjects: boolean;
  userOptions: SelectOption[];
  userNameById: Map<string, string>;
  isLoadingUsers: boolean;
  onCreated: (projectId: string) => void;
}

interface CreateDefectFormState {
  stage: string;
  location: string;
  description: string;
  govtCode: string;
  severity: DefectSeverity | "";
  assignedToUserId: string;
  assignedToName: string;
  dueDate: string;
}

const EMPTY_CREATE_FORM: CreateDefectFormState = {
  stage: "",
  location: "",
  description: "",
  govtCode: "",
  severity: "",
  assignedToUserId: "",
  assignedToName: "",
  dueDate: "",
};

function CreateDefectModal({
  isOpen,
  onClose,
  defaultProjectId,
  projectOptions,
  isLoadingProjects,
  userOptions,
  userNameById,
  isLoadingUsers,
  onCreated,
}: CreateDefectModalProps) {
  const [modalProjectId, setModalProjectId] = useState<string>(defaultProjectId ?? "");
  const createMutation = useCreateDefect(modalProjectId || undefined);
  const [form, setForm] = useState<CreateDefectFormState>(EMPTY_CREATE_FORM);
  const [files, setFiles] = useState<File[]>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setModalProjectId(defaultProjectId ?? "");
    }
  }, [isOpen, defaultProjectId]);

  const resetAndClose = () => {
    setForm(EMPTY_CREATE_FORM);
    setFiles([]);
    setIsDraggingFiles(false);
    onClose();
  };

  const appendFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const picked = Array.from(fileList);
    setFiles((prev) => {
      const combined = [...prev, ...picked];
      if (combined.length > MAX_UPLOAD_FILES) {
        toast.error(`You can attach up to ${MAX_UPLOAD_FILES} files at once`);
        return combined.slice(0, MAX_UPLOAD_FILES);
      }
      return combined;
    });
  };

  const handleFilesPicked = (e: ChangeEvent<HTMLInputElement>) => {
    appendFiles(e.target.files);
    e.target.value = "";
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!modalProjectId) {
      toast.error("Please select a project");
      return;
    }
    if (!form.severity) {
      toast.error("Severity is required");
      return;
    }
    if (!form.assignedToUserId || !form.assignedToName.trim()) {
      toast.error("Assigned to is required");
      return;
    }
    if (!form.dueDate) {
      toast.error("Due date is required");
      return;
    }

    const payload: ICreateDefectInput = {
      stage: form.stage.trim() || undefined,
      location: form.location.trim() || undefined,
      description: form.description.trim() || undefined,
      govtCode: form.govtCode.trim() || undefined,
      severity: form.severity,
      assignedToUserId: form.assignedToUserId,
      assignedToName: form.assignedToName.trim(),
      dueDate: form.dueDate,
      files,
    };

    try {
      await createMutation.mutateAsync(payload);
      toast.success("Defect raised successfully");
      onCreated(modalProjectId);
      resetAndClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to raise defect");
    }
  };

  return (
    <SideModal isOpen={isOpen} onClose={resetAndClose} title="Raise Defect">
      <form onSubmit={handleSubmit} className="flex h-full flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <SearchSelect
            label="Project"
            required
            options={projectOptions}
            value={modalProjectId || null}
            onChange={(opt) => setModalProjectId(String(opt.value))}
            onClear={() => setModalProjectId("")}
            placeholder={isLoadingProjects ? "Loading projects..." : "Select project"}
            disabled={isLoadingProjects}
            emptyMessage="No projects found"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>Stage</Label>
            <Input value={form.stage} onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value }))} placeholder="e.g. Framing" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Location</Label>
            <Input value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="e.g. Block B, Floor 3" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label required>Severity</Label>
          <SearchSelect
            options={SEVERITY_OPTIONS}
            value={form.severity || null}
            onChange={(opt) => setForm((f) => ({ ...f, severity: opt.value as DefectSeverity }))}
            placeholder="Select severity"
            isClearable={false}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Description</Label>
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
            placeholder="What's wrong, and where exactly"
            className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label>Govt. code</Label>
            <Input value={form.govtCode} onChange={(e) => setForm((f) => ({ ...f, govtCode: e.target.value }))} placeholder="Optional reference code" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label required>Due date</Label>
            <Input type="date" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <SearchSelect
            label="Assigned to"
            required
            options={userOptions}
            value={form.assignedToUserId || null}
            onChange={(opt) => {
              const userId = String(opt.value);
              const name = userNameById.get(userId) ?? opt.label;
              setForm((f) => ({ ...f, assignedToUserId: userId, assignedToName: name }));
            }}
            onClear={() => setForm((f) => ({ ...f, assignedToUserId: "", assignedToName: "" }))}
            placeholder={isLoadingUsers ? "Loading users..." : "Select user"}
            disabled={isLoadingUsers}
            emptyMessage="No users found"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Before photos / documents</Label>
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFiles(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDraggingFiles(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              setIsDraggingFiles(false);
              appendFiles(e.dataTransfer.files);
            }}
            className={cn(
              "flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed px-3 py-3 text-xs text-muted transition-colors hover:bg-surface-hover",
              isDraggingFiles ? "border-primary bg-primary/5 text-primary" : "border-border"
            )}
          >
            <Plus className="size-4" />
            {isDraggingFiles ? "Drop files here" : `Drag & drop or click to attach files (max ${MAX_UPLOAD_FILES})`}
            <input type="file" multiple className="hidden" onChange={handleFilesPicked} accept="image/*,video/*,.pdf" />
          </label>
          {files.length > 0 && (
            <ul className="flex flex-col gap-1">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center justify-between rounded-md border border-border px-2 py-1 text-xs text-body">
                  <span className="truncate">{f.name}</span>
                  <button type="button" onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))} className="shrink-0 cursor-pointer text-muted hover:text-danger">
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-auto flex items-center justify-end gap-2 border-t border-border pt-3">
          <Button type="button" variant="outline" onClick={resetAndClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={createMutation.isPending}>
            Raise Defect
          </Button>
        </div>
      </form>
    </SideModal>
  );
}

// =============================================================================
// Defect Detail — side modal, fetched via useGetDefectById
// =============================================================================

interface EditDefectFormState {
  stage: string;
  location: string;
  description: string;
  govtCode: string;
  severity: DefectSeverity;
  assignedToUserId: string;
  assignedToName: string;
  dueDate: string;
}

interface DefectDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  projectOptions: SelectOption[];
  userOptions: SelectOption[];
  userNameById: Map<string, string>;
  isLoadingUsers: boolean;
  defectId?: string;
  canWrite: boolean;
  canDelete: boolean;
}

function DefectDetailModal({
  isOpen,
  onClose,
  projectId,
  projectOptions,
  userOptions,
  userNameById,
  isLoadingUsers,
  defectId,
  canWrite,
  canDelete,
}: DefectDetailModalProps) {
  const { data, isLoading, isError, error } = useGetDefectById(projectId, defectId);
  const defect = unwrapDefect(data);

  const updateDetailsMutation = useUpdateDefectDetails(projectId);
  const updateStatusMutation = useUpdateDefectStatus(projectId);
  const updateMediaMutation = useUpdateDefectMedia(projectId);
  const deleteMediaMutation = useDeleteDefectMedia(projectId);
  const softDeleteMutation = useSoftDeleteDefect(projectId);

  const [isEditing, setIsEditing] = useState(false);
  const [confirmSoftDelete, setConfirmSoftDelete] = useState(false);
  const [uploadingStage, setUploadingStage] = useState<DefectPhotoStage | null>(null);
  const [deletingMediaKey, setDeletingMediaKey] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditDefectFormState>({
    stage: "",
    location: "",
    description: "",
    govtCode: "",
    severity: "Minor",
    assignedToUserId: "",
    assignedToName: "",
    dueDate: "",
  });

  useEffect(() => {
    setIsEditing(false);
    setConfirmSoftDelete(false);
    setUploadingStage(null);
    setDeletingMediaKey(null);
  }, [defectId, isOpen]);

  const startEditing = () => {
    if (!defect) return;
    let resolvedUserId = getAssignedUserId(defect.assignedTo?.userId ?? null) ?? "";
    const existingName = defect.assignedTo?.name ?? "";
    if (!resolvedUserId && existingName) {
      for (const [id, name] of userNameById.entries()) {
        if (name === existingName) {
          resolvedUserId = id;
          break;
        }
      }
    }
    setEditForm({
      stage: defect.stage ?? "",
      location: defect.location ?? "",
      description: defect.description ?? "",
      govtCode: defect.govtCode ?? "",
      severity: defect.severity,
      assignedToUserId: resolvedUserId,
      assignedToName: existingName,
      dueDate: toDateInputValue(defect.dueDate),
    });
    setIsEditing(true);
  };

  const handleSaveDetails = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!defectId || !defect) return;
    if (!editForm.assignedToName.trim()) {
      toast.error("Assigned to is required");
      return;
    }
    if (!editForm.dueDate) {
      toast.error("Due date is required");
      return;
    }

    const payload: IUpdateDefectDetailsInput = {
      stage: editForm.stage.trim(),
      location: editForm.location.trim(),
      description: editForm.description.trim(),
      govtCode: editForm.govtCode.trim(),
      severity: editForm.severity,
      assignedToUserId: editForm.assignedToUserId || undefined,
      assignedToName: editForm.assignedToName.trim(),
      dueDate: editForm.dueDate,
    };

    try {
      await updateDetailsMutation.mutateAsync({ defectId, payload });
      toast.success("Defect details updated");
      setIsEditing(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update defect details");
    }
  };

  const handleStatusChange = async (status: DefectStatus) => {
    if (!defectId) return;
    if (status === "closed" && (defect?.media?.after?.length ?? 0) === 0) {
      toast.error("An after photo is required before this defect can be closed");
      return;
    }
    try {
      await updateStatusMutation.mutateAsync({ defectId, status });
      toast.success(`Defect marked as ${STATUS_LABELS[status]}`);
    } catch (err: any) {
      toast.error(err.message || "Failed to update status");
    }
  };

  const handleUploadMediaFiles = async (stage: DefectPhotoStage, files: File[]) => {
    if (!defectId || files.length === 0) return;
    if (files.length > MAX_UPLOAD_FILES) {
      toast.error(`You can upload up to ${MAX_UPLOAD_FILES} files at once`);
      return;
    }
    setUploadingStage(stage);
    try {
      await updateMediaMutation.mutateAsync({ defectId, payload: { mediaStage: stage, files } });
      toast.success(`${stage === "before" ? "Before" : "After"} proof uploaded`);
    } catch (err: any) {
      toast.error(err.message || "Failed to upload proof");
    } finally {
      setUploadingStage(null);
    }
  };

  const handleDeleteMedia = async (stage: DefectPhotoStage, key: string) => {
    if (!defectId || !key) return;
    setDeletingMediaKey(key);
    try {
      await deleteMediaMutation.mutateAsync({ defectId, payload: { mediaStage: stage, key } });
      toast.success(`${stage === "before" ? "Before" : "After"} proof deleted`);
    } catch (err: any) {
      toast.error(err.message || "Failed to delete proof");
      throw err;
    } finally {
      setDeletingMediaKey(null);
    }
  };

  const handleSoftDelete = async () => {
    if (!defectId) return;
    try {
      await softDeleteMutation.mutateAsync(defectId);
      toast.success("Defect moved to recycle bin");
      setConfirmSoftDelete(false);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete defect");
    }
  };

  const nextStatus: DefectStatus | null = defect ? STATUS_ORDER[STATUS_ORDER.indexOf(defect.status) + 1] ?? null : null;
  const beforeProofs = defect?.media?.before ?? [];
  const afterProofs = defect?.media?.after ?? [];

  return (
    <>
      <SideModal
        isOpen={isOpen}
        onClose={onClose}
        title={defect ? defect.defectNo : "Defect"}
        width="w-full sm:w-[480px] md:w-[560px]"
        actions={
          defect ? (
            <div className="flex items-center gap-1.5">
              {canWrite && defect.isActive && !isEditing && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  leftIcon={<Pencil className="size-3.5" />}
                  onClick={startEditing}
                >
                  Edit
                </Button>
              )}
              {canDelete && defect.isActive && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                  leftIcon={<Trash2 className="size-3.5" />}
                  isLoading={softDeleteMutation.isPending}
                  onClick={() => setConfirmSoftDelete(true)}
                >
                  Delete
                </Button>
              )}
            </div>
          ) : undefined
        }
      >
        {isLoading && (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}

        {!isLoading && isError && (
          <Notice tone="danger" title="Unable to load defect">
            <span>{error?.message ?? "Something went wrong"}</span>
          </Notice>
        )}

        {!isLoading && !isError && !defect && (
          <p className="text-sm text-muted">Defect not found.</p>
        )}

        {!isLoading && !isError && defect && (
          <div className="flex flex-col gap-5">
            {/* Header */}
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={defect.severity} />
                <StatusBadge status={defect.status} />
                {isOverdue(defect) && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-red-500/20 bg-red-500/10 px-2 py-0.5 text-[11px] font-medium text-red-600">
                    <AlertTriangle className="size-3" /> Overdue
                  </span>
                )}
              </div>
              <DefectStageStepper status={defect.status} />
            </div>

            {isEditing ? (
              <form onSubmit={handleSaveDetails} className="flex flex-col gap-3 rounded-lg border border-border bg-surface-hover/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-heading">Edit defect details</span>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="cursor-pointer text-xs text-muted hover:text-heading"
                  >
                    Cancel
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  <SearchSelect
                    label="Project"
                    options={projectOptions}
                    value={projectId ?? null}
                    onChange={() => {}}
                    placeholder="Project"
                    isClearable={false}
                    disabled
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <Label>Stage</Label>
                    <Input
                      value={editForm.stage}
                      onChange={(e) => setEditForm((f) => ({ ...f, stage: e.target.value }))}
                      placeholder="e.g. Framing"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label>Location</Label>
                    <Input
                      value={editForm.location}
                      onChange={(e) => setEditForm((f) => ({ ...f, location: e.target.value }))}
                      placeholder="e.g. Block B, Floor 3"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <Label required>Severity</Label>
                    <SearchSelect
                      options={SEVERITY_OPTIONS}
                      value={editForm.severity}
                      onChange={(opt) => setEditForm((f) => ({ ...f, severity: opt.value as DefectSeverity }))}
                      placeholder="Select severity"
                      isClearable={false}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label required>Due date</Label>
                    <Input
                      type="date"
                      value={editForm.dueDate}
                      onChange={(e) => setEditForm((f) => ({ ...f, dueDate: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <SearchSelect
                      label="Assigned to"
                      required
                      options={userOptions}
                      value={editForm.assignedToUserId || null}
                      onChange={(opt) => {
                        const userId = String(opt.value);
                        const name = userNameById.get(userId) ?? opt.label;
                        setEditForm((f) => ({ ...f, assignedToUserId: userId, assignedToName: name }));
                      }}
                      onClear={() => setEditForm((f) => ({ ...f, assignedToUserId: "", assignedToName: "" }))}
                      placeholder={
                        isLoadingUsers
                          ? "Loading users..."
                          : editForm.assignedToName || "Select user"
                      }
                      disabled={isLoadingUsers}
                      emptyMessage="No users found"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label>Govt. code</Label>
                    <Input
                      value={editForm.govtCode}
                      onChange={(e) => setEditForm((f) => ({ ...f, govtCode: e.target.value }))}
                      placeholder="Optional reference code"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <Label>Description</Label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                    rows={3}
                    placeholder="What's wrong, and where exactly"
                    className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button type="button" size="sm" variant="outline" onClick={() => setIsEditing(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" isLoading={updateDetailsMutation.isPending}>
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <>
                {/* Meta grid */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-md border border-border p-2.5 text-xs">
                  <div className="flex items-center gap-1.5 text-muted">
                    <MapPin className="size-3.5 shrink-0" /> Location
                  </div>
                  <div className="truncate text-heading">{defect.location ?? "—"}</div>

                  <div className="flex items-center gap-1.5 text-muted">Stage</div>
                  <div className="truncate text-heading">{defect.stage ?? "—"}</div>

                  <div className="flex items-center gap-1.5 text-muted">Govt. code</div>
                  <div className="truncate text-heading">{defect.govtCode ?? "—"}</div>

                  <div className="flex items-center gap-1.5 text-muted">
                    <User className="size-3.5 shrink-0" /> Assigned to
                  </div>
                  <div className="truncate text-heading">{defect.assignedTo?.name ?? "—"}</div>

                  <div className="flex items-center gap-1.5 text-muted">
                    <Calendar className="size-3.5 shrink-0" /> Due date
                  </div>
                  <div className={cn("truncate", isOverdue(defect) ? "font-medium text-danger" : "text-heading")}>
                    {formatDate(defect.dueDate)}
                  </div>

                  <div className="flex items-center gap-1.5 text-muted">Raised on</div>
                  <div className="truncate text-heading">{formatDate(defect.raisedOn)}</div>

                  {defect.closedOn && (
                    <>
                      <div className="flex items-center gap-1.5 text-muted">Closed on</div>
                      <div className="truncate text-heading">{formatDate(defect.closedOn)}</div>
                    </>
                  )}
                </div>

                {defect.description && (
                  <div className="flex flex-col gap-1">
                    <Label className="text-[11px] font-medium text-muted">Description</Label>
                    <p className="text-sm leading-relaxed text-body">{defect.description}</p>
                  </div>
                )}
              </>
            )}

            {/* Status actions */}
            {canWrite && defect.isActive && defect.status !== "closed" && (
              <div className="flex flex-col gap-1.5">
                <Label className="text-[11px] font-medium text-muted">Move to next stage</Label>
                <div className="flex flex-wrap gap-2">
                  {nextStatus && (
                    <Button
                      type="button"
                      size="sm"
                      isLoading={updateStatusMutation.isPending}
                      onClick={() => void handleStatusChange(nextStatus)}
                    >
                      Mark as {STATUS_LABELS[nextStatus]}
                    </Button>
                  )}
                  {defect.status !== "open" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      isLoading={updateStatusMutation.isPending}
                      onClick={() => void handleStatusChange("open")}
                    >
                      Reopen
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Media */}
            <div className="flex flex-col gap-4 border-t border-border pt-4">
              <div className="flex flex-col gap-2">
                <Label className="text-[11px] font-medium text-muted">Before proof</Label>
                {canWrite && defect.isActive && (
                  <DefectMediaDropzone
                    stage="before"
                    isUploading={updateMediaMutation.isPending && uploadingStage === "before"}
                    onUploadFiles={handleUploadMediaFiles}
                  />
                )}
                <DefectMediaGroup
                  title="Before"
                  proofs={beforeProofs}
                  canDelete={canWrite && defect.isActive}
                  deletingKey={deletingMediaKey}
                  onDeleteProof={(key) => handleDeleteMedia("before", key)}
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label className="text-[11px] font-medium text-muted">After proof</Label>
                {canWrite && defect.isActive && (
                  <DefectMediaDropzone
                    stage="after"
                    isUploading={updateMediaMutation.isPending && uploadingStage === "after"}
                    onUploadFiles={handleUploadMediaFiles}
                  />
                )}
                <DefectMediaGroup
                  title="After"
                  proofs={afterProofs}
                  canDelete={canWrite && defect.isActive}
                  deletingKey={deletingMediaKey}
                  onDeleteProof={(key) => handleDeleteMedia("after", key)}
                />
              </div>
            </div>

            {/* Timeline */}
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <Label className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
                <History className="size-3.5" /> Timeline
              </Label>
              <DefectTimeline history={defect.history ?? []} />
            </div>
          </div>
        )}
      </SideModal>

      <ConfirmDialog
        open={confirmSoftDelete}
        title="Move defect to recycle bin?"
        description={
          defect
            ? `${defect.defectNo} will be moved to the recycle bin. You can recover it or permanently delete it later.`
            : "This defect will be moved to the recycle bin."
        }
        confirmText="Move to Recycle Bin"
        variant="danger"
        loading={softDeleteMutation.isPending}
        onConfirm={() => void handleSoftDelete()}
        onCancel={() => setConfirmSoftDelete(false)}
      />
    </>
  );
}

// =============================================================================
// Main page
// =============================================================================

export default function DefectMain() {
  const navigate = useNavigate();
  const { currentRole, organizationId } = useAuthData();
  const canWrite = !!currentRole && WRITE_ROLES.includes(currentRole);
  const canDelete = !!currentRole && DELETE_ROLES.includes(currentRole);

  const [selectedProject, setSelectedProject] = useState<SelectOption | null>(null);
  const hasAutoSelectedRef = useRef(false);
  const projectId = selectedProject ? String(selectedProject.value) : undefined;

  const [statusFilter, setStatusFilter] = useState<DefectStatus | "all">("all");
  const [severityFilter, setSeverityFilter] = useState<DefectSeverity | "all">("all");
  const [stageFilter, setStageFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [dueFilter, setDueFilter] = useState<DueFilterValue>("all");
  const [proofFilter, setProofFilter] = useState<ProofFilterValue>("all");
  const [dueFrom, setDueFrom] = useState("");
  const [dueTo, setDueTo] = useState("");
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [selectedDefectId, setSelectedDefectId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeActionId, setActiveActionId] = useState<string | null>(null);
  const [softDeleteTarget, setSoftDeleteTarget] = useState<IDefect | null>(null);
  const [hardDeleteTarget, setHardDeleteTarget] = useState<IDefect | null>(null);

  const { data: projectsData, isLoading: isLoadingProjects } = useGetProjectsDropdown();
  const projectOptions: SelectOption[] = useMemo(() => {
    const rawList = Array.isArray(projectsData)
      ? projectsData
      : (projectsData as { projects?: IProjectDropdownItem[]; data?: IProjectDropdownItem[] } | undefined)?.projects ??
        (projectsData as { data?: IProjectDropdownItem[] } | undefined)?.data ??
        [];
    return (rawList as IProjectDropdownItem[]).map((p) => ({
      label: `${p.projectName} (${p.projectCode})`,
      value: p._id,
    }));
  }, [projectsData]);

  const { data: rawUsers = [], isLoading: isLoadingUsers } = useGetAllUsersDropDown({
    organizationId,
  });
  const usersList = useMemo(() => (Array.isArray(rawUsers) ? rawUsers : []), [rawUsers]);
  const userOptions: SelectOption[] = useMemo(
    () =>
      usersList.map((u: UserData) => ({
        label: u.role ? `${u.userName} (${u.role})` : u.userName,
        value: u._id,
      })),
    [usersList]
  );
  const userNameById = useMemo(() => {
    const map = new Map<string, string>();
    usersList.forEach((u: UserData) => map.set(u._id, u.userName));
    return map;
  }, [usersList]);

  useEffect(() => {
    if (!hasAutoSelectedRef.current && !selectedProject && projectOptions.length > 0) {
      hasAutoSelectedRef.current = true;
      setSelectedProject(projectOptions[0]);
    }
  }, [projectOptions, selectedProject]);

  // Status is filtered client-side (via the tabs below) so every tab's count
  // can be derived from one fetch; only severity narrows the actual request.
  const {
    data: defectsData,
    isLoading: isLoadingDefects,
    isFetching: isFetchingActive,
    isError: isDefectsError,
    error: defectsError,
  } = useGetDefects(projectId, {
    severity: severityFilter !== "all" ? severityFilter : undefined,
  });
  const {
    data: inactiveData,
    isLoading: isLoadingInactive,
    isFetching: isFetchingInactive,
    isError: isInactiveError,
    error: inactiveError,
  } = useGetInactiveDefects(projectId, showInactive);

  const softDeleteMutation = useSoftDeleteDefect(projectId);
  const recoverMutation = useRecoverDefect(projectId);
  const hardDeleteMutation = useHardDeleteDefect(projectId);

  const rawSourceList = useMemo(
    () => unwrapDefectList(showInactive ? inactiveData : defectsData),
    [defectsData, inactiveData, showInactive]
  );

  const stageOptions: SelectOption[] = useMemo(() => {
    const unique = Array.from(
      new Set(rawSourceList.map((d) => d.stage?.trim()).filter((s): s is string => !!s))
    ).sort((a, b) => a.localeCompare(b));
    return [{ label: "All Stages", value: "all" }, ...unique.map((s) => ({ label: s, value: s }))];
  }, [rawSourceList]);

  const assigneeOptions: SelectOption[] = useMemo(() => {
    const unique = Array.from(
      new Set(rawSourceList.map((d) => d.assignedTo?.name?.trim()).filter((n): n is string => !!n))
    ).sort((a, b) => a.localeCompare(b));
    return [{ label: "All Assignees", value: "all" }, ...unique.map((n) => ({ label: n, value: n }))];
  }, [rawSourceList]);

  const defects = useMemo(() => {
    let list = rawSourceList;
    if (!showInactive && statusFilter !== "all") {
      list = list.filter((d) => d.status === statusFilter);
    }
    if (stageFilter !== "all") {
      list = list.filter((d) => (d.stage?.trim() ?? "") === stageFilter);
    }
    if (assigneeFilter !== "all") {
      list = list.filter((d) => (d.assignedTo?.name?.trim() ?? "") === assigneeFilter);
    }
    if (dueFilter === "overdue") {
      list = list.filter((d) => isOverdue(d));
    } else if (dueFilter === "ontrack") {
      list = list.filter((d) => !isOverdue(d));
    }
    if (proofFilter === "has_before") {
      list = list.filter((d) => (d.media?.before?.length ?? 0) > 0);
    } else if (proofFilter === "has_after") {
      list = list.filter((d) => (d.media?.after?.length ?? 0) > 0);
    } else if (proofFilter === "missing_after") {
      list = list.filter((d) => (d.media?.after?.length ?? 0) === 0);
    }
    if (dueFrom) {
      const fromTs = new Date(`${dueFrom}T00:00:00`).getTime();
      list = list.filter((d) => {
        const ts = new Date(d.dueDate).getTime();
        return !Number.isNaN(ts) && ts >= fromTs;
      });
    }
    if (dueTo) {
      const toTs = new Date(`${dueTo}T23:59:59.999`).getTime();
      list = list.filter((d) => {
        const ts = new Date(d.dueDate).getTime();
        return !Number.isNaN(ts) && ts <= toTs;
      });
    }
    if (!search.trim()) return list;
    const q = search.trim().toLowerCase();
    return list.filter(
      (d) =>
        d.defectNo?.toLowerCase().includes(q) ||
        d.stage?.toLowerCase().includes(q) ||
        d.location?.toLowerCase().includes(q) ||
        d.govtCode?.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q) ||
        d.assignedTo?.name?.toLowerCase().includes(q)
    );
  }, [
    rawSourceList,
    showInactive,
    statusFilter,
    stageFilter,
    assigneeFilter,
    dueFilter,
    proofFilter,
    dueFrom,
    dueTo,
    search,
  ]);

  const clearFilters = () => {
    setStatusFilter("all");
    setSeverityFilter("all");
    setStageFilter("all");
    setAssigneeFilter("all");
    setDueFilter("all");
    setProofFilter("all");
    setDueFrom("");
    setDueTo("");
    setSearch("");
  };

  const counts = useMemo(() => {
    const base = unwrapDefectList(defectsData);
    return {
      all: base.length,
      open: base.filter((d) => d.status === "open").length,
      inprogress: base.filter((d) => d.status === "inprogress").length,
      rectified: base.filter((d) => d.status === "rectified").length,
      closed: base.filter((d) => d.status === "closed").length,
    };
  }, [defectsData]);

  const handleRecover = async (defectId: string) => {
    setActiveActionId(defectId);
    try {
      await recoverMutation.mutateAsync(defectId);
      toast.success("Defect recovered");
    } catch (err: any) {
      toast.error(err.message || "Failed to recover defect");
    } finally {
      setActiveActionId(null);
    }
  };

  const handleSoftDeleteDefect = async () => {
    if (!softDeleteTarget) return;
    setActiveActionId(softDeleteTarget._id);
    try {
      await softDeleteMutation.mutateAsync(softDeleteTarget._id);
      toast.success("Defect moved to recycle bin");
      if (selectedDefectId === softDeleteTarget._id) {
        setSelectedDefectId(null);
      }
      setSoftDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to move defect to recycle bin");
    } finally {
      setActiveActionId(null);
    }
  };

  const handleHardDelete = async () => {
    if (!hardDeleteTarget) return;
    setActiveActionId(hardDeleteTarget._id);
    try {
      await hardDeleteMutation.mutateAsync(hardDeleteTarget._id);
      toast.success("Defect permanently deleted");
      setHardDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to permanently delete defect");
    } finally {
      setActiveActionId(null);
    }
  };

  const isLoadingList = showInactive ? isLoadingInactive : isLoadingDefects;
  const isFetchingList = showInactive ? isFetchingInactive : isFetchingActive;
  const isListError = showInactive ? isInactiveError : isDefectsError;
  const listError = showInactive ? inactiveError : defectsError;

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        id="defects-heading"
        icon={AlertTriangle}
        title="Defects"
        description="Raise, track, rectify, and verify site defects across this project."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              leftIcon={<BarChart3 className="size-4" />}
              onClick={() => navigate("/layout/defects/analytics")}
            >
              Analytics
            </Button>
            {canWrite && (
              <Button
                type="button"
                leftIcon={<Plus className="size-4" />}
                onClick={() => setIsCreateOpen(true)}
              >
                Raise Defect
              </Button>
            )}
          </div>
        }
      />

      <Button
        type="button"
        variant="outline"
        size="sm"
        leftIcon={<SlidersHorizontal className="size-3.5" />}
        onClick={() => setShowMobileFilters((p) => !p)}
        className="w-full lg:hidden"
      >
        {showMobileFilters ? "Hide filters" : "Show filters"}
      </Button>

      <div className="grid gap-4 lg:grid-cols-10">
        {/* Filters — ~30% on desktop, collapsible on mobile (matches Control.tsx) */}
        <aside
          className={cn(
            "flex-col gap-3.5 rounded-xl border border-border bg-surface p-4 shadow-sm lg:col-span-3 lg:flex lg:self-start",
            showMobileFilters ? "flex" : "hidden"
          )}
        >
          <div className="flex items-center gap-2">
            <FilterIcon className="size-4 text-muted" />
            <h2 className="text-sm font-semibold text-heading">Advanced Filters</h2>
          </div>
          <hr className="border-border" />

          <SearchSelect
            label="Project"
            options={projectOptions}
            value={selectedProject?.value ?? null}
            onChange={(opt) => {
              setSelectedProject(opt);
              setSelectedDefectId(null);
              setStageFilter("all");
              setAssigneeFilter("all");
            }}
            onClear={() => {
              setSelectedProject(null);
              setSelectedDefectId(null);
              setStageFilter("all");
              setAssigneeFilter("all");
            }}
            placeholder={isLoadingProjects ? "Loading projects..." : "Select a project"}
            disabled={isLoadingProjects}
            emptyMessage="No projects found"
          />

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium">Search</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Defect no., stage, location, assignee..."
                className="pl-8"
              />
            </div>
          </div>

          <SearchSelect
            label="Severity"
            options={SEVERITY_FILTER_OPTIONS}
            value={severityFilter}
            onChange={(opt) => setSeverityFilter(opt.value as DefectSeverity | "all")}
            isClearable={false}
          />

          <SearchSelect
            label="Stage"
            options={stageOptions}
            value={stageFilter}
            onChange={(opt) => setStageFilter(String(opt.value))}
            isClearable={false}
          />

          <SearchSelect
            label="Assigned To"
            options={assigneeOptions}
            value={assigneeFilter}
            onChange={(opt) => setAssigneeFilter(String(opt.value))}
            isClearable={false}
          />

          <SearchSelect
            label="Due Status"
            options={DUE_STATUS_OPTIONS}
            value={dueFilter}
            onChange={(opt) => setDueFilter(opt.value as DueFilterValue)}
            isClearable={false}
          />

          <SearchSelect
            label="Proof Status"
            options={PROOF_FILTER_OPTIONS}
            value={proofFilter}
            onChange={(opt) => setProofFilter(opt.value as ProofFilterValue)}
            isClearable={false}
          />

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label className="text-xs font-medium">Due From</Label>
              <Input type="date" value={dueFrom} onChange={(e) => setDueFrom(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs font-medium">Due To</Label>
              <Input type="date" value={dueTo} onChange={(e) => setDueTo(e.target.value)} />
            </div>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={clearFilters} className="mt-1 w-full">
            Clear Filters
          </Button>
        </aside>

        {/* Main list — ~70% */}
        <section className="flex flex-col gap-3 lg:col-span-7">
          {!projectId && (
            <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center text-sm text-muted">
              Select a project in the filters panel to view its defects.
            </div>
          )}

          {projectId && (
            <>
              {/* Status tabs + Recycle bin toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-1">
                {!showInactive ? (
                  <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
                    {STATUS_FILTERS.map((f) => {
                      const active = statusFilter === f.value;
                      return (
                        <button
                          key={f.value}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setStatusFilter(f.value)}
                          className={cn(
                            "relative flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors",
                            active ? "text-primary" : "text-muted hover:text-body"
                          )}
                        >
                          {f.label}
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                              active ? "bg-primary/10 text-primary" : "bg-surface-hover text-muted"
                            )}
                          >
                            {counts[f.value]}
                          </span>
                          {active && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary" aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <span className="px-1 py-2 text-sm font-medium text-heading">Recycle bin (deleted defects)</span>
                )}

                <button
                  type="button"
                  onClick={() => setShowInactive((v) => !v)}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                    showInactive ? "border-primary bg-primary text-white" : "border-border text-muted hover:bg-surface-hover"
                  )}
                >
                  {showInactive ? "Back to Active" : "Recycle bin"}
                </button>
              </div>

          {/* Error state */}
          {isListError && (
            <Notice tone="danger" title={showInactive ? "Unable to load recycle bin" : "Unable to load defects"}>
              <span>{listError?.message ?? "Something went wrong"}</span>
            </Notice>
          )}

          {/* List */}
          {!isListError && (
            <>
              {/* Desktop table */}
              <div className="hidden sm:block">
                <TableContainer
                  ariaLabel={showInactive ? "Deleted defects" : "Project defects"}
                  caption="List of project defects"
                >
                  <THead>
                    <tr>
                      <Th className="w-14">S.No</Th>
                      <Th>Defect No.</Th>
                      <Th>Stage</Th>
                      <Th>Location</Th>
                      <Th>Severity</Th>
                      <Th>Status</Th>
                      <Th>Assigned to</Th>
                      <Th>Due date</Th>
                      <Th className="text-right">Actions</Th>
                    </tr>
                  </THead>
                  <TBody>
                    {isLoadingList ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}>
                          <Td colSpan={9}>
                            <Skeleton className="h-5 w-full" />
                          </Td>
                        </tr>
                      ))
                    ) : defects.length === 0 ? (
                      <tr>
                        <Td colSpan={9} className="text-center text-muted">
                          {showInactive ? "Recycle bin is empty." : "No defects match the current filters."}
                        </Td>
                      </tr>
                    ) : (
                      defects.map((d, idx) => (
                        <Tr
                          key={d._id}
                          onClick={!showInactive ? () => setSelectedDefectId(d._id) : undefined}
                          ariaLabel={!showInactive ? `View defect ${d.defectNo}` : undefined}
                        >
                          <Td className="text-muted">{idx + 1}</Td>
                          <Td className="font-medium text-heading">{d.defectNo}</Td>
                          <Td className="max-w-[140px] truncate">{d.stage ?? "—"}</Td>
                          <Td className="max-w-[180px] truncate">{d.location ?? "—"}</Td>
                          <Td>
                            <SeverityBadge severity={d.severity} />
                          </Td>
                          <Td>
                            <StatusBadge status={d.status} />
                          </Td>
                          <Td>{d.assignedTo?.name ?? "—"}</Td>
                          <Td className={cn(isOverdue(d) ? "font-medium text-danger" : "text-body")}>
                            {formatDate(d.dueDate)}
                          </Td>
                          <Td className="text-right">
                            {showInactive ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  leftIcon={<RotateCcw className="size-3.5" />}
                                  className="h-7 px-2 text-xs"
                                  isLoading={recoverMutation.isPending && activeActionId === d._id}
                                  disabled={hardDeleteMutation.isPending && activeActionId === d._id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    void handleRecover(d._id);
                                  }}
                                >
                                  Recover
                                </Button>
                                {canDelete && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    leftIcon={<Trash2 className="size-3.5" />}
                                    className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                                    isLoading={hardDeleteMutation.isPending && activeActionId === d._id}
                                    disabled={recoverMutation.isPending && activeActionId === d._id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setHardDeleteTarget(d);
                                    }}
                                  >
                                    Delete Forever
                                  </Button>
                                )}
                              </div>
                            ) : canDelete ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                leftIcon={<Trash2 className="size-3.5" />}
                                className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                                isLoading={softDeleteMutation.isPending && activeActionId === d._id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSoftDeleteTarget(d);
                                }}
                              >
                                Soft Delete
                              </Button>
                            ) : (
                              <span className="text-xs text-muted">—</span>
                            )}
                          </Td>
                        </Tr>
                      ))
                    )}
                  </TBody>
                </TableContainer>
              </div>

              {/* Mobile cards */}
              <div className="flex flex-col gap-2 sm:hidden">
                {isLoadingList ? (
                  Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)
                ) : defects.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center text-sm text-muted">
                    {showInactive ? "Recycle bin is empty." : "No defects match the current filters."}
                  </div>
                ) : (
                  defects.map((d, idx) => (
                    <div
                      key={d._id}
                      onClick={() => !showInactive && setSelectedDefectId(d._id)}
                      className={cn(
                        "flex flex-col gap-1.5 rounded-xl border border-border bg-surface p-3 shadow-sm",
                        !showInactive && "cursor-pointer active:bg-surface-hover"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-heading">
                          #{idx + 1} · {d.defectNo}
                        </span>
                        <StatusBadge status={d.status} />
                      </div>
                      <p className="truncate text-xs text-body">{d.location ?? "—"}</p>
                      <div className="flex items-center justify-between gap-2">
                        <SeverityBadge severity={d.severity} />
                        <span className={cn("text-[11px]", isOverdue(d) ? "font-medium text-danger" : "text-muted")}>
                          Due {formatDate(d.dueDate)}
                        </span>
                      </div>
                      {!showInactive && canDelete && (
                        <div className="mt-1 flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            leftIcon={<Trash2 className="size-3.5" />}
                            className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                            isLoading={softDeleteMutation.isPending && activeActionId === d._id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSoftDeleteTarget(d);
                            }}
                          >
                            Soft Delete
                          </Button>
                        </div>
                      )}
                      {showInactive && (
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            leftIcon={<RotateCcw className="size-3.5" />}
                            className="h-7 px-2 text-xs"
                            isLoading={recoverMutation.isPending && activeActionId === d._id}
                            disabled={hardDeleteMutation.isPending && activeActionId === d._id}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleRecover(d._id);
                            }}
                          >
                            Recover
                          </Button>
                          {canDelete && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              leftIcon={<Trash2 className="size-3.5" />}
                              className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                              isLoading={hardDeleteMutation.isPending && activeActionId === d._id}
                              disabled={recoverMutation.isPending && activeActionId === d._id}
                              onClick={(e) => {
                                e.stopPropagation();
                                setHardDeleteTarget(d);
                              }}
                            >
                              Delete Forever
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          )}
          {isFetchingList && !isLoadingList && <p className="text-right text-[11px] text-muted">Refreshing…</p>}
            </>
          )}
        </section>
      </div>

      <CreateDefectModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        defaultProjectId={projectId}
        projectOptions={projectOptions}
        isLoadingProjects={isLoadingProjects}
        userOptions={userOptions}
        userNameById={userNameById}
        isLoadingUsers={isLoadingUsers}
        onCreated={(createdProjectId) => {
          const matched = projectOptions.find((opt) => String(opt.value) === createdProjectId) ?? null;
          if (matched) setSelectedProject(matched);
        }}
      />

      <DefectDetailModal
        isOpen={!!selectedDefectId}
        onClose={() => setSelectedDefectId(null)}
        projectId={projectId}
        projectOptions={projectOptions}
        userOptions={userOptions}
        userNameById={userNameById}
        isLoadingUsers={isLoadingUsers}
        defectId={selectedDefectId ?? undefined}
        canWrite={canWrite}
        canDelete={canDelete}
      />

      <ConfirmDialog
        open={!!softDeleteTarget}
        title="Move defect to recycle bin?"
        description={
          softDeleteTarget
            ? `${softDeleteTarget.defectNo} will be moved to the recycle bin. You can recover it or permanently delete it later.`
            : "This defect will be moved to the recycle bin."
        }
        confirmText="Move to Recycle Bin"
        variant="danger"
        loading={softDeleteMutation.isPending}
        onConfirm={() => void handleSoftDeleteDefect()}
        onCancel={() => setSoftDeleteTarget(null)}
      />

      <ConfirmDialog
        open={!!hardDeleteTarget}
        title="Permanently delete defect?"
        description={
          hardDeleteTarget
            ? `${hardDeleteTarget.defectNo} will be permanently deleted and cannot be recovered.`
            : "This defect will be permanently deleted."
        }
        confirmText="Delete Forever"
        variant="danger"
        loading={hardDeleteMutation.isPending}
        onConfirm={() => void handleHardDelete()}
        onCancel={() => setHardDeleteTarget(null)}
      />
    </div>
  );
}