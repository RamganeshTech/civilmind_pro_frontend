import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter as FilterIcon,
  Pencil,
  Plus,
  Receipt,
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
import { useGetProjectsDropdown } from "../../api_service/project_api/projectApi";
import {
  useGetExpenses,
  useGetExpenseById,
  useCreateExpense,
  useUpdateExpense,
  useUpdateExpenseProofs,
  useDeleteExpenseProof,
  useSoftDeleteExpense,
  useHardDeleteExpense,
  type ExpenseMode,
  type ExpenseStatus,
  type ICreateExpenseInput,
  type IExpense,
  type IExpenseProof,
  type IUpdateExpenseInput,
} from "../../api_service/expense_api/expenseApi";
import { SearchSelect, type SelectOption } from "../../components/ui/SearchSelect";
import { Label } from "../../components/ui/Label";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { SideModal } from "../../components/ui/SideModal";
import { PageHeader } from "../../components/ui/PageHeader";
import { TableContainer, THead, Th, TBody, Tr, Td } from "../../components/ui/Table";
import { Notice } from "../../components/ui/Notice";
import { Skeleton } from "../../components/ui/Skeleton";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ImageGallery, type IFileUpload } from "../../components/shared/ImageGallery";
import { toast } from "../../components/ui/toast/Toast";

// =============================================================================
// Constants & Helpers
// =============================================================================

interface IProjectDropdownItem {
  _id: string;
  projectName: string;
  projectCode: string;
}

interface IGalleryProof extends IFileUpload {
  proofId?: string;
}

const WRITE_ROLES = ["owner", "admin", "cto", "staff"];
const MAX_UPLOAD_FILES = 20;
const PAGE_LIMIT = 20;

const SUGGESTED_CATEGORIES = [
  "Materials",
  "Labour",
  "Equipment",
  "Subcontractor",
  "Transport",
  "Utilities",
  "Permits & Fees",
  "Miscellaneous",
];

const STATUS_TABS: { label: string; value: ExpenseStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Paid", value: "paid" },
  { label: "Pending", value: "pending" },
  { label: "Committed", value: "committed" },
];

const STATUS_OPTIONS: SelectOption[] = [
  { label: "Paid", value: "paid" },
  { label: "Pending", value: "pending" },
  { label: "Committed", value: "committed" },
];

const STATUS_FILTER_OPTIONS: SelectOption[] = [
  { label: "All Statuses", value: "all" },
  ...STATUS_OPTIONS,
];

const MODE_OPTIONS: SelectOption[] = [
  { label: "Cash", value: "cash" },
  { label: "Bank Transfer", value: "bank_transfer" },
  { label: "Cheque", value: "cheque" },
  { label: "UPI", value: "upi" },
];

const MODE_FILTER_OPTIONS: SelectOption[] = [
  { label: "All Payment Modes", value: "all" },
  ...MODE_OPTIONS,
];

const STATUS_LABELS: Record<ExpenseStatus, string> = {
  paid: "Paid",
  pending: "Pending",
  committed: "Committed",
};

const MODE_LABELS: Record<ExpenseMode, string> = {
  cash: "Cash",
  bank_transfer: "Bank Transfer",
  cheque: "Cheque",
  upi: "UPI",
};

const STATUS_BADGE_STYLES: Record<ExpenseStatus, string> = {
  paid: "bg-green-500/10 text-green-600 border-green-500/20",
  pending: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  committed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
};

function formatCurrency(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || Number.isNaN(amount)) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

function toDateInputValue(value: string | Date | null | undefined): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function todayInputValue(): string {
  return new Date().toISOString().slice(0, 10);
}

function StatusBadge({ status }: { status: ExpenseStatus }) {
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

// =============================================================================
// Proofs Display & Uploader
// =============================================================================

function ExpenseProofsGroup({
  proofs,
  canDelete = false,
  deletingProofId = null,
  onDeleteProof,
}: {
  proofs: IExpenseProof[];
  canDelete?: boolean;
  deletingProofId?: string | null;
  onDeleteProof?: (proofId: string) => Promise<void>;
}) {
  const images: IGalleryProof[] = proofs
    .filter((p) => p.type === "image")
    .map((p) => ({
      type: "image" as const,
      key: p.key,
      url: p.url,
      originalName: p.originalName,
      uploadedAt: p.uploadedAt,
      proofId: p._id,
    }));
  const pdfs = proofs.filter((p) => p.type === "pdf");
  const videos = proofs.filter((p) => p.type === "video");
  const others = proofs.filter((p) => !["image", "pdf", "video"].includes(p.type));

  if (proofs.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-border px-2.5 py-2 text-xs text-muted">
        No proofs uploaded yet.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {images.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-[11px] font-medium text-muted">Images</Label>
            {canDelete && (
              <span className="text-[10px] text-muted">Click an image to preview or delete</span>
            )}
          </div>
          <ImageGallery
            images={images}
            handleDelete={
              canDelete && onDeleteProof
                ? async (img) => {
                  const id = (img as IGalleryProof).proofId;
                  if (id) await onDeleteProof(id);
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
          <Label className="text-[11px] font-medium text-muted">Documents (PDF)</Label>
          <div className="flex flex-col gap-1.5">
            {pdfs.map((p) => (
              <div
                key={p._id ?? p.key}
                className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <FileText className="size-4 shrink-0 text-danger" />
                  <p className="truncate text-xs font-medium text-heading">
                    {p.originalName ?? "PDF Document"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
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
                  )}
                  {canDelete && p._id && onDeleteProof && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Trash2 className="size-3.5" />}
                      isLoading={deletingProofId === p._id}
                      className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                      onClick={() => void onDeleteProof(p._id!)}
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
          <Label className="text-[11px] font-medium text-muted">Videos</Label>
          <div className="flex flex-col gap-1.5">
            {videos.map((p) => (
              <div
                key={p._id ?? p.key}
                className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <Video className="size-4 shrink-0 text-muted" />
                  <p className="truncate text-xs font-medium text-heading">
                    {p.originalName ?? "Video attachment"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {p.url && (
                    <a href={p.url} target="_blank" rel="noopener noreferrer">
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
                  )}
                  {canDelete && p._id && onDeleteProof && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Trash2 className="size-3.5" />}
                      isLoading={deletingProofId === p._id}
                      className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                      onClick={() => void onDeleteProof(p._id!)}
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
          <Label className="text-[11px] font-medium text-muted">Other files</Label>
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
                  )}
                  {canDelete && p._id && onDeleteProof && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Trash2 className="size-3.5" />}
                      isLoading={deletingProofId === p._id}
                      className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                      onClick={() => void onDeleteProof(p._id!)}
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

function ExpenseProofDropzone({
  isUploading,
  onUploadFiles,
}: {
  isUploading: boolean;
  onUploadFiles: (files: File[]) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || isUploading) return;
    void onUploadFiles(Array.from(fileList));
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
          : `Drag & drop receipt/proof files here, or use the upload button (max ${MAX_UPLOAD_FILES})`}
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
        Upload Proofs
      </Button>
    </div>
  );
}

// =============================================================================
// Create Expense Modal
// =============================================================================

interface CreateExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultProjectId?: string;
  projectOptions: SelectOption[];
  isLoadingProjects: boolean;
  onCreated: (projectId: string) => void;
}

interface CreateExpenseFormState {
  category: string;
  description: string;
  amount: string;
  date: string;
  vendor: string;
  invoice: string;
  status: ExpenseStatus;
  mode: ExpenseMode;
  notes: string;
}

const getInitialCreateForm = (): CreateExpenseFormState => ({
  category: "",
  description: "",
  amount: "",
  date: todayInputValue(),
  vendor: "",
  invoice: "",
  status: "paid",
  mode: "cash",
  notes: "",
});

function CreateExpenseModal({
  isOpen,
  onClose,
  defaultProjectId,
  projectOptions,
  isLoadingProjects,
  onCreated,
}: CreateExpenseModalProps) {
  const [modalProjectId, setModalProjectId] = useState<string>(defaultProjectId ?? "");
  const createMutation = useCreateExpense(modalProjectId || undefined);
  const [form, setForm] = useState<CreateExpenseFormState>(getInitialCreateForm);
  const [files, setFiles] = useState<File[]>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setModalProjectId(defaultProjectId && defaultProjectId !== "all" ? defaultProjectId : "");
      setForm(getInitialCreateForm());
      setFiles([]);
      setIsDraggingFiles(false);
    }
  }, [isOpen, defaultProjectId]);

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

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!modalProjectId) {
      toast.error("Please select a project");
      return;
    }
    if (!form.category.trim()) {
      toast.error("Category is required");
      return;
    }
    if (!form.description.trim()) {
      toast.error("Description is required");
      return;
    }
    const parsedAmount = Number(form.amount);
    if (!form.amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Enter a valid amount greater than 0");
      return;
    }
    if (!form.date) {
      toast.error("Date is required");
      return;
    }

    const payload: ICreateExpenseInput = {
      category: form.category.trim(),
      description: form.description.trim(),
      amount: parsedAmount,
      date: form.date,
      vendor: form.vendor.trim() || null,
      invoice: form.invoice.trim() || null,
      status: form.status,
      mode: form.mode,
      notes: form.notes.trim() || null,
      files,
    };

    try {
      await createMutation.mutateAsync(payload);
      toast.success("Expense logged successfully");
      onCreated(modalProjectId);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to log expense");
    }
  };

  return (
    <SideModal isOpen={isOpen} onClose={onClose} title="Add Expense">
      <form onSubmit={handleSubmit} className="flex h-full flex-col gap-4">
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label required>Category</Label>
            <Input
              list="expense-category-suggestions"
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              placeholder="e.g. Materials, Labour"
            />
            <datalist id="expense-category-suggestions">
              {SUGGESTED_CATEGORIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label required>Amount (₹)</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              placeholder="0.00"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label required>Date</Label>
            <Input
              type="date"
              value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            />
          </div>
          <SearchSelect
            label="Status"
            options={STATUS_OPTIONS}
            value={form.status}
            onChange={(opt) => setForm((f) => ({ ...f, status: opt.value as ExpenseStatus }))}
            isClearable={false}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <SearchSelect
            label="Payment Mode"
            options={MODE_OPTIONS}
            value={form.mode}
            onChange={(opt) => setForm((f) => ({ ...f, mode: opt.value as ExpenseMode }))}
            isClearable={false}
          />
          <div className="flex flex-col gap-1.5">
            <Label>Vendor</Label>
            <Input
              value={form.vendor}
              onChange={(e) => setForm((f) => ({ ...f, vendor: e.target.value }))}
              placeholder="Supplier or payee name"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Invoice / Bill No.</Label>
          <Input
            value={form.invoice}
            onChange={(e) => setForm((f) => ({ ...f, invoice: e.target.value }))}
            placeholder="Optional invoice reference"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label required>Description</Label>
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            rows={3}
            placeholder="What was purchased or paid for"
            className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Notes</Label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            rows={2}
            placeholder="Optional remarks"
            className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Receipts / Proof files</Label>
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
            {isDraggingFiles
              ? "Drop files here"
              : `Drag & drop or click to attach files (max ${MAX_UPLOAD_FILES})`}
            <input
              type="file"
              multiple
              className="hidden"
              accept="image/*,video/*,.pdf"
              onChange={(e) => {
                appendFiles(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
          {files.length > 0 && (
            <ul className="flex flex-col gap-1">
              {files.map((f, i) => (
                <li
                  key={`${f.name}-${i}`}
                  className="flex items-center justify-between rounded-md border border-border px-2 py-1 text-xs text-body"
                >
                  <span className="truncate">{f.name}</span>
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                    className="shrink-0 cursor-pointer text-muted hover:text-danger"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-auto flex items-center justify-end gap-2 border-t border-border pt-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" isLoading={createMutation.isPending}>
            Add Expense
          </Button>
        </div>
      </form>
    </SideModal>
  );
}

// =============================================================================
// Expense Detail Modal
// =============================================================================

interface EditExpenseFormState {
  category: string;
  description: string;
  amount: string;
  date: string;
  vendor: string;
  invoice: string;
  status: ExpenseStatus;
  mode: ExpenseMode;
  notes: string;
}

interface ExpenseDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  expenseId?: string;
  projectOptions: SelectOption[];
  projectNameById: Map<string, string>;
  canWrite: boolean;
}

function ExpenseDetailModal({
  isOpen,
  onClose,
  projectId,
  expenseId,
  projectOptions,
  projectNameById,
  canWrite,
}: ExpenseDetailModalProps) {
  const { data: expense, isLoading, isError, error } = useGetExpenseById(projectId, expenseId);

  const updateMutation = useUpdateExpense(projectId);
  const uploadProofsMutation = useUpdateExpenseProofs(projectId);
  const deleteProofMutation = useDeleteExpenseProof(projectId);
  const softDeleteMutation = useSoftDeleteExpense(projectId);
  const hardDeleteMutation = useHardDeleteExpense(projectId);

  const [isEditing, setIsEditing] = useState(false);
  const [confirmMode, setConfirmMode] = useState<"soft" | "hard" | null>(null);
  const [deletingProofId, setDeletingProofId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EditExpenseFormState>({
    category: "",
    description: "",
    amount: "",
    date: "",
    vendor: "",
    invoice: "",
    status: "paid",
    mode: "cash",
    notes: "",
  });

  useEffect(() => {
    setIsEditing(false);
    setConfirmMode(null);
    setDeletingProofId(null);
  }, [expenseId, isOpen]);

  const startEditing = () => {
    if (!expense) return;
    setEditForm({
      category: expense.category ?? "",
      description: expense.description ?? "",
      amount: String(expense.amount ?? ""),
      date: toDateInputValue(expense.date),
      vendor: expense.vendor ?? "",
      invoice: expense.invoice ?? "",
      status: expense.status,
      mode: expense.mode,
      notes: expense.notes ?? "",
    });
    setIsEditing(true);
  };

  const handleSaveDetails = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!expenseId || !expense) return;
    if (!editForm.category.trim()) {
      toast.error("Category is required");
      return;
    }
    if (!editForm.description.trim()) {
      toast.error("Description is required");
      return;
    }
    const parsedAmount = Number(editForm.amount);
    if (!editForm.amount || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Enter a valid amount greater than 0");
      return;
    }
    if (!editForm.date) {
      toast.error("Date is required");
      return;
    }

    const payload: IUpdateExpenseInput = {
      category: editForm.category.trim(),
      description: editForm.description.trim(),
      amount: parsedAmount,
      date: editForm.date,
      vendor: editForm.vendor.trim() || null,
      invoice: editForm.invoice.trim() || null,
      status: editForm.status,
      mode: editForm.mode,
      notes: editForm.notes.trim() || null,
    };

    try {
      await updateMutation.mutateAsync({ expenseId, payload });
      toast.success("Expense updated");
      setIsEditing(false);
    } catch (err: any) {
      toast.error(err.message || "Failed to update expense");
    }
  };

  const handleUploadProofs = async (files: File[]) => {
    if (!expenseId || files.length === 0) return;
    if (files.length > MAX_UPLOAD_FILES) {
      toast.error(`You can upload up to ${MAX_UPLOAD_FILES} files at once`);
      return;
    }
    try {
      await uploadProofsMutation.mutateAsync({ expenseId, files });
      toast.success("Proofs uploaded");
    } catch (err: any) {
      toast.error(err.message || "Failed to upload proofs");
    }
  };

  const handleDeleteProof = async (proofId: string) => {
    if (!expenseId || !proofId) return;
    setDeletingProofId(proofId);
    try {
      await deleteProofMutation.mutateAsync({ expenseId, proofId });
      toast.success("Proof deleted");
    } catch (err: any) {
      toast.error(err.message || "Failed to delete proof");
      throw err;
    } finally {
      setDeletingProofId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!expenseId || !confirmMode) return;
    try {
      if (confirmMode === "soft") {
        await softDeleteMutation.mutateAsync(expenseId);
        toast.success("Expense archived");
      } else {
        await hardDeleteMutation.mutateAsync(expenseId);
        toast.success("Expense permanently deleted");
      }
      setConfirmMode(null);
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete expense");
    }
  };

  const proofs = expense?.proofs ?? [];
  const projectLabel = expense ? projectNameById.get(expense.projectId) ?? "—" : "—";

  return (
    <>
      <SideModal
        isOpen={isOpen}
        onClose={onClose}
        title={expense ? expense.expenseNo : "Expense"}
        width="w-full sm:w-[480px] md:w-[560px]"
        actions={
          expense && canWrite ? (
            <div className="flex items-center gap-1.5">
              {!isEditing && (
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                leftIcon={<Trash2 className="size-3.5" />}
                onClick={() => setConfirmMode("soft")}
              >
                Archive
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                onClick={() => setConfirmMode("hard")}
              >
                Delete
              </Button>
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
          <Notice tone="danger" title="Unable to load expense">
            <span>{error?.message ?? "Something went wrong"}</span>
          </Notice>
        )}

        {!isLoading && !isError && !expense && (
          <p className="text-sm text-muted">Expense not found.</p>
        )}

        {!isLoading && !isError && expense && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={expense.status} />
                <span className="inline-flex items-center rounded-full border border-border bg-surface-hover px-2 py-0.5 text-[11px] font-medium text-body">
                  {MODE_LABELS[expense.mode]}
                </span>
              </div>
              <span className="text-lg font-semibold text-heading">
                {formatCurrency(expense.amount)}
              </span>
            </div>

            {isEditing ? (
              <form
                onSubmit={handleSaveDetails}
                className="flex flex-col gap-3 rounded-lg border border-border bg-surface-hover/40 p-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-heading">Edit expense</span>
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="cursor-pointer text-xs text-muted hover:text-heading"
                  >
                    Cancel
                  </button>
                </div>

                <SearchSelect
                  label="Project"
                  options={projectOptions}
                  value={projectId ?? null}
                  onChange={() => { }}
                  isClearable={false}
                  disabled
                />

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <Label required>Category</Label>
                    <Input
                      list="expense-edit-category-suggestions"
                      value={editForm.category}
                      onChange={(e) => setEditForm((f) => ({ ...f, category: e.target.value }))}
                    />
                    <datalist id="expense-edit-category-suggestions">
                      {SUGGESTED_CATEGORIES.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Label required>Amount (₹)</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={editForm.amount}
                      onChange={(e) => setEditForm((f) => ({ ...f, amount: e.target.value }))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1">
                    <Label required>Date</Label>
                    <Input
                      type="date"
                      value={editForm.date}
                      onChange={(e) => setEditForm((f) => ({ ...f, date: e.target.value }))}
                    />
                  </div>
                  <SearchSelect
                    label="Status"
                    options={STATUS_OPTIONS}
                    value={editForm.status}
                    onChange={(opt) =>
                      setEditForm((f) => ({ ...f, status: opt.value as ExpenseStatus }))
                    }
                    isClearable={false}
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <SearchSelect
                    label="Payment Mode"
                    options={MODE_OPTIONS}
                    value={editForm.mode}
                    onChange={(opt) =>
                      setEditForm((f) => ({ ...f, mode: opt.value as ExpenseMode }))
                    }
                    isClearable={false}
                  />
                  <div className="flex flex-col gap-1">
                    <Label>Vendor</Label>
                    <Input
                      value={editForm.vendor}
                      onChange={(e) => setEditForm((f) => ({ ...f, vendor: e.target.value }))}
                      placeholder="Optional"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <Label>Invoice / Bill No.</Label>
                  <Input
                    value={editForm.invoice}
                    onChange={(e) => setEditForm((f) => ({ ...f, invoice: e.target.value }))}
                    placeholder="Optional"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <Label required>Description</Label>
                  <textarea
                    value={editForm.description}
                    onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                    rows={3}
                    className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <Label>Notes</Label>
                  <textarea
                    value={editForm.notes}
                    onChange={(e) => setEditForm((f) => ({ ...f, notes: e.target.value }))}
                    rows={2}
                    className="w-full resize-none rounded-md border border-border bg-surface px-3 py-2 text-sm text-body outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <Button type="button" size="sm" variant="outline" onClick={() => setIsEditing(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" size="sm" isLoading={updateMutation.isPending}>
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-md border border-border p-2.5 text-xs">
                  <div className="text-muted">Project</div>
                  <div className="truncate text-heading">{projectLabel}</div>

                  <div className="text-muted">Category</div>
                  <div className="truncate text-heading">{expense.category}</div>

                  <div className="flex items-center gap-1.5 text-muted">
                    <Calendar className="size-3.5 shrink-0" /> Date
                  </div>
                  <div className="truncate text-heading">{formatDate(expense.date)}</div>

                  <div className="flex items-center gap-1.5 text-muted">
                    <User className="size-3.5 shrink-0" /> Vendor
                  </div>
                  <div className="truncate text-heading">{expense.vendor ?? "—"}</div>

                  <div className="text-muted">Invoice No.</div>
                  <div className="truncate text-heading">{expense.invoice ?? "—"}</div>

                  <div className="text-muted">Payment Mode</div>
                  <div className="truncate text-heading">{MODE_LABELS[expense.mode]}</div>
                </div>

                <div className="flex flex-col gap-1">
                  <Label className="text-[11px] font-medium text-muted">Description</Label>
                  <p className="text-sm leading-relaxed text-body">{expense.description}</p>
                </div>

                {expense.notes && (
                  <div className="flex flex-col gap-1">
                    <Label className="text-[11px] font-medium text-muted">Notes</Label>
                    <p className="text-sm leading-relaxed text-body">{expense.notes}</p>
                  </div>
                )}
              </>
            )}

            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <Label className="text-[11px] font-medium text-muted">Receipts & Proofs</Label>
              {canWrite && (
                <ExpenseProofDropzone
                  isUploading={uploadProofsMutation.isPending}
                  onUploadFiles={handleUploadProofs}
                />
              )}
              <ExpenseProofsGroup
                proofs={proofs}
                canDelete={canWrite}
                deletingProofId={deletingProofId}
                onDeleteProof={handleDeleteProof}
              />
            </div>
          </div>
        )}
      </SideModal>

      <ConfirmDialog
        open={!!confirmMode}
        title={confirmMode === "hard" ? "Permanently delete expense?" : "Archive this expense?"}
        description={
          confirmMode === "hard"
            ? `${expense?.expenseNo ?? "This expense"} will be permanently deleted and cannot be recovered.`
            : `${expense?.expenseNo ?? "This expense"} will be deactivated and hidden from active expenses.`
        }
        confirmText={confirmMode === "hard" ? "Delete Forever" : "Archive"}
        variant="danger"
        loading={softDeleteMutation.isPending || hardDeleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmMode(null)}
      />
    </>
  );
}

// =============================================================================
// Main Page
// =============================================================================

export default function Expense() {
  const navigate = useNavigate();
  const { currentRole } = useAuthData();
  const canWrite = !!currentRole && WRITE_ROLES.includes(currentRole);

  const [projectFilter, setProjectFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<ExpenseStatus | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [modeFilter, setModeFilter] = useState<ExpenseMode | "all">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [selectedExpense, setSelectedExpense] = useState<{
    id: string;
    projectId: string;
  } | null>(null);
  const [softDeleteTarget, setSoftDeleteTarget] = useState<IExpense | null>(null);
  const softDeleteMutation = useSoftDeleteExpense(softDeleteTarget?.projectId);

  const handleSoftDeleteExpense = async () => {
    if (!softDeleteTarget) return;
    try {
      await softDeleteMutation.mutateAsync(softDeleteTarget._id);
      toast.success("Expense deactivated");
      if (selectedExpense?.id === softDeleteTarget._id) {
        setSelectedExpense(null);
      }
      setSoftDeleteTarget(null);
    } catch (err: any) {
      toast.error(err.message || "Failed to deactivate expense");
    }
  };

  const { data: projectsData, isLoading: isLoadingProjects } = useGetProjectsDropdown();
  const { projectOptions, projectFilterOptions, projectNameById } = useMemo(() => {
    const rawList = Array.isArray(projectsData)
      ? projectsData
      : (projectsData as { projects?: IProjectDropdownItem[]; data?: IProjectDropdownItem[] } | undefined)
        ?.projects ??
      (projectsData as { data?: IProjectDropdownItem[] } | undefined)?.data ??
      [];
    const items = rawList as IProjectDropdownItem[];
    const options: SelectOption[] = items.map((p) => ({
      label: `${p.projectName} (${p.projectCode})`,
      value: p._id,
    }));
    const map = new Map<string, string>();
    items.forEach((p) => map.set(p._id, `${p.projectName} (${p.projectCode})`));
    return {
      projectOptions: options,
      projectFilterOptions: [{ label: "All Projects", value: "all" }, ...options],
      projectNameById: map,
    };
  }, [projectsData]);

  const { data: expensesRes, isLoading, isFetching, isError, error } = useGetExpenses({
    page,
    limit: PAGE_LIMIT,
    projectId: projectFilter !== "all" ? projectFilter : undefined,
    category: categoryFilter !== "all" ? categoryFilter : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    search: search.trim() || undefined,
  });

  const rawExpenses = expensesRes?.data ?? [];
  const totalCount = expensesRes?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_LIMIT));

  const categoryFilterOptions: SelectOption[] = useMemo(() => {
    const dynamic = rawExpenses.map((e) => e.category?.trim()).filter((c): c is string => !!c);
    const merged = Array.from(new Set([...SUGGESTED_CATEGORIES, ...dynamic])).sort((a, b) =>
      a.localeCompare(b)
    );
    return [{ label: "All Categories", value: "all" }, ...merged.map((c) => ({ label: c, value: c }))];
  }, [rawExpenses]);

  const visibleExpenses = useMemo(() => {
    let list = rawExpenses;
    if (modeFilter !== "all") {
      list = list.filter((e) => e.mode === modeFilter);
    }
    if (dateFrom) {
      const fromTs = new Date(`${dateFrom}T00:00:00`).getTime();
      list = list.filter((e) => {
        const ts = new Date(e.date).getTime();
        return !Number.isNaN(ts) && ts >= fromTs;
      });
    }
    if (dateTo) {
      const toTs = new Date(`${dateTo}T23:59:59.999`).getTime();
      list = list.filter((e) => {
        const ts = new Date(e.date).getTime();
        return !Number.isNaN(ts) && ts <= toTs;
      });
    }
    return list;
  }, [rawExpenses, modeFilter, dateFrom, dateTo]);

  const visibleTotalAmount = useMemo(
    () => visibleExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [visibleExpenses]
  );

  const clearFilters = () => {
    setProjectFilter("all");
    setStatusFilter("all");
    setCategoryFilter("all");
    setModeFilter("all");
    setDateFrom("");
    setDateTo("");
    setSearch("");
    setPage(1);
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        id="expenses-heading"
        icon={Receipt}
        title="Expenses"
        description="Log, track, edit, and verify expenses and payment proofs across projects."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              leftIcon={<BarChart3 className="size-4" />}
              onClick={() => navigate("/layout/expenses/analytics")}
            >
              Analytics
            </Button>
            {canWrite && (
              <Button
                type="button"
                leftIcon={<Plus className="size-4" />}
                onClick={() => setIsCreateOpen(true)}
              >
                Add Expense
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
        {/* Advanced Filters */}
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
            options={projectFilterOptions}
            value={projectFilter}
            onChange={(opt) => {
              setProjectFilter(String(opt.value));
              setPage(1);
            }}
            placeholder={isLoadingProjects ? "Loading projects..." : "All Projects"}
            disabled={isLoadingProjects}
            isClearable={false}
          />

          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium">Search</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Description, vendor, invoice..."
                className="pl-8"
              />
            </div>
          </div>

          <SearchSelect
            label="Status"
            options={STATUS_FILTER_OPTIONS}
            value={statusFilter}
            onChange={(opt) => {
              setStatusFilter(opt.value as ExpenseStatus | "all");
              setPage(1);
            }}
            isClearable={false}
          />

          <SearchSelect
            label="Category"
            options={categoryFilterOptions}
            value={categoryFilter}
            onChange={(opt) => {
              setCategoryFilter(String(opt.value));
              setPage(1);
            }}
            isClearable={false}
          />

          <SearchSelect
            label="Payment Mode"
            options={MODE_FILTER_OPTIONS}
            value={modeFilter}
            onChange={(opt) => setModeFilter(opt.value as ExpenseMode | "all")}
            isClearable={false}
          />

          <div className="grid grid-cols-2 gap-2">
            <div className="flex flex-col gap-1">
              <Label className="text-xs font-medium">Date From</Label>
              <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs font-medium">Date To</Label>
              <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
            </div>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={clearFilters} className="mt-1 w-full">
            Clear Filters
          </Button>
        </aside>

        {/* Main Content */}
        <section className="flex flex-col gap-3 lg:col-span-7">
          {/* Status tabs + Summary total */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-1">
            <div className="flex items-center gap-1 overflow-x-auto" role="tablist">
              {STATUS_TABS.map((t) => {
                const active = statusFilter === t.value;
                return (
                  <button
                    key={t.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setStatusFilter(t.value);
                      setPage(1);
                    }}
                    className={cn(
                      "relative shrink-0 cursor-pointer whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors",
                      active ? "text-primary" : "text-muted hover:text-body"
                    )}
                  >
                    {t.label}
                    {active && (
                      <span
                        className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-primary"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="px-1 text-xs text-muted">
              Showing <span className="font-semibold text-heading">{visibleExpenses.length}</span>{" "}
              ({formatCurrency(visibleTotalAmount)})
            </div>
          </div>

          {isError && (
            <Notice tone="danger" title="Unable to load expenses">
              <span>{error?.message ?? "Something went wrong"}</span>
            </Notice>
          )}

          {!isError && (
            <>
              {/* Desktop table */}
              <div className="hidden sm:block">
                <TableContainer ariaLabel="Expenses list" caption="List of organization and project expenses">
                  <THead>
                    <tr>
                      <Th className="w-14">S.No</Th>
                      <Th>Expense No.</Th>
                      <Th>Project</Th>
                      <Th>Category</Th>
                      <Th>Vendor</Th>
                      <Th>Date</Th>
                      <Th>Mode</Th>
                      <Th>Amount</Th>
                      <Th>Status</Th>
                      <Th className="text-right">Actions</Th>
                    </tr>
                  </THead>
                  <TBody>
                    {isLoading ? (
                      Array.from({ length: 5 }).map((_, i) => (
                        <tr key={i}>
                          <Td colSpan={10}>
                            <Skeleton className="h-5 w-full" />
                          </Td>
                        </tr>
                      ))
                    ) : visibleExpenses.length === 0 ? (
                      <tr>
                        <Td colSpan={10} className="text-center text-muted">
                          No expenses match the current filters.
                        </Td>
                      </tr>
                    ) : (
                      visibleExpenses.map((exp: IExpense, idx: number) => (
                        <Tr
                          key={exp._id}
                          onClick={() =>
                            setSelectedExpense({ id: exp._id, projectId: exp.projectId })
                          }
                          ariaLabel={`View expense ${exp.expenseNo}`}
                        >
                          <Td className="text-muted">{(page - 1) * PAGE_LIMIT + idx + 1}</Td>
                          <Td className="font-medium text-heading">{exp.expenseNo}</Td>
                          <Td className="max-w-[160px] truncate">
                            {projectNameById.get(exp.projectId) ?? "—"}
                          </Td>
                          <Td className="max-w-[120px] truncate">{exp.category}</Td>
                          <Td className="max-w-[140px] truncate">{exp.vendor ?? "—"}</Td>
                          <Td>{formatDate(exp.date)}</Td>
                          <Td>{MODE_LABELS[exp.mode]}</Td>
                          <Td className="font-medium text-heading">{formatCurrency(exp.amount)}</Td>
                          <Td>
                            <StatusBadge status={exp.status} />
                          </Td>
                          <Td className="text-right">
                            {canWrite ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                leftIcon={<Trash2 className="size-3.5" />}
                                className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                                isLoading={
                                  softDeleteMutation.isPending && softDeleteTarget?._id === exp._id
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSoftDeleteTarget(exp);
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
                {isLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))
                ) : visibleExpenses.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-surface px-4 py-10 text-center text-sm text-muted">
                    No expenses match the current filters.
                  </div>
                ) : (
                  visibleExpenses.map((exp: IExpense, idx: number) => (
                    <div
                      key={exp._id}
                      onClick={() => setSelectedExpense({ id: exp._id, projectId: exp.projectId })}
                      className="flex cursor-pointer flex-col gap-1.5 rounded-xl border border-border bg-surface p-3 shadow-sm active:bg-surface-hover"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-heading">
                          #{(page - 1) * PAGE_LIMIT + idx + 1} · {exp.expenseNo}
                        </span>
                        <StatusBadge status={exp.status} />
                      </div>
                      <p className="truncate text-xs text-body">
                        {exp.category} · {projectNameById.get(exp.projectId) ?? "Project"}
                      </p>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-heading">
                          {formatCurrency(exp.amount)}
                        </span>
                        <span className="text-[11px] text-muted">{formatDate(exp.date)}</span>
                      </div>
                      {canWrite && (
                        <div className="mt-1 flex justify-end">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            leftIcon={<Trash2 className="size-3.5" />}
                            className="h-7 px-2 text-xs text-danger hover:bg-danger/10"
                            isLoading={
                              softDeleteMutation.isPending && softDeleteTarget?._id === exp._id
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              setSoftDeleteTarget(exp);
                            }}
                          >
                            Soft Delete
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-2.5 text-xs text-muted">
                  <span>
                    Page {page} of {totalPages} ({totalCount} total)
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<ChevronLeft className="size-3.5" />}
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Prev
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      rightIcon={<ChevronRight className="size-3.5" />}
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
          {isFetching && !isLoading && (
            <p className="text-right text-[11px] text-muted">Refreshing…</p>
          )}
        </section>
      </div>

      <CreateExpenseModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        defaultProjectId={projectFilter}
        projectOptions={projectOptions}
        isLoadingProjects={isLoadingProjects}
        onCreated={(createdProjectId) => {
          setProjectFilter(createdProjectId);
          setPage(1);
        }}
      />

      <ExpenseDetailModal
        isOpen={!!selectedExpense}
        onClose={() => setSelectedExpense(null)}
        projectId={selectedExpense?.projectId}
        expenseId={selectedExpense?.id}
        projectOptions={projectOptions}
        projectNameById={projectNameById}
        canWrite={canWrite}
      />

      <ConfirmDialog
        open={!!softDeleteTarget}
        title="Deactivate expense?"
        description={
          softDeleteTarget
            ? `${softDeleteTarget.expenseNo} will be deactivated (soft deleted) and hidden from active lists.`
            : "This expense will be deactivated."
        }
        confirmText="Deactivate"
        variant="danger"
        loading={softDeleteMutation.isPending}
        onConfirm={() => void handleSoftDeleteExpense()}
        onCancel={() => setSoftDeleteTarget(null)}
      />
    </div>
  );
}
