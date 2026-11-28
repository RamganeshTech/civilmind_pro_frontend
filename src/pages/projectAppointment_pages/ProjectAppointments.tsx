import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  AlertTriangle,
  BadgeCheck,
  CalendarClock,
  ClipboardCheck,
  Compass,
  Building2,
  Flame,
  HardHat,
  Plus,
  ShieldCheck,
  UserPlus,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';

// ⚠️ Adjust these import paths to your project structure
import { PageHeader } from '../../components/ui/PageHeader';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { SearchSelect, type SelectOption } from '../../components/ui/SearchSelect';
import { useGetAllUsersDropDown, type UserData } from '../../api_service/auth_api/authApi';

import { useAuthData } from '../../hooks/useAuthData';
import {
  ProfessionalRole,
  useGetAppointments,
  useGetAppointmentById,
  useCreateAppointment,
  useVerifyAppointment,
  type IAppointment,
  type IProfessionalRole,
  type ICreateAppointmentInput
} from '../../api_service/projectAppointment_api/projectAppointmentApi';
import { toast } from '../../components/ui/toast/Toast';

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
const WRITE_ROLES = ['owner', 'admin', 'cto'];
const EXPIRY_WARNING_DAYS = 30;

const ROLE_ICONS: Record<IProfessionalRole, LucideIcon> = {
  [ProfessionalRole.RA_RE]: Compass,
  [ProfessionalRole.RSE]: Building2,
  [ProfessionalRole.RCE]: HardHat,
  [ProfessionalRole.QUALITY_AUDITOR]: ClipboardCheck,
  [ProfessionalRole.FIRE_LIFE_SAFETY_CONSULTANT]: Flame,
  [ProfessionalRole.MEP_LEAD]: Wrench,
};

type AppointmentStatus = 'verified' | 'expiring' | 'expired' | 'pending';

const STATUS_META: Record<AppointmentStatus, { label: string; className: string }> = {
  verified: { label: 'Verified', className: 'bg-success/10 text-success border-success/30' },
  expiring: { label: 'Expiring soon', className: 'bg-warning/10 text-warning border-warning/30' },
  expired: { label: 'Expired', className: 'bg-danger/10 text-danger border-danger/30' },
  pending: { label: 'Pending verification', className: 'bg-accent/10 text-accent border-accent/30' },
};

const toDate = (v?: string | Date | null) => (v ? new Date(v) : null);

const formatDate = (v?: string | Date | null) => {
  const d = toDate(v);
  return d
    ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '—';
};

const personName = (v: string | { _id: string; userName: string } | null | undefined) =>
  v && typeof v === 'object' ? v.userName : null;

const getStatus = (a: IAppointment): AppointmentStatus => {
  const to = toDate(a.validTo);
  const now = new Date();
  if (to && to < now) return 'expired';
  if (!a.isValid || !a.verifiedAt) return 'pending';
  if (to) {
    const days = (to.getTime() - now.getTime()) / 86_400_000;
    if (days <= EXPIRY_WARNING_DAYS) return 'expiring';
  }
  return 'verified';
};

const StatusBadge = ({ status }: { status: AppointmentStatus }) => (
  <span
    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${STATUS_META[status].className}`}
  >
    {STATUS_META[status].label}
  </span>
);

// ─────────────────────────────────────────────────────────────
// Lightweight modal (swap with your own if you have one)
// ─────────────────────────────────────────────────────────────
const Modal = ({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) => (
  <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4">
    <div className="flex max-h-[92vh] w-full flex-col rounded-t-xl border border-border bg-surface shadow-xl sm:max-w-lg sm:rounded-xl">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="text-base font-semibold text-heading">{title}</h3>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-muted hover:bg-surface-hover hover:text-heading"
          aria-label="Close"
        >
          <X size={18} />
        </button>
      </div>
      <div className="overflow-y-auto p-4">{children}</div>
    </div>
  </div>
);

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div>
    <p className="text-xs uppercase tracking-wide text-muted">{label}</p>
    <p className="mt-0.5 text-sm text-body">{value || '—'}</p>
  </div>
);

// ─────────────────────────────────────────────────────────────
// Verify button (hook is bound to an appointmentId, so it lives in its own component)
// ─────────────────────────────────────────────────────────────
const VerifyButton = ({
  projectId,
  appointmentId,
  onDone,
}: {
  projectId?: string;
  appointmentId: string;
  onDone?: () => void;
}) => {
  const verify = useVerifyAppointment(projectId, appointmentId);


  const handleVerify = async () => {
    try {
      await verify.mutateAsync();
      toast.success('Appointment verified successfully');
      onDone?.();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to verify appointment');
    }
  };



  return (
    <div className="space-y-2">
      <Button
        // onClick={() => verify.mutate(undefined, { onSuccess: () => onDone?.() })}
        onClick={handleVerify}
        leftIcon={<ShieldCheck size={16} className="mr-1.5" />}
        isLoading={verify.isPending}
      >

        {verify.isPending ? 'Verifying…' : 'Verify appointment'}
      </Button>
      {verify.isError && <p className="text-sm text-danger">{verify.error.message}</p>}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────
// Create form
// ─────────────────────────────────────────────────────────────
interface FormState {
  userId: string;            // NEW — id of the selected user (optional link)

  role: IProfessionalRole | '';
  name: string;
  registrationNumber: string;
  validFrom: string;
  validTo: string;
  scopeNotes: string;
}

const emptyForm = (role: IProfessionalRole | '' = ''): FormState => ({
  userId: '',

  role,
  name: '',
  registrationNumber: '',
  validFrom: '',
  validTo: '',
  scopeNotes: '',
});

const CreateAppointmentModal = ({
  projectId,
  organizationId,       // NEW — needed to scope the user dropdown

  initialRole,
  filledRoles,
  onClose,
}: {
  projectId?: string;
  organizationId: string;

  initialRole: IProfessionalRole | '';
  filledRoles: Set<IProfessionalRole>;
  onClose: () => void;
}) => {
  const [form, setForm] = useState<FormState>(emptyForm(initialRole));
  const create = useCreateAppointment(projectId);

  // NEW — users for this organization, for the "pick an existing user" dropdown
  const { data: users = [], isLoading: isLoadingUsers } = useGetAllUsersDropDown({
    organizationId,
  });


  const set = (k: keyof FormState) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  // NEW — selecting a user prefills the name (still editable afterwards)
  const handleUserSelect = (option: SelectOption) => {
    const userId = option?.value ? String(option.value) : '';
    const selectedUser = users.find((u: UserData) => u._id === userId);
    setForm((f) => ({
      ...f,
      userId,
      name: selectedUser?.userName ?? f.name,
    }));
  };

  const userOptions: SelectOption[] = users.map((u: UserData) => ({
    value: u._id,
    label: u.userName,
  }));


  const dateError =
    form.validFrom && form.validTo && form.validTo < form.validFrom
      ? 'Valid-to date cannot be before valid-from date'
      : null;

  const canSubmit =
    !!form.role &&
    form.name.trim() &&
    form.registrationNumber.trim() &&
    !dateError &&
    !create.isPending;

  const submit = () => {
    if (!canSubmit || !form.role) return;
    const payload: ICreateAppointmentInput = {
      role: form.role,
      name: form.name.trim(),
      registrationNumber: form.registrationNumber.trim(),
      ...(form.validFrom && { validFrom: form.validFrom }),
      ...(form.validTo && { validTo: form.validTo }),
      ...(form.scopeNotes.trim() && { scopeNotes: form.scopeNotes.trim() }),
    };
    create.mutate(payload, { onSuccess: onClose });
  };

  const roleOptions = Object.values(ProfessionalRole).map((r) => ({ value: r, label: r }));
  const roleAlreadyFilled = form.role && filledRoles.has(form.role);

  return (
    <Modal title="New appointment" onClose={onClose}>
      <div className="space-y-4">



        {/* NEW — user dropdown, shown before the role dropdown */}
        <div>
          <Label>Select user</Label>
          <SearchSelect
            options={userOptions}
            value={form.userId}
            onChange={handleUserSelect}
            placeholder={isLoadingUsers ? 'Loading users…' : 'Search a user (optional)'}
          />
          <p className="mt-1 text-xs text-muted">
            Picking a user fills in the name below — you can still edit it.
          </p>
        </div>


        <div>
          <Label>Professional role *</Label>
          <SearchSelect
            options={roleOptions}
            value={form.role}
            // onChange={(v: string) => set('role')(v)}
            // onChange={(option: SelectOption) => set('role')(option.value)}
            onChange={(option: SelectOption) => set('role')(String(option.value))}

            placeholder="Select role"
          />
          {roleAlreadyFilled && (
            <p className="mt-1.5 flex items-start gap-1.5 text-xs text-warning">
              <AlertTriangle size={14} className="mt-px shrink-0" />
              This role already has an active appointment on this project.
            </p>
          )}
        </div>

        <div>
          <Label>Full name *</Label>
          <Input
            value={form.name}
            onChange={(e) => set('name')(e.target.value)}
            placeholder="e.g. Er. R. Karthik"
          />
        </div>

        <div>
          <Label>Registration number *</Label>
          <Input
            value={form.registrationNumber}
            onChange={(e) => set('registrationNumber')(e.target.value)}
            placeholder="Council / licence number"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Valid from</Label>
            <Input
              type="date"
              value={form.validFrom}
              onChange={(e) => set('validFrom')(e.target.value)}
            />
          </div>
          <div>
            <Label>Valid to</Label>
            <Input
              type="date"
              value={form.validTo}
              onChange={(e) => set('validTo')(e.target.value)}
            />
          </div>
        </div>
        {dateError && <p className="-mt-2 text-xs text-danger">{dateError}</p>}

        <div>
          <Label>Scope notes</Label>
          <textarea
            rows={3}
            value={form.scopeNotes}
            onChange={(e) => set('scopeNotes')(e.target.value)}
            placeholder="Responsibilities or limits of this appointment"
            className="w-full rounded-lg border border-border bg-page px-3 py-2 text-sm text-body placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </div>

        {create.isError && <p className="text-sm text-danger">{create.error.message}</p>}

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={!canSubmit}>
            {create.isPending ? 'Saving…' : 'Create appointment'}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

// ─────────────────────────────────────────────────────────────
// Detail modal
// ─────────────────────────────────────────────────────────────
const AppointmentDetailModal = ({
  projectId,
  appointmentId,
  canWrite,
  onClose,
}: {
  projectId?: string;
  appointmentId: string;
  canWrite: boolean;
  onClose: () => void;
}) => {
  const { data: a, isLoading, error } = useGetAppointmentById(projectId, appointmentId);

  return (
    <Modal title="Appointment details" onClose={onClose}>
      {isLoading && <p className="text-sm text-muted">Loading…</p>}
      {error && <p className="text-sm text-danger">{error.message}</p>}
      {a && (
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-lg font-semibold text-heading">{a.name}</p>
              <p className="text-sm text-muted">{a.role}</p>
            </div>
            <StatusBadge status={getStatus(a)} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Registration no." value={a.registrationNumber} />
            <Field label="Linked user" value={personName(a.userId)} />
            <Field label="Valid from" value={formatDate(a.validFrom)} />
            <Field label="Valid to" value={formatDate(a.validTo)} />
            <Field label="Verified by" value={personName(a.verifiedBy)} />
            <Field label="Verified on" value={formatDate(a.verifiedAt)} />
            <Field label="Created by" value={personName(a.createdBy)} />
            <Field label="Created on" value={formatDate(a.createdAt)} />
          </div>

          <Field label="Scope notes" value={a.scopeNotes} />

          {canWrite && !a.verifiedAt && (
            <div className="border-t border-border pt-4">
              <VerifyButton projectId={projectId} appointmentId={a._id} />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

// ─────────────────────────────────────────────────────────────
// Role card
// ─────────────────────────────────────────────────────────────
const RoleCard = ({
  role,
  appointments,
  canWrite,
  onAppoint,
  onOpen,
}: {
  role: IProfessionalRole;
  appointments: IAppointment[];
  canWrite: boolean;
  onAppoint: (role: IProfessionalRole) => void;
  onOpen: (id: string) => void;
}) => {
  const Icon = ROLE_ICONS[role];

  return (
    <Card className="flex flex-col p-0">
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon size={18} />
        </div>
        <h3 className="text-sm font-semibold leading-tight text-heading">{role}</h3>
      </div>

      <div className="flex-1 space-y-2 p-3">
        {appointments.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-6 text-center">
            <p className="text-sm text-muted">No one appointed</p>
            {canWrite && (
              <Button variant="outline" leftIcon={<UserPlus size={15} className="mr-1.5" />} onClick={() => onAppoint(role)}>

                Appoint
              </Button>
            )}
          </div>
        ) : (
          appointments.map((a) => (
            <button
              key={a._id}
              type="button"
              onClick={() => onOpen(a._id)}
              className="w-full cursor-pointer rounded-lg border border-border bg-page p-3 text-left transition hover:bg-surface-hover"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-heading">{a.name}</p>
                <StatusBadge status={getStatus(a)} />
              </div>
              <p className="mt-1 text-xs text-muted">Reg. {a.registrationNumber || '—'}</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                <CalendarClock size={13} />
                {formatDate(a.validFrom)} → {formatDate(a.validTo)}
              </p>
            </button>
          ))
        )}
      </div>
    </Card>
  );
};

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────
const ProjectAppointments = () => {
  const { projectId } = useParams();
  const { currentRole, organizationId } = useAuthData();
  const canWrite = !!currentRole && WRITE_ROLES.includes(currentRole);

  const { data: appointments = [], isLoading, error } = useGetAppointments(projectId);

  const [createRole, setCreateRole] = useState<IProfessionalRole | '' | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const active = useMemo(() => appointments.filter((a) => a.isActive), [appointments]);

  const byRole = useMemo(() => {
    const map = new Map<IProfessionalRole, IAppointment[]>();
    Object.values(ProfessionalRole).forEach((r) => map.set(r, []));
    active.forEach((a) => map.get(a.role)?.push(a));
    return map;
  }, [active]);

  const filledRoles = useMemo(
    () => new Set([...byRole.entries()].filter(([, v]) => v.length).map(([k]) => k)),
    [byRole]
  );

  const stats = useMemo(() => {
    const statuses = active.map(getStatus);
    return {
      filled: filledRoles.size,
      total: byRole.size,
      verified: statuses.filter((s) => s === 'verified' || s === 'expiring').length,
      attention: statuses.filter((s) => s !== 'verified').length,
    };
  }, [active, filledRoles, byRole]);

  return (
    <div className="space-y-4">
      <PageHeader
        icon={BadgeCheck}
        title="Appointments"
        description="Statutory professionals appointed to this project and their registration validity"
        action={
          canWrite ? (
            <Button
              leftIcon={<Plus size={16} className="mr-1.5" />}
              onClick={() => setCreateRole('')}>

              New appointment
            </Button>
          ) : undefined
        }
      />

      {/* Summary strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: 'Roles filled', value: `${stats.filled} / ${stats.total}` },
          { label: 'Verified', value: stats.verified },
          { label: 'Needs attention', value: stats.attention },
        ].map((s) => (
          <Card key={s.label} className="px-4 py-3">
            <p className="text-xs uppercase tracking-wide text-muted">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold text-heading">{s.value}</p>
          </Card>
        ))}
      </div>

      {isLoading && <p className="text-sm text-muted">Loading appointments…</p>}
      {error && <p className="text-sm text-danger">{error.message}</p>}

      {!isLoading && !error && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[...byRole.entries()].map(([role, list]) => (
            <RoleCard
              key={role}
              role={role}
              appointments={list}
              canWrite={canWrite}
              onAppoint={(r) => setCreateRole(r)}
              onOpen={setOpenId}
            />
          ))}
        </div>
      )}

      {createRole !== null && (
        <CreateAppointmentModal
          projectId={projectId}
          organizationId={organizationId}
          initialRole={createRole}
          filledRoles={filledRoles}
          onClose={() => setCreateRole(null)}
        />
      )}

      {openId && (
        <AppointmentDetailModal
          projectId={projectId}
          appointmentId={openId}
          canWrite={canWrite}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
};

export default ProjectAppointments;