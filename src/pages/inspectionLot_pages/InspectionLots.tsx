import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ClipboardCheck, Plus, Search, X, MapPin,
  Paperclip, ShieldCheck, FileText, ChevronRight, Lock,
} from 'lucide-react';

import { toast } from '../../components/ui/toast/Toast';
import { useAuthData } from '../../hooks/useAuthData';
import {
  useGetInspectionLots, useCreateInspectionLot, useUpdateInspectionLotDraft,
  useReleaseInspectionLot, LotStatus, type IInspectionLot, type ILotStatus,
} from '../../api_service/inspectionLot_api/inspectionLotApi';
import { Label } from '../../components/ui/Label';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------
const WRITE_ROLES = ['owner', 'admin', 'cto'];

// Extend this list as you add more lifecycle gates
const GATE_OPTIONS = [
  { gateId: 'FDN-09', lotType: 'Foundation' },
  { gateId: 'SUP-11', lotType: 'Superstructure' },
  { gateId: 'ARC-13', lotType: 'Finishes / MEP' },
];

const STATUS_META: Record<ILotStatus, { label: string; cls: string; dot: string }> = {
  DRAFT: { label: 'Draft', cls: 'bg-warning/10 text-warning', dot: 'bg-warning' },
  RELEASED: { label: 'Released', cls: 'bg-success/10 text-success', dot: 'bg-success' },
  BLOCKED: { label: 'Blocked', cls: 'bg-danger/10 text-danger', dot: 'bg-danger' },
};

const fieldCls =
  'w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-body placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary disabled:opacity-60';

const fmtDate = (d?: string | Date | null) =>
  d
    ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';

// ---------------------------------------------------------------------------
// Small pieces
// ---------------------------------------------------------------------------
const StatusBadge = ({ status }: { status: ILotStatus }) => {
  const m = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${m.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
};

const StatTile = ({
  label,
  value,
  dot,
  active,
  onClick,
}: {
  label: string;
  value: number;
  dot?: string;
  active: boolean;
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`rounded-xl border p-3 text-left transition-colors ${active ? 'border-primary bg-primary/5' : 'border-border bg-surface hover:bg-surface-hover'
      }`}
  >
    <div className="flex items-center gap-2 text-xs font-medium text-muted">
      {dot && <span className={`h-2 w-2 rounded-full ${dot}`} />}
      {label}
    </div>
    <div className="mt-1 text-2xl font-semibold text-heading">{value}</div>
  </button>
);

const Meta = ({ label, value }: { label: string; value?: string | null }) => (
  <div>
    <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
    <div className="mt-0.5 text-sm text-body">{value || '—'}</div>
  </div>
);

// ---------------------------------------------------------------------------
// Create modal
// ---------------------------------------------------------------------------
const CreateLotModal = ({ projectId, onClose }: { projectId?: string; onClose: () => void }) => {
  const create = useCreateInspectionLot(projectId);
  const [gateId, setGateId] = useState(GATE_OPTIONS[0].gateId);
  const [location, setLocation] = useState('');
  const [drawingRev, setDrawingRev] = useState('');
  const [itpRef, setItpRef] = useState('');
  const [criteriaRef, setCriteriaRef] = useState('');

  const lotType = GATE_OPTIONS.find((g) => g.gateId === gateId)?.lotType ?? '';

  const submit = async () => {
    if (!location.trim()) return toast.error('Location is required');
    try {
      await create.mutateAsync({
        gateId,
        lotType,
        location: location.trim(),
        drawingRev: drawingRev.trim() || undefined,
        itpRef: itpRef.trim() || undefined,
        criteriaRef: criteriaRef.trim() || undefined,
      });
      toast.success('Inspection lot created');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to create inspection lot');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4">
      <div className="flex max-h-[92vh] w-full flex-col rounded-t-2xl border border-border bg-surface shadow-xl sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-heading">New inspection lot</h2>
            <p className="text-xs text-muted">Created as a draft. Release it after sign-off.</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Lifecycle gate</Label>
              <select className={fieldCls} value={gateId} onChange={(e) => setGateId(e.target.value)}>
                {GATE_OPTIONS.map((g) => (
                  <option key={g.gateId} value={g.gateId}>
                    {g.gateId}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Lot type</Label>
              <input className={fieldCls} value={lotType} disabled readOnly />
            </div>
          </div>

          <div>
            <Label>Location *</Label>
            <input
              className={fieldCls}
              placeholder="e.g. Footing F12, 3rd Floor Slab"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <Label>Drawing rev</Label>
              <input className={fieldCls} placeholder="Rev C" value={drawingRev} onChange={(e) => setDrawingRev(e.target.value)} />
            </div>
            <div>
              <Label>ITP ref</Label>
              <input className={fieldCls} placeholder="ITP-014" value={itpRef} onChange={(e) => setItpRef(e.target.value)} />
            </div>
            <div>
              <Label>Criteria ref</Label>
              <input className={fieldCls} placeholder="IS 456 cl. 13" value={criteriaRef} onChange={(e) => setCriteriaRef(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <Button onClick={onClose} disabled={create.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={create.isPending}>
            {create.isPending ? 'Creating…' : 'Create lot'}
          </Button>
        </div>
      </div>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Detail drawer (mounted per lot, so hooks get a stable lotId)
// ---------------------------------------------------------------------------
const LotDrawer = ({
  lot,
  projectId,
  canWrite,
  onClose,
}: {
  lot: IInspectionLot;
  projectId?: string;
  canWrite: boolean;
  onClose: () => void;
}) => {
  const navigate = useNavigate();
  const update = useUpdateInspectionLotDraft(projectId, lot._id);
  const release = useReleaseInspectionLot(projectId, lot._id);

  const isDraft = lot.status === LotStatus.DRAFT;
  const editable = canWrite && isDraft;

  const [form, setForm] = useState({
    location: lot.location,
    drawingRev: lot.drawingRev ?? '',
    itpRef: lot.itpRef ?? '',
    criteriaRef: lot.criteriaRef ?? '',
    notes: lot.notes ?? '',
  });
  const [role, setRole] = useState('');
  const [reg, setReg] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const dirty =
    form.location !== lot.location ||
    form.drawingRev !== (lot.drawingRev ?? '') ||
    form.itpRef !== (lot.itpRef ?? '') ||
    form.criteriaRef !== (lot.criteriaRef ?? '') ||
    form.notes !== (lot.notes ?? '');

  const save = async () => {
    if (!form.location.trim()) return toast.error('Location is required');
    try {
      await update.mutateAsync({ ...form, location: form.location.trim() });
      toast.success('Draft updated');
    } catch (err: any) {
      toast.error(err.message || 'Failed to update draft');
    }
  };

  const doRelease = async () => {
    if (!role.trim() || !reg.trim()) return toast.error('Role and registration number are required');
    try {
      await release.mutateAsync({ role: role.trim(), registrationNumber: reg.trim() });
      toast.success('Lot released');
      onClose();
    } catch (err: any) {
      toast.error(err.message || 'Failed to release lot');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <aside className="flex h-full w-full flex-col bg-surface shadow-2xl sm:max-w-md">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-table-header px-2 py-0.5 text-xs font-semibold text-heading">
                {lot.gateId}
              </span>
              <StatusBadge status={lot.status} />
            </div>
            <h2 className="mt-2 truncate text-base font-semibold text-heading">{lot.location}</h2>
            <p className="text-xs text-muted">
              {lot.lotType} · Created {fmtDate(lot.createdAt)}
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-muted hover:bg-surface-hover">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          {/* Details */}
          <section className="space-y-4">
            <h3 className="text-sm font-semibold text-heading">Lot details</h3>
            {editable ? (
              <div className="space-y-3">
                <div>
                  <Label>Location</Label>
                  <input className={fieldCls} value={form.location} onChange={set('location')} />
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <Label>Drawing rev</Label>
                    <input className={fieldCls} value={form.drawingRev} onChange={set('drawingRev')} />
                  </div>
                  <div>
                    <Label>ITP ref</Label>
                    <input className={fieldCls} value={form.itpRef} onChange={set('itpRef')} />
                  </div>
                  <div>
                    <Label>Criteria ref</Label>
                    <input className={fieldCls} value={form.criteriaRef} onChange={set('criteriaRef')} />
                  </div>
                </div>
                <div>
                  <Label>Notes</Label>
                  <textarea rows={3} className={fieldCls} value={form.notes} onChange={set('notes')} />
                </div>
                <Button onClick={save} disabled={!dirty || update.isPending}>
                  {update.isPending ? 'Saving…' : 'Save changes'}
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                <Meta label="Drawing rev" value={lot.drawingRev} />
                <Meta label="ITP ref" value={lot.itpRef} />
                <Meta label="Criteria ref" value={lot.criteriaRef} />
                <Meta label="Last updated" value={fmtDate(lot.updatedAt)} />
                <div className="col-span-2">
                  <Meta label="Notes" value={lot.notes} />
                </div>
              </div>
            )}
          </section>

          {/* Evidence */}
          <section className="rounded-xl border border-border p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-heading">
                <Paperclip className="h-4 w-4 text-muted" />
                Evidence
              </div>
              <span className="text-sm text-body">{lot.evidenceIds?.length ?? 0} attached</span>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate(`/project-layout/${projectId}/evidence?contextKind=lot&contextRefId=${lot._id}`)
              }
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
            >
              View in Evidence <ChevronRight className="h-4 w-4" />
            </button>
          </section>

          {/* Sign-off */}
          {lot.signOff ? (
            <section className="rounded-xl border border-success/30 bg-success/5 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-success">
                <ShieldCheck className="h-4 w-4" />
                Signed off
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Meta label="Name" value={lot.signOff.actorName} />
                <Meta label="Role" value={lot.signOff.actorRole} />
                <Meta label="Registration no." value={lot.signOff.actorReg} />
                <Meta label="Signed on" value={fmtDate(lot.signOff.signedAt)} />
              </div>
            </section>
          ) : canWrite && isDraft ? (
            <section className="rounded-xl border border-border p-4">
              <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-heading">
                <FileText className="h-4 w-4 text-muted" />
                Release lot
              </div>
              <p className="mb-3 text-xs text-muted">
                Releasing records your sign-off and locks this lot from further edits.
              </p>
              <div className="space-y-3">
                <div>
                  <Label>Your professional role</Label>
                  <input className={fieldCls} placeholder="e.g. Site Engineer" value={role} onChange={(e) => setRole(e.target.value)} />
                </div>
                <div>
                  <Label>Registration number</Label>
                  <input className={fieldCls} placeholder="e.g. COA/2015/12345" value={reg} onChange={(e) => setReg(e.target.value)} />
                </div>
                <Button
                  leftIcon={<Lock size={16} className="mr-1.5" />}
                  onClick={doRelease}
                  isLoading={release.isPending}
                  disabled={release.isPending || dirty}
                >
                  Sign off & release
                </Button>
                {dirty && <p className="text-xs text-warning">Save your changes before releasing.</p>}
              </div>
            </section>
          ) : null}
        </div>
      </aside>
    </div>
  );
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
const InspectionLots = () => {
  const { projectId } = useParams();
  const { currentRole } = useAuthData();
  const canWrite = WRITE_ROLES.includes(currentRole ?? '');

  const { data: lots = [], isLoading, isError, error, refetch } = useGetInspectionLots(projectId);

  const [search, setSearch] = useState('');
  const [gate, setGate] = useState('ALL');
  const [status, setStatus] = useState<'ALL' | ILotStatus>('ALL');
  const [creating, setCreating] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const counts = useMemo(
    () => ({
      ALL: lots.length,
      DRAFT: lots.filter((l) => l.status === 'DRAFT').length,
      RELEASED: lots.filter((l) => l.status === 'RELEASED').length,
      BLOCKED: lots.filter((l) => l.status === 'BLOCKED').length,
    }),
    [lots]
  );

  const gates = useMemo(() => Array.from(new Set(lots.map((l) => l.gateId))).sort(), [lots]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lots.filter(
      (l) =>
        (gate === 'ALL' || l.gateId === gate) &&
        (status === 'ALL' || l.status === status) &&
        (!q ||
          l.location.toLowerCase().includes(q) ||
          l.gateId.toLowerCase().includes(q) ||
          (l.itpRef ?? '').toLowerCase().includes(q))
    );
  }, [lots, search, gate, status]);

  const selected = lots.find((l) => l._id === selectedId) ?? null;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={ClipboardCheck}
        title="Inspection Lots"
        description="Hold-point lots per lifecycle gate, with evidence and engineer sign-off."
        action={
          canWrite ? (
            <Button
              leftIcon={<Plus size={16} className="mr-1.5" />}

              onClick={() => setCreating(true)}>
              New lot
            </Button>
          ) : undefined
        }
      />

      {/* Status tiles double as filters */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="All lots" value={counts.ALL} active={status === 'ALL'} onClick={() => setStatus('ALL')} />
        <StatTile label="Draft" value={counts.DRAFT} dot={STATUS_META.DRAFT.dot} active={status === 'DRAFT'} onClick={() => setStatus('DRAFT')} />
        <StatTile label="Released" value={counts.RELEASED} dot={STATUS_META.RELEASED.dot} active={status === 'RELEASED'} onClick={() => setStatus('RELEASED')} />
        <StatTile label="Blocked" value={counts.BLOCKED} dot={STATUS_META.BLOCKED.dot} active={status === 'BLOCKED'} onClick={() => setStatus('BLOCKED')} />
      </div>

      <Card className="p-0">
        {/* Toolbar */}
        <div className="flex flex-col gap-2 border-b border-border p-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              className={`${fieldCls} pl-9`}
              placeholder="Search location, gate or ITP ref…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className={`${fieldCls} sm:w-44`} value={gate} onChange={(e) => setGate(e.target.value)}>
            <option value="ALL">All gates</option>
            {gates.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        {/* States */}
        {isLoading ? (
          <div className="space-y-2 p-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-table-header" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-10 text-center">
            <p className="text-sm text-danger">{error.message}</p>
            <Button onClick={() => refetch()} className="mt-3">
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-12 text-center">
            <div className="rounded-xl bg-table-header p-3 text-muted">
              <ClipboardCheck className="h-6 w-6" />
            </div>
            <p className="text-sm font-medium text-heading">
              {lots.length === 0 ? 'No inspection lots yet' : 'No lots match your filters'}
            </p>
            <p className="text-xs text-muted">
              {lots.length === 0 && canWrite
                ? 'Create the first lot for a lifecycle gate.'
                : 'Try clearing the search or filters.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-table-header text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">Gate</th>
                    <th className="px-4 py-3 font-medium">Location</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Drawing / ITP</th>
                    <th className="px-4 py-3 font-medium">Evidence</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((l) => (
                    <tr
                      key={l._id}
                      onClick={() => setSelectedId(l._id)}
                      className="cursor-pointer hover:bg-surface-hover"
                    >
                      <td className="px-4 py-3 font-semibold text-heading">{l.gateId}</td>
                      <td className="px-4 py-3 text-body">{l.location}</td>
                      <td className="px-4 py-3 text-muted">{l.lotType}</td>
                      <td className="px-4 py-3 text-muted">
                        {[l.drawingRev, l.itpRef].filter(Boolean).join(' · ') || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 text-muted">
                          <Paperclip className="h-3.5 w-3.5" />
                          {l.evidenceIds?.length ?? 0}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={l.status} />
                      </td>
                      <td className="px-4 py-3 text-muted">{fmtDate(l.createdAt)}</td>
                      <td className="pr-3 text-muted">
                        <ChevronRight className="h-4 w-4" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="divide-y divide-border md:hidden">
              {filtered.map((l) => (
                <button
                  key={l._id}
                  type="button"
                  onClick={() => setSelectedId(l._id)}
                  className="flex w-full flex-col gap-2 p-4 text-left active:bg-surface-hover"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-table-header px-2 py-0.5 text-xs font-semibold text-heading">
                      {l.gateId}
                    </span>
                    <StatusBadge status={l.status} />
                  </div>
                  <div className="flex items-center gap-1.5 text-sm font-medium text-heading">
                    <MapPin className="h-4 w-4 text-muted" />
                    {l.location}
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted">
                    <span>{l.lotType}</span>
                    <span className="inline-flex items-center gap-1">
                      <Paperclip className="h-3 w-3" />
                      {l.evidenceIds?.length ?? 0} · {fmtDate(l.createdAt)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </Card>

      {creating && <CreateLotModal projectId={projectId} onClose={() => setCreating(false)} />}
      {selected && (
        <LotDrawer
          key={selected._id}
          lot={selected}
          projectId={projectId}
          canWrite={canWrite}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
};

export default InspectionLots;