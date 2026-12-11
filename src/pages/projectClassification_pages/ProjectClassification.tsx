// import { useCallback, useEffect, useMemo, useState } from 'react';
// import type { ChangeEvent, ReactNode } from 'react';
// import { AlertCircle, Building2, ClipboardList, FileText, Loader2, RefreshCw, RotateCcw, Save, ShieldCheck } from 'lucide-react';

// import { Card, CardContent, CardHeader } from '../../components/ui/Card';
// import { Input } from '../../components/ui/Input';
// import { Label } from '../../components/ui/Label';
// import { SearchSelect } from '../../components/ui/SearchSelect';
// import type { SelectOption } from '../../components/ui/SearchSelect';
// import { Skeleton } from '../../components/ui/Skeleton';
// import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
// import { Button } from '../../components/ui/Button';
// import { toast } from '../../components/ui/toast/Toast';
// import { cn } from '../../lib/cn';
// import { useAuthData } from '../../hooks/useAuthData';
// import type { UserRole } from '../../features/slices/authSlice';
// import {
//   useCreateProjectClassification,
//   useGetProjectClassification,
//   useUpdateProjectClassification,
//   type ICreateClassificationInput,
//   type IProjectClassification,
// } from '../../api_service/projectClassification_api/projectClassificationApi';
// import { useParams } from 'react-router-dom';
// import { PageHeader } from '../../components/ui/PageHeader';

// // ============================================================================
// // Constants
// // ============================================================================

// // Mirrors WRITE_ROLES in the API hooks file (export it there and import it here to avoid drift).
// const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

// const OCCUPANCY_TYPES = [
//   'Residential',
//   'Commercial',
//   'Industrial',
//   'Institutional',
//   'Assembly',
//   'Mercantile',
//   'Mixed Use',
//   'Other',
// ] as const;

// const OCCUPANCY_OPTIONS: SelectOption[] = OCCUPANCY_TYPES.map((o) => ({ label: o, value: o }));

// const HIGH_RISE_OPTIONS: SelectOption[] = [
//   { value: 'PENDING', label: 'Pending' },
//   { value: 'YES', label: 'Yes' },
//   { value: 'NO', label: 'No' },
// ];

// const FIRE_NOC_OPTIONS: SelectOption[] = [
//   { value: 'PENDING', label: 'Pending' },
//   { value: 'REQUIRED', label: 'Required' },
//   { value: 'NA', label: 'Not applicable' },
// ];

// const COMPLETION_ROUTE_OPTIONS: SelectOption[] = [
//   { value: 'PENDING', label: 'Pending' },
//   { value: 'COMPLETION', label: 'Completion certificate' },
//   { value: 'OCCUPANCY', label: 'Occupancy certificate' },
//   { value: 'PROFESSIONAL_DETERMINATION', label: 'Professional determination' },
// ];

// // ============================================================================
// // Form state helpers
// // ============================================================================

// interface FormState {
//   occupancyType: string;
//   buildingHeight: string;
//   numberOfStoreys: string;
//   dwellingUnits: string;
//   builtUpArea: string;
//   permitNumber: string;
//   permitValidTo: string; // yyyy-MM-dd
//   controlledDrawingRevision: string;
//   highRiseDetermination: string;
//   fireNocApplicability: string;
//   completionRoute: string;
// }

// type FormErrors = Partial<Record<keyof FormState, string>>;

// const EMPTY_FORM: FormState = {
//   occupancyType: '',
//   buildingHeight: '',
//   numberOfStoreys: '',
//   dwellingUnits: '',
//   builtUpArea: '',
//   permitNumber: '',
//   permitValidTo: '',
//   controlledDrawingRevision: '',
//   highRiseDetermination: 'PENDING',
//   fireNocApplicability: 'PENDING',
//   completionRoute: 'PENDING',
// };

// const numToStr = (value?: number | null): string =>
//   value === undefined || value === null ? '' : String(value);

// const dateToInput = (value?: string | Date | null): string => {
//   if (!value) return '';
//   const date = new Date(value);
//   return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
// };

// const toFormState = (c: IProjectClassification | null | undefined): FormState => {
//   if (!c) return EMPTY_FORM;
//   return {
//     occupancyType: c.occupancyType ?? '',
//     buildingHeight: numToStr(c.buildingHeight),
//     numberOfStoreys: numToStr(c.numberOfStoreys),
//     dwellingUnits: numToStr(c.dwellingUnits),
//     builtUpArea: numToStr(c.builtUpArea),
//     permitNumber: c.permitNumber ?? '',
//     permitValidTo: dateToInput(c.permitValidTo),
//     controlledDrawingRevision: c.controlledDrawingRevision ?? '',
//     highRiseDetermination: c.highRiseDetermination ? String(c.highRiseDetermination) : 'PENDING',
//     fireNocApplicability: c.fireNocApplicability ? String(c.fireNocApplicability) : 'PENDING',
//     completionRoute: c.completionRoute ?? 'PENDING',
//   };
// };

// const validate = (form: FormState): FormErrors => {
//   const errors: FormErrors = {};

//   const checkNumber = (key: keyof FormState, label: string, integerOnly = false) => {
//     const raw = form[key].trim();
//     if (!raw) return;
//     const value = Number(raw);
//     if (!Number.isFinite(value) || value < 0) {
//       errors[key] = `${label} must be a positive number`;
//     } else if (integerOnly && !Number.isInteger(value)) {
//       errors[key] = `${label} must be a whole number`;
//     }
//   };

//   checkNumber('buildingHeight', 'Building height');
//   checkNumber('numberOfStoreys', 'Number of storeys', true);
//   checkNumber('dwellingUnits', 'Dwelling units', true);
//   checkNumber('builtUpArea', 'Built-up area');

//   if (form.permitValidTo && Number.isNaN(new Date(form.permitValidTo).getTime())) {
//     errors.permitValidTo = 'Enter a valid date';
//   }

//   return errors;
// };

// const buildPayload = (form: FormState): ICreateClassificationInput => {
//   const payload: ICreateClassificationInput = {};

//   if (form.occupancyType) payload.occupancyType = form.occupancyType;
//   if (form.buildingHeight.trim()) payload.buildingHeight = Number(form.buildingHeight);
//   if (form.numberOfStoreys.trim()) payload.numberOfStoreys = Number(form.numberOfStoreys);
//   if (form.dwellingUnits.trim()) payload.dwellingUnits = Number(form.dwellingUnits);
//   if (form.builtUpArea.trim()) payload.builtUpArea = Number(form.builtUpArea);
//   if (form.permitNumber.trim()) payload.permitNumber = form.permitNumber.trim();
//   if (form.permitValidTo) payload.permitValidTo = form.permitValidTo;
//   if (form.controlledDrawingRevision.trim()) {
//     payload.controlledDrawingRevision = form.controlledDrawingRevision.trim();
//   }

//   payload.highRiseDetermination = form.highRiseDetermination;
//   payload.fireNocApplicability = form.fireNocApplicability;
//   payload.completionRoute = form.completionRoute;

//   return payload;
// };

// // ============================================================================
// // Small presentational pieces
// // ============================================================================

// interface FieldProps {
//   id: string;
//   label: string;
//   hint?: string;
//   error?: string;
//   children: ReactNode;
// }

// const Field = ({ id, label, hint, error, children }: FieldProps) => (
//   <div className="flex flex-col gap-1.5">
//     <Label htmlFor={id}>{label}</Label>
//     {children}
//     {error ? (
//       <p id={`${id}-error`} role="alert" className="text-xs text-danger">
//         {error}
//       </p>
//     ) : hint ? (
//       <p className="text-xs text-muted">{hint}</p>
//     ) : null}
//   </div>
// );

// interface NoticeProps {
//   tone: 'danger' | 'info';
//   title: string;
//   children?: ReactNode;
// }

// const Notice = ({ tone, title, children }: NoticeProps) => (
//   <div
//     role={tone === 'danger' ? 'alert' : 'status'}
//     className={cn(
//       'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm',
//       tone === 'danger'
//         ? 'border-danger/30 bg-danger/10 text-danger'
//         : 'border-border bg-surface-hover text-body'
//     )}
//   >
//     <AlertCircle className="mt-0.5 size-4 shrink-0" />
//     <div className="flex min-w-0 flex-col gap-2">
//       <p className="font-medium">{title}</p>
//       {children}
//     </div>
//   </div>
// );

// const ClassificationSkeleton = () => (
//   <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading project classification">
//     {[0, 1, 2].map((i) => (
//       <Card key={i}>
//         <div className="flex flex-col gap-2 border-b border-border px-4 py-4 sm:px-6">
//           <Skeleton className="h-5 w-40" />
//           <Skeleton className="h-4 w-64 max-w-full" />
//         </div>
//         <CardContent className="grid gap-4 sm:grid-cols-2">
//           {[0, 1, 2, 3].map((j) => (
//             <div key={j} className="flex flex-col gap-2">
//               <Skeleton className="h-4 w-24" />
//               <Skeleton className="h-11 w-full" />
//             </div>
//           ))}
//         </CardContent>
//       </Card>
//     ))}
//   </div>
// );

// // ============================================================================
// // Confirm dialog config
// // ============================================================================

// type PendingAction = 'save' | 'reset' | null;

// // ============================================================================
// // Main component
// // ============================================================================

// const ProjectClassification = () => {
//   const { projectId } = useParams() as { projectId: string }
//   const { currentRole } = useAuthData();
//   const canEdit = !!currentRole && WRITE_ROLES.includes(currentRole);

//   const { data, isLoading, isError, error, refetch, isFetching } =
//     useGetProjectClassification(projectId);
//   const createMutation = useCreateProjectClassification(projectId);
//   const updateMutation = useUpdateProjectClassification(projectId);

//   const classification = data?.classification ?? null;
//   const isCreateMode = !classification;
//   const isSaving = createMutation.isPending || updateMutation.isPending;

//   const initialForm = useMemo(() => toFormState(classification), [classification]);
//   const [form, setForm] = useState<FormState>(initialForm);
//   const [errors, setErrors] = useState<FormErrors>({});
//   const [pendingAction, setPendingAction] = useState<PendingAction>(null);

//   // Re-sync the form whenever server data changes (initial load, save, refetch).
//   useEffect(() => {
//     setForm(initialForm);
//     setErrors({});
//   }, [initialForm]);

//   const isDirty = useMemo(
//     () => (Object.keys(form) as Array<keyof FormState>).some((k) => form[k] !== initialForm[k]),
//     [form, initialForm]
//   );

//   const setField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
//     setForm((prev) => ({ ...prev, [key]: value }));
//     setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
//   }, []);

//   const handleInput = (key: keyof FormState) => (e: ChangeEvent<HTMLInputElement>) =>
//     setField(key, e.target.value);

//   const handleSelect = (key: keyof FormState) => (option: SelectOption) =>
//     setField(key, String(option.value));

//   // Step 1: validate, then ask for confirmation
//   const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
//     e.preventDefault();
//     if (!canEdit || isSaving) return;

//     const validationErrors = validate(form);
//     setErrors(validationErrors);
//     if (Object.values(validationErrors).some(Boolean)) {
//       toast.error('Please fix the highlighted fields');
//       return;
//     }
//     setPendingAction('save');
//   };

//   // Step 2: user confirmed
//   const performSave = () => {
//     const payload = buildPayload(form);
//     const mutation = isCreateMode ? createMutation : updateMutation;

//     mutation.mutate(payload, {
//       onSuccess: () => {
//         toast.success(
//           isCreateMode ? 'Project classification created' : 'Project classification updated'
//         );
//         setPendingAction(null);
//       },
//       onError: (err) => {
//         toast.error(err.message);
//         setPendingAction(null);
//       },
//     });
//   };

//   const performReset = () => {
//     setForm(initialForm);
//     setErrors({});
//     setPendingAction(null);
//   };

//   const handleConfirm = () => (pendingAction === 'save' ? performSave() : performReset());

//   const dialog = useMemo(() => {
//     if (pendingAction === 'reset') {
//       return {
//         title: 'Discard changes?',
//         description: 'Your unsaved edits will be lost and the form will return to the last saved values.',
//         confirmText: 'Discard',
//         variant: 'danger' as const,
//       };
//     }
//     return isCreateMode
//       ? {
//         title: 'Create project classification?',
//         description: 'This will record the classification details for this project.',
//         confirmText: 'Create',
//         variant: 'primary' as const,
//       }
//       : {
//         title: 'Save changes?',
//         description: 'The updated values will replace the current classification for this project.',
//         confirmText: 'Save changes',
//         variant: 'primary' as const,
//       };
//   }, [pendingAction, isCreateMode]);

//   // --------------------------------------------------------------------------
//   // Render states
//   // --------------------------------------------------------------------------

//   if (isLoading) return <ClassificationSkeleton />;

//   if (isError) {
//     return (
//       <Notice tone="danger" title="Unable to load project classification">
//         <span>{error.message}</span>
//         <Button type="button" variant="outline"
//           leftIcon={<RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />}
//           onClick={() => refetch()} disabled={isFetching} className="w-fit">
//           Try again
//         </Button>
//       </Notice>
//     );
//   }

//   const fieldsDisabled = !canEdit || isSaving;

//   // Keep a legacy/custom stored occupancy value selectable
//   const occupancyOptions =
//     form.occupancyType && !OCCUPANCY_OPTIONS.some((o) => o.value === form.occupancyType)
//       ? [{ label: form.occupancyType, value: form.occupancyType }, ...OCCUPANCY_OPTIONS]
//       : OCCUPANCY_OPTIONS;

//   return (
//     <>
//       <section aria-labelledby="classification-heading" className="flex flex-col gap-3">
//         <PageHeader
//           id="classification-heading"
//           icon={ClipboardList}
//           title="Project Classification"
//           description={
//             isCreateMode
//               ? 'No classification has been recorded for this project yet.'
//               : 'Building parameters and regulatory determinations for this project.'
//           }
//         />

//         {!canEdit && (
//           <Notice tone="info" title="View only">
//             <span>Your role doesn&apos;t have permission to edit the project classification.</span>
//           </Notice>
//         )}

//         <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-1.5">
//           <section aria-labelledby="classification-building">
//             <Card>
//               <CardHeader
//                 id="classification-building"
//                 icon={<Building2 className="size-4" />}
//                 title="Building details"
//                 subtitle="Physical characteristics of the structure."
//               />
//               <CardContent className="grid gap-4 sm:grid-cols-2">
//                 <SearchSelect
//                   label="Occupancy type"
//                   placeholder="Select occupancy type"
//                   options={occupancyOptions}
//                   value={form.occupancyType || null}
//                   onChange={handleSelect('occupancyType')}
//                   onClear={() => setField('occupancyType', '')}
//                   error={errors.occupancyType}
//                   disabled={fieldsDisabled}
//                 />

//                 <Field
//                   id="buildingHeight"
//                   label="Building height (m)"
//                   hint="Used for high-rise determination."
//                   error={errors.buildingHeight}
//                 >
//                   <Input
//                     id="buildingHeight"
//                     type="number"
//                     inputMode="decimal"
//                     min={0}
//                     step="any"
//                     value={form.buildingHeight}
//                     onChange={handleInput('buildingHeight')}
//                     disabled={fieldsDisabled}
//                     aria-invalid={!!errors.buildingHeight}
//                     aria-describedby={errors.buildingHeight ? 'buildingHeight-error' : undefined}
//                   />
//                 </Field>

//                 <Field id="numberOfStoreys" label="Number of storeys" error={errors.numberOfStoreys}>
//                   <Input
//                     id="numberOfStoreys"
//                     type="number"
//                     inputMode="numeric"
//                     min={0}
//                     step={1}
//                     value={form.numberOfStoreys}
//                     onChange={handleInput('numberOfStoreys')}
//                     disabled={fieldsDisabled}
//                     aria-invalid={!!errors.numberOfStoreys}
//                     aria-describedby={errors.numberOfStoreys ? 'numberOfStoreys-error' : undefined}
//                   />
//                 </Field>

//                 <Field id="dwellingUnits" label="Dwelling units" error={errors.dwellingUnits}>
//                   <Input
//                     id="dwellingUnits"
//                     type="number"
//                     inputMode="numeric"
//                     min={0}
//                     step={1}
//                     value={form.dwellingUnits}
//                     onChange={handleInput('dwellingUnits')}
//                     disabled={fieldsDisabled}
//                     aria-invalid={!!errors.dwellingUnits}
//                     aria-describedby={errors.dwellingUnits ? 'dwellingUnits-error' : undefined}
//                   />
//                 </Field>

//                 <Field id="builtUpArea" label="Built-up area (sq.m)" error={errors.builtUpArea}>
//                   <Input
//                     id="builtUpArea"
//                     type="number"
//                     inputMode="decimal"
//                     min={0}
//                     step="any"
//                     value={form.builtUpArea}
//                     onChange={handleInput('builtUpArea')}
//                     disabled={fieldsDisabled}
//                     aria-invalid={!!errors.builtUpArea}
//                     aria-describedby={errors.builtUpArea ? 'builtUpArea-error' : undefined}
//                   />
//                 </Field>
//               </CardContent>
//             </Card>
//           </section>

//           <section aria-labelledby="classification-permit">
//             <Card>
//               <CardHeader
//                 id="classification-permit"
//                 icon={<FileText className="size-4" />}
//                 title="Permit & drawings"
//                 subtitle="Approval reference and controlled drawing revision."
//               />
//               <CardContent className="grid gap-4 sm:grid-cols-2">
//                 <Field id="permitNumber" label="Permit number" error={errors.permitNumber}>
//                   <Input
//                     id="permitNumber"
//                     value={form.permitNumber}
//                     onChange={handleInput('permitNumber')}
//                     disabled={fieldsDisabled}
//                     autoComplete="off"
//                   />
//                 </Field>

//                 <Field id="permitValidTo" label="Permit valid to" error={errors.permitValidTo}>
//                   <Input
//                     id="permitValidTo"
//                     type="date"
//                     value={form.permitValidTo}
//                     onChange={handleInput('permitValidTo')}
//                     disabled={fieldsDisabled}
//                     aria-invalid={!!errors.permitValidTo}
//                     aria-describedby={errors.permitValidTo ? 'permitValidTo-error' : undefined}
//                   />
//                 </Field>

//                 <div className="sm:col-span-2">
//                   <Field
//                     id="controlledDrawingRevision"
//                     label="Controlled drawing revision"
//                     error={errors.controlledDrawingRevision}
//                   >
//                     <Input
//                       id="controlledDrawingRevision"
//                       value={form.controlledDrawingRevision}
//                       onChange={handleInput('controlledDrawingRevision')}
//                       disabled={fieldsDisabled}
//                       autoComplete="off"
//                     />
//                   </Field>
//                 </div>
//               </CardContent>
//             </Card>
//           </section>

//           <section aria-labelledby="classification-regulatory">
//             <Card>
//               <CardHeader
//                 id="classification-regulatory"
//                 icon={<ShieldCheck className="size-4" />}
//                 title="Regulatory determination"
//                 subtitle="Compliance outcomes. Leave as Pending until confirmed."
//               />
//               <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
//                 <SearchSelect
//                   label="High-rise"
//                   options={HIGH_RISE_OPTIONS}
//                   value={form.highRiseDetermination}
//                   onChange={handleSelect('highRiseDetermination')}
//                   isClearable={false}
//                   disabled={fieldsDisabled}
//                 />
//                 <SearchSelect
//                   label="Fire NOC"
//                   options={FIRE_NOC_OPTIONS}
//                   value={form.fireNocApplicability}
//                   onChange={handleSelect('fireNocApplicability')}
//                   isClearable={false}
//                   disabled={fieldsDisabled}
//                 />
//                 <div className="sm:col-span-2 lg:col-span-1">
//                   <SearchSelect
//                     label="Completion route"
//                     options={COMPLETION_ROUTE_OPTIONS}
//                     value={form.completionRoute}
//                     onChange={handleSelect('completionRoute')}
//                     isClearable={false}
//                     disabled={fieldsDisabled}
//                   />
//                 </div>
//               </CardContent>
//             </Card>
//           </section>

//           {canEdit && (
//             // <footer className="-mx-4 flex flex-col-reverse gap-2 border-t border-border bg-page/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
//             <footer className="flex my-2  flex-col-reverse gap-2 sm:flex-row sm:justify-end">
//               {!isCreateMode && (
//                 <Button type="button" variant="outline"
//                   leftIcon={<RotateCcw className="size-4" />}
//                   onClick={() => setPendingAction('reset')}
//                   disabled={!isDirty || isSaving} className="w-full sm:w-auto">
//                   Reset
//                 </Button>
//               )}
//               <Button type="submit"
//                 leftIcon={isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
//                 disabled={isSaving || (!isCreateMode && !isDirty)} className="w-full sm:w-auto">
//                 {isCreateMode ? 'Create classification' : 'Save changes'}
//               </Button>
//             </footer>
//           )}
//         </form>
//       </section>


//       <ConfirmDialog
//         open={pendingAction !== null}
//         title={dialog.title}
//         description={dialog.description}
//         confirmText={dialog.confirmText}
//         variant={dialog.variant}
//         loading={isSaving}
//         onConfirm={handleConfirm}
//         onCancel={() => setPendingAction(null)}
//       />
//     </>
//   );
// };

// export default ProjectClassification;





import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ChangeEvent, ReactNode } from 'react';
import { AlertCircle, Building2, ClipboardList, FileText, Loader2, RefreshCw, RotateCcw, Save, ShieldCheck } from 'lucide-react';

import { Card, CardContent, CardHeader } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { SearchSelect } from '../../components/ui/SearchSelect';
import type { SelectOption } from '../../components/ui/SearchSelect';
import { Skeleton } from '../../components/ui/Skeleton';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Button } from '../../components/ui/Button';
import { toast } from '../../components/ui/toast/Toast';
import { cn } from '../../lib/cn';
import { useAuthData } from '../../hooks/useAuthData';
import type { UserRole } from '../../features/slices/authSlice';
import {
  useCreateProjectClassification,
  useGetProjectClassification,
  useUpdateProjectClassification,
  type ICreateClassificationInput,
  type IProjectClassification,
} from '../../api_service/projectClassification_api/projectClassificationApi';
import { useParams } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';

// ============================================================================
// Constants
// ============================================================================

// Mirrors WRITE_ROLES in the API hooks file (export it there and import it here to avoid drift).
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

const OCCUPANCY_TYPES = [
  'Residential',
  'Commercial',
  'Industrial',
  'Institutional',
  'Assembly',
  'Mercantile',
  'Mixed Use',
  'Other',
] as const;

const OCCUPANCY_OPTIONS: SelectOption[] = OCCUPANCY_TYPES.map((o) => ({ label: o, value: o }));

const HIGH_RISE_OPTIONS: SelectOption[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'YES', label: 'Yes' },
  { value: 'NO', label: 'No' },
];

const FIRE_NOC_OPTIONS: SelectOption[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'REQUIRED', label: 'Required' },
  { value: 'NA', label: 'Not applicable' },
];

const COMPLETION_ROUTE_OPTIONS: SelectOption[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'COMPLETION', label: 'Completion certificate' },
  { value: 'OCCUPANCY', label: 'Occupancy certificate' },
  { value: 'PROFESSIONAL_DETERMINATION', label: 'Professional determination' },
];

// ============================================================================
// Form state helpers
// ============================================================================

interface FormState {
  occupancyType: string;
  buildingHeight: string;
  numberOfStoreys: string;
  dwellingUnits: string;
  builtUpArea: string;
  permitNumber: string;
  permitValidTo: string; // yyyy-MM-dd
  controlledDrawingRevision: string;
  highRiseDetermination: string;
  fireNocApplicability: string;
  completionRoute: string;
}

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMPTY_FORM: FormState = {
  occupancyType: '',
  buildingHeight: '',
  numberOfStoreys: '',
  dwellingUnits: '',
  builtUpArea: '',
  permitNumber: '',
  permitValidTo: '',
  controlledDrawingRevision: '',
  highRiseDetermination: 'PENDING',
  fireNocApplicability: 'PENDING',
  completionRoute: 'PENDING',
};

const numToStr = (value?: number | null): string =>
  value === undefined || value === null ? '' : String(value);

const dateToInput = (value?: string | Date | null): string => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

const toFormState = (c: IProjectClassification | null | undefined): FormState => {
  if (!c) return EMPTY_FORM;
  return {
    occupancyType: c.occupancyType ?? '',
    buildingHeight: numToStr(c.buildingHeight),
    numberOfStoreys: numToStr(c.numberOfStoreys),
    dwellingUnits: numToStr(c.dwellingUnits),
    builtUpArea: numToStr(c.builtUpArea),
    permitNumber: c.permitNumber ?? '',
    permitValidTo: dateToInput(c.permitValidTo),
    controlledDrawingRevision: c.controlledDrawingRevision ?? '',
    highRiseDetermination: c.highRiseDetermination ? String(c.highRiseDetermination) : 'PENDING',
    fireNocApplicability: c.fireNocApplicability ? String(c.fireNocApplicability) : 'PENDING',
    completionRoute: c.completionRoute ?? 'PENDING',
  };
};

const validate = (form: FormState): FormErrors => {
  const errors: FormErrors = {};

  const checkNumber = (key: keyof FormState, label: string, integerOnly = false) => {
    const raw = form[key].trim();
    if (!raw) return;
    const value = Number(raw);
    if (!Number.isFinite(value) || value < 0) {
      errors[key] = `${label} must be a positive number`;
    } else if (integerOnly && !Number.isInteger(value)) {
      errors[key] = `${label} must be a whole number`;
    }
  };

  checkNumber('buildingHeight', 'Building height');
  checkNumber('numberOfStoreys', 'Number of storeys', true);
  checkNumber('dwellingUnits', 'Dwelling units', true);
  checkNumber('builtUpArea', 'Built-up area');

  if (form.permitValidTo && Number.isNaN(new Date(form.permitValidTo).getTime())) {
    errors.permitValidTo = 'Enter a valid date';
  }

  return errors;
};

const buildPayload = (form: FormState): ICreateClassificationInput => {
  const payload: ICreateClassificationInput = {};

  if (form.occupancyType) payload.occupancyType = form.occupancyType;
  if (form.buildingHeight.trim()) payload.buildingHeight = Number(form.buildingHeight);
  if (form.numberOfStoreys.trim()) payload.numberOfStoreys = Number(form.numberOfStoreys);
  if (form.dwellingUnits.trim()) payload.dwellingUnits = Number(form.dwellingUnits);
  if (form.builtUpArea.trim()) payload.builtUpArea = Number(form.builtUpArea);
  if (form.permitNumber.trim()) payload.permitNumber = form.permitNumber.trim();
  if (form.permitValidTo) payload.permitValidTo = form.permitValidTo;
  if (form.controlledDrawingRevision.trim()) {
    payload.controlledDrawingRevision = form.controlledDrawingRevision.trim();
  }

  payload.highRiseDetermination = form.highRiseDetermination;
  payload.fireNocApplicability = form.fireNocApplicability;
  payload.completionRoute = form.completionRoute;

  return payload;
};

// ============================================================================
// Small presentational pieces
// ============================================================================

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

const Field = ({ id, label, hint, error, children }: FieldProps) => (
  <div className="flex flex-col gap-1.5">
    <Label htmlFor={id}>{label}</Label>
    {children}
    {error ? (
      <p id={`${id}-error`} role="alert" className="text-xs text-danger">
        {error}
      </p>
    ) : hint ? (
      <p className="text-xs text-muted">{hint}</p>
    ) : null}
  </div>
);

interface NoticeProps {
  tone: 'danger' | 'info';
  title: string;
  children?: ReactNode;
}

const Notice = ({ tone, title, children }: NoticeProps) => (
  <div
    role={tone === 'danger' ? 'alert' : 'status'}
    className={cn(
      'flex items-start gap-3 rounded-xl border px-4 py-3 text-sm',
      tone === 'danger'
        ? 'border-danger/30 bg-danger/10 text-danger'
        : 'border-border bg-surface-hover text-body'
    )}
  >
    <AlertCircle className="mt-0.5 size-4 shrink-0" />
    <div className="flex min-w-0 flex-col gap-2">
      <p className="font-medium">{title}</p>
      {children}
    </div>
  </div>
);

const ClassificationSkeleton = () => (
  <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading project classification">
    {[0, 1, 2].map((i) => (
      <Card key={i}>
        <div className="flex flex-col gap-2 border-b border-border px-4 py-4 sm:px-6">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-64 max-w-full" />
        </div>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          {[0, 1, 2, 3].map((j) => (
            <div key={j} className="flex flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-11 w-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    ))}
  </div>
);

// ============================================================================
// Confirm dialog config
// ============================================================================

type PendingAction = 'save' | 'reset' | null;

// ============================================================================
// Main component
// ============================================================================

const ProjectClassification = () => {
  const { projectId } = useParams() as { projectId: string }
  const { currentRole } = useAuthData();
  const canEdit = !!currentRole && WRITE_ROLES.includes(currentRole);

  const { data, isLoading, isError, error, refetch, isFetching } =
    useGetProjectClassification(projectId);
  const createMutation = useCreateProjectClassification(projectId);
  const updateMutation = useUpdateProjectClassification(projectId);

  const classification = data?.classification ?? null;
  const isCreateMode = !classification;
  const isSaving = createMutation.isPending || updateMutation.isPending;

  const initialForm = useMemo(() => toFormState(classification), [classification]);
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  // Re-sync the form whenever server data changes (initial load, save, refetch).
  useEffect(() => {
    setForm(initialForm);
    setErrors({});
  }, [initialForm]);

  const isDirty = useMemo(
    () => (Object.keys(form) as Array<keyof FormState>).some((k) => form[k] !== initialForm[k]),
    [form, initialForm]
  );

  const setField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  }, []);

  const handleInput = (key: keyof FormState) => (e: ChangeEvent<HTMLInputElement>) =>
    setField(key, e.target.value);

  const handleSelect = (key: keyof FormState) => (option: SelectOption) =>
    setField(key, String(option.value));

  // Step 1: validate, then ask for confirmation
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canEdit || isSaving) return;

    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.values(validationErrors).some(Boolean)) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    setPendingAction('save');
  };

  // Step 2: user confirmed
  const performSave = () => {
    const payload = buildPayload(form);
    const mutation = isCreateMode ? createMutation : updateMutation;

    mutation.mutate(payload, {
      onSuccess: () => {
        toast.success(
          isCreateMode ? 'Project classification created' : 'Project classification updated'
        );
        setPendingAction(null);
      },
      onError: (err) => {
        toast.error(err.message);
        setPendingAction(null);
      },
    });
  };

  const performReset = () => {
    setForm(initialForm);
    setErrors({});
    setPendingAction(null);
  };

  const handleConfirm = () => (pendingAction === 'save' ? performSave() : performReset());

  const dialog = useMemo(() => {
    if (pendingAction === 'reset') {
      return {
        title: 'Discard changes?',
        description: 'Your unsaved edits will be lost and the form will return to the last saved values.',
        confirmText: 'Discard',
        variant: 'danger' as const,
      };
    }
    return isCreateMode
      ? {
        title: 'Create project classification?',
        description: 'This will record the classification details for this project.',
        confirmText: 'Create',
        variant: 'primary' as const,
      }
      : {
        title: 'Save changes?',
        description: 'The updated values will replace the current classification for this project.',
        confirmText: 'Save changes',
        variant: 'primary' as const,
      };
  }, [pendingAction, isCreateMode]);

  // --------------------------------------------------------------------------
  // Render states
  // --------------------------------------------------------------------------

  if (isLoading) return <ClassificationSkeleton />;

  if (isError) {
    return (
      <Notice tone="danger" title="Unable to load project classification">
        <span>{error.message}</span>
        <Button type="button" variant="outline"
          leftIcon={<RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />}
          onClick={() => refetch()} disabled={isFetching} className="w-fit">
          Try again
        </Button>
      </Notice>
    );
  }

  const fieldsDisabled = !canEdit || isSaving;

  // Keep a legacy/custom stored occupancy value selectable
  const occupancyOptions =
    form.occupancyType && !OCCUPANCY_OPTIONS.some((o) => o.value === form.occupancyType)
      ? [{ label: form.occupancyType, value: form.occupancyType }, ...OCCUPANCY_OPTIONS]
      : OCCUPANCY_OPTIONS;

  return (
    <>
      <section aria-labelledby="classification-heading" className="flex flex-col gap-3">
        <PageHeader
          id="classification-heading"
          icon={ClipboardList}
          title="Project Classification"
          description={
            isCreateMode
              ? 'No classification has been recorded for this project yet.'
              : 'Building parameters and regulatory determinations for this project.'
          }
        />

        {!canEdit && (
          <Notice tone="info" title="View only">
            <span>Your role doesn&apos;t have permission to edit the project classification.</span>
          </Notice>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-1.5">
          <section aria-labelledby="classification-building">
            <Card>
              <CardHeader
                id="classification-building"
                icon={<Building2 className="size-4" />}
                title="Building details"
                subtitle="Physical characteristics of the structure."
              />
              <CardContent className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                <SearchSelect
                  label="Occupancy type"
                  placeholder="Select occupancy type"
                  options={occupancyOptions}
                  value={form.occupancyType || null}
                  onChange={handleSelect('occupancyType')}
                  onClear={() => setField('occupancyType', '')}
                  error={errors.occupancyType}
                  disabled={fieldsDisabled}
                />

                <Field
                  id="buildingHeight"
                  label="Building height (m)"
                  hint="Used for high-rise determination."
                  error={errors.buildingHeight}
                >
                  <Input
                    id="buildingHeight"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={form.buildingHeight}
                    onChange={handleInput('buildingHeight')}
                    disabled={fieldsDisabled}
                    aria-invalid={!!errors.buildingHeight}
                    aria-describedby={errors.buildingHeight ? 'buildingHeight-error' : undefined}
                  />
                </Field>

                <Field id="numberOfStoreys" label="Number of storeys" error={errors.numberOfStoreys}>
                  <Input
                    id="numberOfStoreys"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={form.numberOfStoreys}
                    onChange={handleInput('numberOfStoreys')}
                    disabled={fieldsDisabled}
                    aria-invalid={!!errors.numberOfStoreys}
                    aria-describedby={errors.numberOfStoreys ? 'numberOfStoreys-error' : undefined}
                  />
                </Field>

                <Field id="dwellingUnits" label="Dwelling units" error={errors.dwellingUnits}>
                  <Input
                    id="dwellingUnits"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={1}
                    value={form.dwellingUnits}
                    onChange={handleInput('dwellingUnits')}
                    disabled={fieldsDisabled}
                    aria-invalid={!!errors.dwellingUnits}
                    aria-describedby={errors.dwellingUnits ? 'dwellingUnits-error' : undefined}
                  />
                </Field>

                <Field id="builtUpArea" label="Built-up area (sq.m)" error={errors.builtUpArea}>
                  <Input
                    id="builtUpArea"
                    type="number"
                    inputMode="decimal"
                    min={0}
                    step="any"
                    value={form.builtUpArea}
                    onChange={handleInput('builtUpArea')}
                    disabled={fieldsDisabled}
                    aria-invalid={!!errors.builtUpArea}
                    aria-describedby={errors.builtUpArea ? 'builtUpArea-error' : undefined}
                  />
                </Field>
              </CardContent>
            </Card>
          </section>

          <section aria-labelledby="classification-permit">
            <Card>
              <CardHeader
                id="classification-permit"
                icon={<FileText className="size-4" />}
                title="Permit & drawings"
                subtitle="Approval reference and controlled drawing revision."
              />
              <CardContent className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                <Field id="permitNumber" label="Permit number" error={errors.permitNumber}>
                  <Input
                    id="permitNumber"
                    value={form.permitNumber}
                    onChange={handleInput('permitNumber')}
                    disabled={fieldsDisabled}
                    autoComplete="off"
                  />
                </Field>

                <Field id="permitValidTo" label="Permit valid to" error={errors.permitValidTo}>
                  <Input
                    id="permitValidTo"
                    type="date"
                    value={form.permitValidTo}
                    onChange={handleInput('permitValidTo')}
                    disabled={fieldsDisabled}
                    aria-invalid={!!errors.permitValidTo}
                    aria-describedby={errors.permitValidTo ? 'permitValidTo-error' : undefined}
                  />
                </Field>

                <div className="sm:col-span-2 lg:col-span-1">
                  <Field
                    id="controlledDrawingRevision"
                    label="Controlled drawing revision"
                    error={errors.controlledDrawingRevision}
                  >
                    <Input
                      id="controlledDrawingRevision"
                      value={form.controlledDrawingRevision}
                      onChange={handleInput('controlledDrawingRevision')}
                      disabled={fieldsDisabled}
                      autoComplete="off"
                    />
                  </Field>
                </div>
              </CardContent>
            </Card>
          </section>

          <section aria-labelledby="classification-regulatory">
            <Card>
              <CardHeader
                id="classification-regulatory"
                icon={<ShieldCheck className="size-4" />}
                title="Regulatory determination"
                subtitle="Compliance outcomes. Leave as Pending until confirmed."
              />
              <CardContent className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
                <SearchSelect
                  label="High-rise"
                  options={HIGH_RISE_OPTIONS}
                  value={form.highRiseDetermination}
                  onChange={handleSelect('highRiseDetermination')}
                  isClearable={false}
                  disabled={fieldsDisabled}
                />
                <SearchSelect
                  label="Fire NOC"
                  options={FIRE_NOC_OPTIONS}
                  value={form.fireNocApplicability}
                  onChange={handleSelect('fireNocApplicability')}
                  isClearable={false}
                  disabled={fieldsDisabled}
                />
                <div className="sm:col-span-2 lg:col-span-1">
                  <SearchSelect
                    label="Completion route"
                    options={COMPLETION_ROUTE_OPTIONS}
                    value={form.completionRoute}
                    onChange={handleSelect('completionRoute')}
                    isClearable={false}
                    disabled={fieldsDisabled}
                  />
                </div>
              </CardContent>
            </Card>
          </section>

          {canEdit && (
            // <footer className="-mx-4 flex flex-col-reverse gap-2 border-t border-border bg-page/95 px-4 py-3 backdrop-blur sm:static sm:mx-0 sm:flex-row sm:justify-end sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <footer className="flex my-2  flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              {!isCreateMode && (
                <Button type="button" variant="outline"
                  leftIcon={<RotateCcw className="size-4" />}
                  onClick={() => setPendingAction('reset')}
                  disabled={!isDirty || isSaving} className="w-full sm:w-auto">
                  Reset
                </Button>
              )}
              <Button type="submit"
                leftIcon={isSaving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                disabled={isSaving || (!isCreateMode && !isDirty)} className="w-full sm:w-auto">
                {isCreateMode ? 'Create classification' : 'Save changes'}
              </Button>
            </footer>
          )}
        </form>
      </section>


      <ConfirmDialog
        open={pendingAction !== null}
        title={dialog.title}
        description={dialog.description}
        confirmText={dialog.confirmText}
        variant={dialog.variant}
        loading={isSaving}
        onConfirm={handleConfirm}
        onCancel={() => setPendingAction(null)}
      />
    </>
  );
};

export default ProjectClassification;  