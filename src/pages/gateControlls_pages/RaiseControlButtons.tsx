// import { useEffect, useState } from 'react';
// import { AlertOctagon, GitPullRequestArrow, HelpCircle, ShieldAlert } from 'lucide-react';

// import { cn } from '../../lib/cn';

// import {
//     useRaiseGateControl,
//     type GateControlType,
//     type GateControlSeverity,
//     type IRaiseControlInput,
// } from '../../api_service/gateControl_api/gateControlApi';
// import { toast } from '../../components/ui/toast/Toast';
// import { Label } from '../../components/ui/Label';
// import { SearchSelect, type SelectOption } from '../../components/ui/SearchSelect';
// import { Button } from '../../components/ui/Button';
// import { Modal } from '../../components/ui/Modal';
// import { roleOptions } from '../lifeCycle_pages/LockGateModal';

// // ============================================================================
// // Shared config — one source of truth for "what does each raise type ask"
// // ============================================================================

// const SEVERITY_OPTIONS = [
//     { label: 'Critical', value: 'Critical' },
//     { label: 'Major', value: 'Major' },
//     { label: 'Minor', value: 'Minor' },
// ];

// const RFI_BLOCKING_OPTIONS = [
//     { label: 'Yes — blocks work until answered', value: 'true' },
//     { label: 'No — informational only', value: 'false' },
// ];

// const TYPE_META: Record<
//     GateControlType,
//     { label: string; title: string; blurb: string; icon: typeof AlertOctagon; variant: 'danger' | 'secondary' | 'outline' }
// > = {
//     STOP: {
//         label: 'Raise STOP-WORK',
//         title: 'Raise STOP-WORK',
//         blurb:
//             'Flags an immediate safety or compliance issue. This hard-blocks this gate and every gate after it until the control is closed.',
//         icon: AlertOctagon,
//         variant: 'danger',
//     },
//     CHANGE: {
//         label: 'Raise Change',
//         title: 'Raise Change',
//         blurb:
//             'Records a design/scope change. This invalidates sign-off on the gate you choose below (and every already-locked gate after it) until it is re-approved.',
//         icon: GitPullRequestArrow,
//         variant: 'secondary',
//     },
//     NCR: {
//         label: 'Raise NCR',
//         title: 'Raise Non-Conformance Report',
//         blurb:
//             'Flags work that does not conform to the approved drawings/specifications. Critical or Major severity blocks this gate onward; Minor is logged only.',
//         icon: ShieldAlert,
//         variant: 'outline',
//     },
//     RFI: {
//         label: 'Raise RFI',
//         title: 'Raise Request for Information',
//         blurb: 'Flags an open technical question. Mark it as blocking only if work cannot safely proceed until it is answered.',
//         icon: HelpCircle,
//         variant: 'outline',
//     },
// };

// const RAISE_ORDER: GateControlType[] = ['STOP', 'CHANGE', 'NCR', 'RFI'];

// interface RaiseControlModalProps {
//     type: GateControlType | null;
//     projectId: string;
//     gateId: string;
//     scopeId?: string;
//     onClose: () => void;
// }

// interface RaiseFormState {
//     description: string;
//     severity: GateControlSeverity;
//     rfiBlocking: 'true' | 'false';
//     role: string;
//     registrationNumber: string;
// }

// const EMPTY_FORM: RaiseFormState = {
//     description: '',
//     severity: 'Major',
//     rfiBlocking: 'true',
//     role: '',
//     registrationNumber: '',
// };


// function RaiseControlModal({
//     type,
//     projectId,
//     gateId,
//     scopeId,
//     onClose,
// }: RaiseControlModalProps) {
//     const raiseMutation = useRaiseGateControl(projectId);
//     //   const [form, setForm] = useState<RaiseFormState>(() => EMPTY_FORM(gateId));
//     const [form, setForm] = useState<RaiseFormState>({ ...EMPTY_FORM });
//     const [error, setError] = useState<string>();

//     // Fresh form every time a new raise is started.
//     useEffect(() => {
//         if (type) {
//             setForm({ ...EMPTY_FORM });
//             setError(undefined);
//         }
//     }, [type]);

//     if (!type) return null;

//     const meta = TYPE_META[type];
//     //   const gateOptions = priorGateOptions?.length ? priorGateOptions : [{ label: gateId, value: gateId }];

//     const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
//         e.preventDefault();
//         setError(undefined);

//         if (!form.description.trim()) return setError('Description is required.');
//         if (!form.role.trim()) return setError('Role is required.');
//         if (!form.registrationNumber.trim()) return setError('Registration / license / employee ID is required.');

//         const payload: IRaiseControlInput = {
//             type,
//             description: form.description.trim(),
//             role: form.role.trim(),
//             registrationNumber: form.registrationNumber.trim(),
//             ...(scopeId ? { scopeId } : {}),
//             ...(type === 'RFI'
//                 ? { rfiBlocking: form.rfiBlocking === 'true' }
//                 : { severity: form.severity }),
//             // affectedFromGateId intentionally omitted — backend defaults it to `gateId`,
//             // so a CHANGE raised here can only ever invalidate THIS gate.
//         };

//         try {
//             await raiseMutation.mutateAsync({ gateId, payload });
//             toast.success(`${meta.title} raised`);
//             onClose();
//         } catch (err: any) {
//             toast.error(err.message || `Failed to raise ${type}`);
//         }
//     };


//     return (
//         <Modal
//             open={!!type}
//             onClose={onClose}
//             title={meta.title}
//             subtitle={meta.blurb}
//             size="md"
//             busy={raiseMutation.isPending}
//             footer={
//                 <>
//                     <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={raiseMutation.isPending}>
//                         Cancel
//                     </Button>
//                     <Button
//                         type="submit"
//                         form="raise-control-form"
//                         size="sm"
//                         isLoading={raiseMutation.isPending}
//                         loadingText="Raising…"
//                     >
//                         {meta.label}
//                     </Button>
//                 </>
//             }
//         >
//             <form id="raise-control-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">


//                 <div className="flex flex-col gap-1">
//                     <Label htmlFor="raise-description" className="text-xs font-medium">
//                         Description
//                     </Label>
//                     <textarea
//                         id="raise-description"
//                         rows={3}
//                         value={form.description}
//                         onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
//                         placeholder="What's the issue / change / question?"
//                         className={cn(
//                             'w-full rounded-md border-2 border-border bg-surface px-2.5 py-2 text-xs text-body outline-none transition-colors',
//                             'placeholder:text-muted focus:border-primary'
//                         )}
//                     />
//                 </div>

//                 {type !== 'RFI' && (
//                     <SearchSelect
//                         label="Severity"
//                         options={SEVERITY_OPTIONS}
//                         value={form.severity}
//                         onChange={(opt) => setForm((p) => ({ ...p, severity: opt.value as GateControlSeverity }))}
//                         isClearable={false}
//                     />
//                 )}

//                 {type === 'RFI' && (
//                     <SearchSelect
//                         label="Does this block work until answered?"
//                         options={RFI_BLOCKING_OPTIONS}
//                         value={form.rfiBlocking}
//                         onChange={(opt) => setForm((p) => ({ ...p, rfiBlocking: opt.value as 'true' | 'false' }))}
//                         isClearable={false}
//                     />
//                 )}

//                 <div className="grid grid-cols-2 gap-2">
                   

//                     <div className="flex flex-col gap-1">
//                         <Label htmlFor="raise-role" className="text-xs font-medium">
//                             Your role
//                         </Label>
//                         <SearchSelect
//                             options={roleOptions}
//                             value={form.role}
//                             onChange={(option: SelectOption) => {
//                                 setForm((p) => ({ ...p, role: String(option.value) }));
//                             }}
//                             placeholder="Select role"
//                             isClearable={false}
//                         />
//                     </div>

//                     <div className="flex flex-col gap-1">
//                         <Label htmlFor="raise-reg" className="text-xs font-medium">
//                             Registration / license / employee ID
//                         </Label>
//                         <input
//                             id="raise-reg"
//                             type="text"
//                             value={form.registrationNumber}
//                             onChange={(e) => setForm((p) => ({ ...p, registrationNumber: e.target.value }))}
//                             className={cn(
//                                 'w-full rounded-md border-2 border-border bg-surface px-2.5 py-2 text-xs text-body outline-none transition-colors',
//                                 'placeholder:text-muted focus:border-primary'
//                             )}
//                         />
//                     </div>
//                 </div>

//                 {/* {error && (
//             <p role="alert" className="text-[11px] text-danger">
//               {error}
//             </p>
//           )}

//           <footer className="mt-auto flex justify-end gap-2 border-t border-border pt-3">
//             <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={raiseMutation.isPending}>
//               Cancel
//             </Button>
//             <Button type="submit" size="sm" isLoading={raiseMutation.isPending} loadingText="Raising…">
//               {meta.label}
//             </Button>
//           </footer>
//         </form>
//       </div>
//     </div>
//   );
// } */}

//                 {error && (
//                     <p role="alert" className="text-[11px] text-danger">
//                         {error}
//                     </p>
//                 )}
//             </form>
//         </Modal>
//     );
// }

// // ============================================================================
// // Public component — the button row + the modal it opens
// // ============================================================================

// interface RaiseControlButtonsProps {
//     projectId: string;
//     gateId: string;
//     scopeId?: string; // pass this when reusing against an inspection lot in the lots module
//     disabled?: boolean;
//     className?: string;
// }

// export function RaiseControlButtons({
//     projectId,
//     gateId,
//     scopeId,
//     disabled,
//     className,
// }: RaiseControlButtonsProps) {
//     const [activeType, setActiveType] = useState<GateControlType | null>(null);

//     return (
//         <>
//             <div className={cn('flex flex-wrap gap-1.5', className)}>
//                 {RAISE_ORDER.map((type) => {
//                     const meta = TYPE_META[type];
//                     return (
//                         <Button
//                             key={type}
//                             type="button"
//                             size="sm"
//                             variant={meta.variant}
//                             leftIcon={<meta.icon className="size-3.5" />}
//                             onClick={() => setActiveType(type)}
//                             disabled={disabled}
//                             className="h-7 px-2 text-xs"
//                         >
//                             {meta.label}
//                         </Button>
//                     );
//                 })}
//             </div>

//             <RaiseControlModal
//                 type={activeType}
//                 projectId={projectId}
//                 gateId={gateId}
//                 scopeId={scopeId}
//                 onClose={() => setActiveType(null)}
//             />
//         </>
//     );
// }

// export default RaiseControlButtons;




import { useEffect, useState } from 'react';
import { AlertOctagon, GitPullRequestArrow, HelpCircle, ShieldAlert } from 'lucide-react';

import { cn } from '../../lib/cn';

import {
  useCreateControl,
  type ControlType,
  type ControlSeverity,
  type ICreateControlInput,
} from '../../api_service/control_api/controlApi'; // adjust to wherever controlApi.ts actually lives
import { toast } from '../../components/ui/toast/Toast';
import { Label } from '../../components/ui/Label';
import { SearchSelect } from '../../components/ui/SearchSelect';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';

// ============================================================================
// Shared config — one source of truth for "what does each raise type ask"
// ============================================================================

const SEVERITY_OPTIONS = [
  { label: 'Low', value: 'LOW' },
  { label: 'Medium', value: 'MEDIUM' },
  { label: 'High', value: 'HIGH' },
  { label: 'Critical', value: 'CRITICAL' },
];

const BLOCKS_WORK_OPTIONS = [
  { label: 'Yes — blocks work', value: 'true' },
  { label: 'No — informational only', value: 'false' },
];

const TYPE_META: Record<
  ControlType,
  { label: string; title: string; blurb: string; icon: typeof AlertOctagon; variant: 'danger' | 'secondary' | 'outline' }
> = {
  STOP: {
    label: 'Raise STOP-WORK',
    title: 'Raise STOP-WORK',
    blurb:
      'Flags an immediate safety or compliance issue. This hard-blocks this gate until the control is closed.',
    icon: AlertOctagon,
    variant: 'danger',
  },
  CHANGE: {
    label: 'Raise Change',
    title: 'Raise Change',
    blurb:
      'Records a design/scope change against this gate. If this gate is already locked, it invalidates that sign-off until it is re-approved.',
    icon: GitPullRequestArrow,
    variant: 'secondary',
  },
  NCR: {
    label: 'Raise NCR',
    title: 'Raise Non-Conformance Report',
    blurb: 'Flags work that does not conform to the approved drawings/specifications.',
    icon: ShieldAlert,
    variant: 'outline',
  },
  RFI: {
    label: 'Raise RFI',
    title: 'Raise Request for Information',
    blurb: 'Flags an open technical question against this gate.',
    icon: HelpCircle,
    variant: 'outline',
  },
};

const RAISE_ORDER: ControlType[] = ['STOP', 'CHANGE', 'NCR', 'RFI'];

interface RaiseControlModalProps {
  type: ControlType | null;
  projectId: string;
  gateId: string;
  scopeId?: string;
  onClose: () => void;
}

interface RaiseFormState {
  description: string;
  severity: ControlSeverity;
  blocksWork: 'true' | 'false';
}

const EMPTY_FORM: RaiseFormState = {
  description: '',
  severity: 'MEDIUM',
  blocksWork: 'true',
};

function RaiseControlModal({ type, projectId, gateId, scopeId, onClose }: RaiseControlModalProps) {
  const createMutation = useCreateControl(projectId);
  const [form, setForm] = useState<RaiseFormState>({ ...EMPTY_FORM });
  const [error, setError] = useState<string>();

  // Fresh form every time a new raise is started.
  useEffect(() => {
    if (type) {
      setForm({ ...EMPTY_FORM });
      setError(undefined);
    }
  }, [type]);

  if (!type) return null;

  const meta = TYPE_META[type];
  const asksBlocksWork = type === 'NCR' || type === 'RFI'; // STOP/CHANGE always block server-side

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(undefined);

    if (!form.description.trim()) return setError('Description is required.');

    const payload: ICreateControlInput = {
      type,
      description: form.description.trim(),
      severity: form.severity,
      affectedFromGateId: gateId,
      ...(asksBlocksWork ? { blocksWork: form.blocksWork === 'true' } : {}),
      ...(scopeId ? { scopeId } : {}),
    };

    try {
      await createMutation.mutateAsync(payload);
      toast.success(`${meta.title} raised`);
      onClose();
    } catch (err: any) {
      toast.error(err.message || `Failed to raise ${type}`);
    }
  };

  return (
    <Modal
      open={!!type}
      onClose={onClose}
      title={meta.title}
      subtitle={meta.blurb}
      size="md"
      busy={createMutation.isPending}
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={createMutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="raise-control-form"
            size="sm"
            isLoading={createMutation.isPending}
            loadingText="Raising…"
          >
            {meta.label}
          </Button>
        </>
      }
    >
      <form id="raise-control-form" onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <Label htmlFor="raise-description" className="text-xs font-medium">
            Description
          </Label>
          <textarea
            id="raise-description"
            rows={3}
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            placeholder="What's the issue / change / question?"
            className={cn(
              'w-full rounded-md border-2 border-border bg-surface px-2.5 py-2 text-xs text-body outline-none transition-colors',
              'placeholder:text-muted focus:border-primary'
            )}
          />
        </div>

        <SearchSelect
          label="Severity"
          options={SEVERITY_OPTIONS}
          value={form.severity}
          onChange={(opt) => setForm((p) => ({ ...p, severity: opt.value as ControlSeverity }))}
          isClearable={false}
        />

        {asksBlocksWork && (
          <SearchSelect
            label="Does this block ongoing work?"
            options={BLOCKS_WORK_OPTIONS}
            value={form.blocksWork}
            onChange={(opt) => setForm((p) => ({ ...p, blocksWork: opt.value as 'true' | 'false' }))}
            isClearable={false}
          />
        )}

        {error && (
          <p role="alert" className="text-[11px] text-danger">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

// ============================================================================
// Public component — the button row + the modal it opens
// ============================================================================

interface RaiseControlButtonsProps {
  projectId: string;
  gateId: string;
  scopeId?: string; // pass this when reusing against an inspection lot in the lots module
  disabled?: boolean;
  className?: string;
}

export function RaiseControlButtons({
  projectId,
  gateId,
  scopeId,
  disabled,
  className,
}: RaiseControlButtonsProps) {
  const [activeType, setActiveType] = useState<ControlType | null>(null);

  return (
    <>
      <div className={cn('flex flex-wrap gap-1.5', className)}>
        {RAISE_ORDER.map((type) => {
          const meta = TYPE_META[type];
          return (
            <Button
              key={type}
              type="button"
              size="sm"
              variant={meta.variant}
              leftIcon={<meta.icon className="size-3.5" />}
              onClick={() => setActiveType(type)}
              disabled={disabled}
              className="h-7 px-2 text-xs"
            >
              {meta.label}
            </Button>
          );
        })}
      </div>

      <RaiseControlModal
        type={activeType}
        projectId={projectId}
        gateId={gateId}
        scopeId={scopeId}
        onClose={() => setActiveType(null)}
      />
    </>
  );
}

export default RaiseControlButtons;