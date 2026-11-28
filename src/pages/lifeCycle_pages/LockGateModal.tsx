import { useEffect, useState } from 'react';
import { Loader2, Lock, X } from 'lucide-react';
import { Modal } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { Notice } from '../../components/ui/Notice';
import { toast } from '../../components/ui/toast/Toast';
import { useLockLifeCycleGate } from '../../api_service/lifeCycle_api/lifeCycleApi';

interface LockGateModalProps {
  open: boolean;
  projectId: string;
  gateId: string;
  gateTitle: string;
  onClose: () => void;
}

export const LockGateModal = ({ open, projectId, gateId, gateTitle, onClose }: LockGateModalProps) => {
  const lockMutation = useLockLifeCycleGate(projectId, gateId);
  const isLocking = lockMutation.isPending;

  const [role, setRole] = useState('');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [errors, setErrors] = useState<{ role?: string; registrationNumber?: string }>({});

  useEffect(() => {
    if (open) return;
    setRole('');
    setRegistrationNumber('');
    setErrors({});
  }, [open]);

  const handleLock = () => {
    const next = {
      role: role.trim() ? undefined : 'Role is required',
      registrationNumber: registrationNumber.trim() ? undefined : 'Registration number is required',
    };
    setErrors(next);
    if (next.role || next.registrationNumber) return;

    lockMutation.mutate(
      { role: role.trim(), registrationNumber: registrationNumber.trim() },
      {
        onSuccess: () => {
          toast.success('Gate locked and signed off');
          onClose();
        },
        onError: (err) => toast.error(err.message),
      }
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      busy={isLocking}
      size="md"
      title="Lock gate"
      subtitle={gateTitle}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            leftIcon={<X className="size-4" />}
            onClick={onClose}
            disabled={isLocking}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            leftIcon={isLocking ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />}
            onClick={handleLock}
            disabled={isLocking}
            className="w-full sm:w-auto"
          >
            {isLocking ? 'Locking…' : 'Lock & sign off'}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Notice tone="info" title="This records your sign-off">
          <span>Once locked, the gate becomes read-only and your details are stored as the sign-off.</span>
        </Notice>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="lock-role" className="text-sm font-medium">
            Professional role
          </Label>
          <Input
            id="lock-role"
            placeholder="e.g. Architect, Structural Engineer"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setErrors((p) => ({ ...p, role: undefined }));
            }}
            disabled={isLocking}
            aria-invalid={!!errors.role}
            aria-describedby={errors.role ? 'lock-role-error' : undefined}
          />
          {errors.role && (
            <p id="lock-role-error" role="alert" className="text-xs text-danger">
              {errors.role}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="lock-reg" className="text-sm font-medium">
            Registration number
          </Label>
          <Input
            id="lock-reg"
            value={registrationNumber}
            onChange={(e) => {
              setRegistrationNumber(e.target.value);
              setErrors((p) => ({ ...p, registrationNumber: undefined }));
            }}
            disabled={isLocking}
            autoComplete="off"
            aria-invalid={!!errors.registrationNumber}
            aria-describedby={errors.registrationNumber ? 'lock-reg-error' : undefined}
          />
          {errors.registrationNumber && (
            <p id="lock-reg-error" role="alert" className="text-xs text-danger">
              {errors.registrationNumber}
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
};