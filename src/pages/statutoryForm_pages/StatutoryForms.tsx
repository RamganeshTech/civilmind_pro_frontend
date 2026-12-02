
// import { useEffect, useRef, useState } from 'react';
// import { AlertCircle, ClipboardList, FileCheck2, Paperclip, RefreshCw } from 'lucide-react';
// import { useNavigate, useParams } from 'react-router-dom';

// import { TableContainer, THead, Th, TBody, Tr, Td } from '../../components/ui/Table';
// import { Skeleton } from '../../components/ui/Skeleton';
// import { Button } from '../../components/ui/Button';
// import { toast } from '../../components/ui/toast/Toast';
// import { cn } from '../../lib/cn';
// import { useAuthData } from '../../hooks/useAuthData';
// import type { UserRole } from '../../features/slices/authSlice';
// import { PageHeader } from '../../components/ui/PageHeader';
// import {
//   useGetStatutoryForms,
//   useInitializeStatutoryForms,
//   type IStatutoryForm,
//   type StatutoryFormStatus,
// } from '../../api_service/statutoryForm_api/statutoryFormApi'; // adjust path

// const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto', 'staff'];

// // Display-only labels — not persisted, keyed by the fixed formId.
// const FORM_LABELS: Record<string, { title: string; role: string }> = {
//   'FORM-01': { title: 'Structural Design Basis Report', role: 'Registered Structural Engineer' },
//   'FORM-02': { title: 'Commencement Notice', role: 'Registered Architect / Engineer' },
//   'FORM-03': { title: 'Progress Certificate — Plinth', role: 'Applicable registered professionals' },
//   'FORM-04': { title: 'Progress Certificate — Last Storey', role: 'Applicable registered professionals' },
//   'FORM-05': { title: 'Completion Report', role: 'Applicant / registered professionals' },
//   'FORM-06': { title: 'Building Completion Certificate (RA/RE)', role: 'Registered Architect / Engineer' },
//   'FORM-07': { title: 'Building Completion Certificate (Construction Engineer)', role: 'Registered Construction Engineer' },
//   'FORM-08': { title: 'Building Completion Certificate (Structural Engineer)', role: 'Registered Structural Engineer' },
//   'FORM-09-PLINTH': { title: 'Structural Inspection Report — Plinth', role: 'Registered Structural Engineer' },
//   'FORM-09-LASTSTOREY': { title: 'Structural Inspection Report — Last Storey', role: 'Registered Structural Engineer' },
//   'FORM-10': { title: 'Technical Audit Report', role: 'Quality Auditor' },
//   'AUTH-COMP-OCC': { title: 'Completion / Occupancy Approval', role: 'Competent authority' },
// };

// const STATUS_STYLES: Record<StatutoryFormStatus, string> = {
//   DRAFT: 'bg-warning/10 text-warning',
//   COMPLETE: 'bg-success/10 text-success',
//   NA: 'bg-muted/20 text-muted',
// };

// const StatusBadge = ({ status }: { status: StatutoryFormStatus }) => (
//   <span
//     className={cn(
//       'inline-flex w-fit shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
//       STATUS_STYLES[status]
//     )}
//   >
//     {status === 'DRAFT' ? 'PENDING' : status}
//   </span>
// );

// const ListSkeleton = () => (
//   <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading statutory forms">
//     {Array.from({ length: 5 }).map((_, i) => (
//       <Skeleton key={i} className="h-12 w-full rounded-lg" />
//     ))}
//   </div>
// );

// const StatutoryForms = () => {
//   const { projectId } = useParams() as { projectId: string };
//   const navigate = useNavigate();
//   const { currentRole } = useAuthData();
//   const canEdit = !!currentRole && WRITE_ROLES.includes(currentRole);

//   const { data: forms, isLoading, isError, error, refetch, isFetching } =
//     useGetStatutoryForms(projectId);
//   const initializeMutation = useInitializeStatutoryForms(projectId);
//   const [isInitializing, setIsInitializing] = useState(false);
//   const initRef = useRef(false);

//   // Auto-initialize the fixed 12-form set the first time this project has none.
//   useEffect(() => {
//     if (!forms || forms.length > 0 || !canEdit || initRef.current) return;
//     initRef.current = true;
//     setIsInitializing(true);
//     initializeMutation
//       .mutateAsync()
//       .catch((err: any) => {
//         toast.error(err.message || 'Failed to initialize statutory forms');
//         initRef.current = false;
//       })
//       .finally(() => setIsInitializing(false));
//   }, [forms, canEdit, initializeMutation]);

//   if (isLoading || isInitializing) return <ListSkeleton />;

//   if (isError) {
//     return (
//       <div
//         role="alert"
//         className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
//       >
//         <AlertCircle className="mt-0.5 size-4 shrink-0" />
//         <div className="flex min-w-0 flex-col gap-2">
//           <p className="font-medium">Unable to load statutory forms</p>
//           <span>{error.message}</span>
//           <Button
//             type="button"
//             variant="outline"
//             leftIcon={<RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />}
//             onClick={() => refetch()}
//             disabled={isFetching}
//             className="w-fit"
//           >
//             Try again
//           </Button>
//         </div>
//       </div>
//     );
//   }

//   const list = forms ?? [];

//   return (
//     <section aria-labelledby="statutory-forms-heading" className="flex flex-col gap-2.5">
//       <PageHeader
//         id="statutory-forms-heading"
//         icon={ClipboardList}
//         title="Statutory Forms"
//         description="Fixed set of Annexure XIV forms and authority records tied to each lifecycle gate."
//       />

//       {list.length === 0 ? (
//         <div className="rounded-xl border border-border bg-surface py-8 text-center text-sm text-muted">
//           No statutory forms recorded for this project yet.
//         </div>
//       ) : (
//         <TableContainer ariaLabel="Statutory forms" caption="List of statutory forms for this project">
//           <THead>
//             <tr>
//               <Th className="w-12">S.No</Th>
//               <Th>Form</Th>
//               <Th>Gate</Th>
//               <Th>Responsible role</Th>
//               <Th>Proofs</Th>
//               <Th>Status</Th>
//             </tr>
//           </THead>
//           <TBody>
//             {list.map((f: IStatutoryForm, idx: number) => {
//               const label = FORM_LABELS[f.formId];
//               const proofCount = f.evidenceIds?.length ?? 0;

//               return (
//                 <Tr
//                   key={f._id}
//                   onClick={() => navigate(`/project-layout/${projectId}/statutory-forms/${f.formId}`)}
//                   ariaLabel={`View form: ${label?.title ?? f.formId}`}
//                 >
//                   <Td className="text-muted">{idx + 1}</Td>
//                   <Td>
//                     <p className="font-medium text-heading">{label?.title ?? f.formId}</p>
//                     <p className="font-mono text-xs text-muted">{f.formId}</p>
//                   </Td>
//                   <Td className="font-mono text-xs">{f.gateId}</Td>
//                   <Td className="text-xs">{label?.role ?? '—'}</Td>
//                   <Td>
//                     <span className="flex items-center gap-1 text-xs text-muted">
//                       <Paperclip className="size-3" />
//                       {proofCount}
//                     </span>
//                   </Td>
//                   <Td>
//                     <div className="flex items-center gap-2">
//                       <StatusBadge status={f.status} />
//                       {f.status === 'COMPLETE' && <FileCheck2 className="size-4 text-success" />}
//                     </div>
//                   </Td>
//                 </Tr>
//               );
//             })}
//           </TBody>
//         </TableContainer>
//       )}
//     </section>
//   );
// };

// export default StatutoryForms;


import { useState } from 'react';
import { AlertCircle, ClipboardList, Eye, FileCheck2, Paperclip, RefreshCw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';

import { TableContainer, THead, Th, TBody, Tr, Td } from '../../components/ui/Table';
import { Skeleton } from '../../components/ui/Skeleton';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { toast } from '../../components/ui/toast/Toast';
import { cn } from '../../lib/cn';
import { useAuthData } from '../../hooks/useAuthData';
import type { UserRole } from '../../features/slices/authSlice';
import { PageHeader } from '../../components/ui/PageHeader';
import {
  useGetStatutoryForms,
  useInitializeStatutoryForms,
  type IStatutoryForm,
  type StatutoryFormStatus,
} from '../../api_service/statutoryForm_api/statutoryFormApi'; // adjust path

const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto', 'staff'];

// // Display-only labels — not persisted, keyed by the fixed formId.
// export const FORM_LABELS: Record<string, { title: string; role: string }> = {
//   'FORM-01': { title: 'Structural Design Basis Report', role: 'Registered Structural Engineer' },
//   'FORM-02': { title: 'Commencement Notice', role: 'Registered Architect / Engineer' },
//   'FORM-03': { title: 'Progress Certificate — Plinth', role: 'Applicable registered professionals' },
//   'FORM-04': { title: 'Progress Certificate — Last Storey', role: 'Applicable registered professionals' },
//   'FORM-05': { title: 'Completion Report', role: 'Applicant / registered professionals' },
//   'FORM-06': { title: 'Building Completion Certificate (RA/RE)', role: 'Registered Architect / Engineer' },
//   'FORM-07': { title: 'Building Completion Certificate (Construction Engineer)', role: 'Registered Construction Engineer' },
//   'FORM-08': { title: 'Building Completion Certificate (Structural Engineer)', role: 'Registered Structural Engineer' },
//   'FORM-09-PLINTH': { title: 'Structural Inspection Report — Plinth', role: 'Registered Structural Engineer' },
//   'FORM-09-LASTSTOREY': { title: 'Structural Inspection Report — Last Storey', role: 'Registered Structural Engineer' },
//   'FORM-10': { title: 'Technical Audit Report', role: 'Quality Auditor' },
//   'AUTH-COMP-OCC': { title: 'Completion / Occupancy Approval', role: 'Competent authority' },
// };


export const FORM_LABELS: Record<string, { title: string; role: string; gateId: string }> = {
  'FORM-01': { title: 'Structural Design Basis Report', role: 'Registered Structural Engineer', gateId: 'STR-04' },
  'FORM-02': { title: 'Commencement Notice', role: 'Registered Architect / Engineer', gateId: 'COM-07' },
  'FORM-03': { title: 'Progress Certificate — Plinth', role: 'Applicable registered professionals', gateId: 'PLT-10' },
  'FORM-04': { title: 'Progress Certificate — Last Storey', role: 'Applicable registered professionals', gateId: 'LST-12' },
  'FORM-05': { title: 'Completion Report', role: 'Applicant / registered professionals', gateId: 'ASB-15' },
  'FORM-06': { title: 'Building Completion Certificate (RA/RE)', role: 'Registered Architect / Engineer', gateId: 'ASB-15' },
  'FORM-07': { title: 'Building Completion Certificate (Construction Engineer)', role: 'Registered Construction Engineer', gateId: 'ASB-15' },
  'FORM-08': { title: 'Building Completion Certificate (Structural Engineer)', role: 'Registered Structural Engineer', gateId: 'ASB-15' },
  'FORM-09-PLINTH': { title: 'Structural Inspection Report — Plinth', role: 'Registered Structural Engineer', gateId: 'PLT-10' },
  'FORM-09-LASTSTOREY': { title: 'Structural Inspection Report — Last Storey', role: 'Registered Structural Engineer', gateId: 'LST-12' },
  'FORM-10': { title: 'Technical Audit Report', role: 'Quality Auditor', gateId: 'ASB-15' },
  'AUTH-COMP-OCC': { title: 'Completion / Occupancy Approval', role: 'Competent authority', gateId: 'OCC-16' },
};

const STATUS_STYLES: Record<StatutoryFormStatus, string> = {
  DRAFT: 'bg-warning/10 text-warning',
  COMPLETE: 'bg-success/10 text-success',
  NA: 'bg-muted/20 text-muted',
};

const StatusBadge = ({ status }: { status: StatutoryFormStatus }) => (
  <span
    className={cn(
      'inline-flex w-fit shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
      STATUS_STYLES[status]
    )}
  >
    {status === 'DRAFT' ? 'PENDING' : status}
  </span>
);

const ListSkeleton = () => (
  <div className="flex flex-col gap-2" aria-busy="true" aria-label="Loading statutory forms">
    {Array.from({ length: 5 }).map((_, i) => (
      <Skeleton key={i} className="h-12 w-full rounded-lg" />
    ))}
  </div>
);

const StatutoryForms = () => {
  const { projectId } = useParams() as { projectId: string };
  const navigate = useNavigate();
  const { currentRole } = useAuthData();
  const canEdit = !!currentRole && WRITE_ROLES.includes(currentRole);

  const { data: forms, isLoading, isError, error, refetch, isFetching } =
    useGetStatutoryForms(projectId);
  const initializeMutation = useInitializeStatutoryForms(projectId);
  const [showInitConfirm, setShowInitConfirm] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);

  const handleInitialize = async () => {
    setIsInitializing(true);
    try {
      await initializeMutation.mutateAsync();
      toast.success('Statutory forms initialized');
    } catch (err: any) {
      toast.error(err.message || 'Failed to initialize statutory forms');
    } finally {
      setIsInitializing(false);
      setShowInitConfirm(false);
    }
  };

  if (isLoading) return <ListSkeleton />;

  if (isError) {
    return (
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
      >
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
        <div className="flex min-w-0 flex-col gap-2">
          <p className="font-medium">Unable to load statutory forms</p>
          <span>{error.message}</span>
          <Button
            type="button"
            variant="outline"
            leftIcon={<RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />}
            onClick={() => refetch()}
            disabled={isFetching}
            className="w-fit"
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  const list = forms ?? [];

  return (
    <>
      <section aria-labelledby="statutory-forms-heading" className="flex flex-col gap-2.5">
        <PageHeader
          id="statutory-forms-heading"
          icon={ClipboardList}
          title="Statutory Forms"
          description="Fixed set of Annexure XIV forms and authority records tied to each lifecycle gate."
        />

        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-surface py-10 text-center text-sm text-muted">
            <p>No statutory forms recorded for this project yet.</p>
            {canEdit && (
              <Button
                type="button"
                onClick={() => setShowInitConfirm(true)}
                disabled={isInitializing}
              >
                {isInitializing ? 'Initializing…' : 'Initialize Statutory Forms'}
              </Button>
            )}
          </div>
        ) : (
          <TableContainer ariaLabel="Statutory forms" caption="List of statutory forms for this project">
            <THead>
              <tr>
                <Th className="w-12">S.No</Th>
                <Th>Form</Th>
                <Th>Gate</Th>
                <Th>Responsible role</Th>
                <Th>Proofs</Th>
                <Th>Status</Th>
                <Th className="text-right">Actions</Th>

              </tr>
            </THead>
            <TBody>
              {list.map((f: IStatutoryForm, idx: number) => {
                const label = FORM_LABELS[f.formId];
                const proofCount = f.evidenceIds?.length ?? 0;

                return (
                  <Tr
                    key={f._id}
                    onClick={() => navigate(`/project-layout/${projectId}/statutory-forms/${f._id}`)}
                    ariaLabel={`View form: ${label?.title ?? f.formId}`}
                  >
                    <Td className="text-muted">{idx + 1}</Td>
                    <Td>
                      <p className="font-medium text-heading">{label?.title ?? f.formId}</p>
                      <p className="font-mono text-xs text-muted">{f.formId}</p>
                    </Td>
                    <Td className="font-mono text-xs">{f.gateId}</Td>
                    <Td className="text-xs">{label?.role ?? '—'}</Td>
                    <Td>
                      <span className="flex items-center gap-1 text-xs text-muted">
                        <Paperclip className="size-3" />
                        {proofCount}
                      </span>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <StatusBadge status={f.status} />
                        {f.status === 'COMPLETE' && <FileCheck2 className="size-4 text-success" />}
                      </div>
                    </Td>
                    <Td className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        leftIcon={<Eye className="size-3.5" />}
                      >
                        View
                      </Button>
                    </Td>
                  </Tr>
                );
              })}
            </TBody>
          </TableContainer>
        )}
      </section>

      <ConfirmDialog
        open={showInitConfirm}
        title="Initialize statutory forms?"
        description="This will create the fixed 12-entry statutory form register for this project. This can only be done once."
        confirmText="Initialize"
        variant="primary"
        loading={isInitializing}
        onConfirm={handleInitialize}
        onCancel={() => setShowInitConfirm(false)}
      />
    </>
  );
};

export default StatutoryForms;