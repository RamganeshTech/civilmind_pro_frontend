// import { useMemo, useRef, useState } from 'react';
// import { useNavigate, useParams } from 'react-router-dom';
// import {
//   AlertCircle, ArrowLeft, ClipboardCheck, Download, FileCheck2, FileText,
//   Loader2, UploadCloud, Video,
// } from 'lucide-react';

// import { Card, CardContent } from '../../components/ui/Card';
// import { Input } from '../../components/ui/Input';
// import { Label } from '../../components/ui/Label';
// import { Button } from '../../components/ui/Button';
// import { Skeleton } from '../../components/ui/Skeleton';
// import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
// import { toast } from '../../components/ui/toast/Toast';
// import { cn } from '../../lib/cn';
// import { PageHeader } from '../../components/ui/PageHeader';
// import {
//   useGetStatutoryFormByIdV2,
//   useUpdateStatutoryFormDraft,
//   useUploadStatutoryProofs,
//   useSignStatutoryForm,
//   type IStatutoryFormEvidence,
//   type StatutoryFormApplicability,
// } from '../../api_service/statutoryForm_api/statutoryFormApi';


// import { ImageGallery, type IFileUpload } from '../../components/shared/ImageGallery';

// // Display-only labels — mirrors STATUTORY_FORMS_CONFIG. Keep in sync, or
// // move to a shared constants file imported by both List and Single pages.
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

// const SIGNER_ROLES = [
//   'Registered Architect / Engineer',
//   'Registered Structural Engineer',
//   'Registered Construction Engineer',
//   'Quality Auditor',
//   'Fire & Life Safety Consultant',
//   'MEP Lead',
//   'Compliance Manager',
// ];

// const MAX_FILES = 20;

// const StatutoryFormSingle = () => {
//   const { projectId, formId: recordId } = useParams() as { projectId: string; formId: string };
//   const navigate = useNavigate();

//   const { data: form, isLoading, isError, error } = useGetStatutoryFormByIdV2(projectId, recordId);
//   const draftMutation = useUpdateStatutoryFormDraft(projectId);
//   const uploadMutation = useUploadStatutoryProofs(projectId);
//   const signMutation = useSignStatutoryForm(projectId);

//   const [applicability, setApplicability] = useState<StatutoryFormApplicability | null>(null);
//   const [naReason, setNaReason] = useState('');
//   const [isSavingDraft, setIsSavingDraft] = useState(false);

//   const [pendingFiles, setPendingFiles] = useState<File[]>([]);
//   const [isUploading, setIsUploading] = useState(false);
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   const [signRole, setSignRole] = useState('');
//   const [signReg, setSignReg] = useState('');
//   const [showSignConfirm, setShowSignConfirm] = useState(false);
//   const [isSigning, setIsSigning] = useState(false);

//   const label = form ? FORM_LABELS[form.formId] : undefined;
//   const isLocked = form?.status === 'COMPLETE' || form?.status === 'NA';
//   const currentApplicability = applicability ?? form?.applicability ?? 'REQUIRED';
//   const applicabilityDirty =
//     !!form &&
//     (currentApplicability !== form.applicability ||
//       (currentApplicability === 'NA' && naReason.trim() !== (form.naReason ?? '')));

//   const { images, pdfs, videoCount } = useMemo(() => {
//     const evidences = (form?.evidenceIds ?? []).filter(
//       (e): e is IStatutoryFormEvidence => typeof e !== 'string' && !!e.proof
//     );
//     return {
//       images: evidences
//         .filter((e) => e.proof!.type === 'image')
//         .map<IFileUpload>((e) => ({
//           type: 'image',
//           key: e.proof!.key,
//           url: e.proof!.url,
//           originalName: e.proof!.originalName,
//           uploadedAt: e.proof!.uploadedAt ?? new Date().toISOString(),
//         })),
//       pdfs: evidences.filter((e) => e.proof!.type === 'pdf'),
//       videoCount: evidences.filter((e) => e.proof!.type === 'video').length,
//     };
//   }, [form]);

//   if (isLoading) {
//     return (
//       <div className="flex flex-col gap-3">
//         <Skeleton className="h-8 w-64" />
//         <Skeleton className="h-40 w-full rounded-xl" />
//         <Skeleton className="h-32 w-full rounded-xl" />
//       </div>
//     );
//   }

//   if (isError || !form) {
//     return (
//       <div
//         role="alert"
//         className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
//       >
//         <AlertCircle className="mt-0.5 size-4 shrink-0" />
//         <span>{error?.message ?? 'Statutory form not found'}</span>
//       </div>
//     );
//   }

//   const handleSaveDraft = async () => {
//     setIsSavingDraft(true);
//     try {
//       await draftMutation.mutateAsync({
//         formId: recordId,
//         payload: {
//           applicability: currentApplicability,
//           naReason: currentApplicability === 'NA' ? naReason.trim() : undefined,
//         },
//       });
//       toast.success('Draft saved');
//     } catch (err: any) {
//       toast.error(err.message || 'Failed to save draft');
//     } finally {
//       setIsSavingDraft(false);
//     }
//   };

//   const handleFilesSelected = (fileList: FileList | null) => {
//     if (!fileList || fileList.length === 0) return;
//     const files = Array.from(fileList);
//     if (files.length > MAX_FILES) {
//       toast.error(`You can upload at most ${MAX_FILES} files at a time`);
//       return;
//     }
//     setPendingFiles(files);
//   };

//   const handleUpload = async () => {
//     if (pendingFiles.length === 0) return;
//     setIsUploading(true);
//     try {
//       await uploadMutation.mutateAsync({ formId: recordId, files: pendingFiles });
//       toast.success('Proofs uploaded');
//       setPendingFiles([]);
//       if (fileInputRef.current) fileInputRef.current.value = '';
//     } catch (err: any) {
//       toast.error(err.message || 'Failed to upload proofs');
//     } finally {
//       setIsUploading(false);
//     }
//   };

//   const handleSign = async () => {
//     setIsSigning(true);
//     try {
//       await signMutation.mutateAsync({
//         formId: recordId,
//         payload: { role: signRole, registrationNumber: signReg.trim() },
//       });
//       toast.success('Form signed');
//     } catch (err: any) {
//       toast.error(err.message || 'Failed to sign form');
//     } finally {
//       setIsSigning(false);
//       setShowSignConfirm(false);
//     }
//   };

//   const canSign = !isLocked && (currentApplicability === 'NA' || images.length + pdfs.length > 0);

//   return (
//     <div className="flex flex-col gap-3">
//       <Button
//         type="button"
//         variant="outline"
//         leftIcon={<ArrowLeft className="size-4" />}
//         onClick={() => navigate(`/project-layout/${projectId}/statutory-forms`)}
//         className="w-fit"
//       >
//         Back to forms
//       </Button>

//       <PageHeader
//         title={label?.title ?? form.formId}
//         icon={ClipboardCheck}
//         description={`${form.formId} · Gate ${form.gateId} · ${form.source}`}
//       />

//       {/* Applicability */}
//       <Card>
//         <CardContent className="flex flex-col gap-3 py-4">
//           <div className="flex flex-wrap items-center justify-between gap-2">
//             <Label className="text-sm font-semibold text-heading">Applicability</Label>
//             <span
//               className={cn(
//                 'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
//                 form.status === 'COMPLETE' && 'bg-success/10 text-success',
//                 form.status === 'NA' && 'bg-muted/20 text-muted',
//                 form.status === 'DRAFT' && 'bg-warning/10 text-warning'
//               )}
//             >
//               {form.status === 'DRAFT' ? 'PENDING' : form.status}
//             </span>
//           </div>

//           <div className="flex gap-2">
//             {(['REQUIRED', 'NA'] as StatutoryFormApplicability[]).map((opt) => (
//               <button
//                 key={opt}
//                 type="button"
//                 disabled={isLocked}
//                 onClick={() => setApplicability(opt)}
//                 className={cn(
//                   'rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
//                   currentApplicability === opt
//                     ? 'border-primary bg-primary/10 text-primary'
//                     : 'border-border text-muted hover:bg-surface-hover',
//                   isLocked && 'opacity-60'
//                 )}
//               >
//                 {opt === 'NA' ? 'Not Applicable' : 'Required'}
//               </button>
//             ))}
//           </div>

//           {currentApplicability === 'NA' && (
//             <div className="flex flex-col gap-1.5">
//               <Label htmlFor="naReason" className="text-xs">Reason for N/A</Label>
//               <Input
//                 id="naReason"
//                 value={naReason || form.naReason || ''}
//                 onChange={(e) => setNaReason(e.target.value)}
//                 disabled={isLocked}
//                 placeholder="Professional reason this record is not applicable"
//               />
//             </div>
//           )}

//           {!isLocked && (
//             <Button
//               type="button"
//               variant="outline"
//               onClick={handleSaveDraft}
//               disabled={!applicabilityDirty || isSavingDraft}
//               className="w-full sm:w-auto"
//               leftIcon={isSavingDraft ? <Loader2 className="size-4 animate-spin" /> : undefined}
//             >
//               Save changes
//             </Button>
//           )}
//         </CardContent>
//       </Card>

//       {/* Evidence — images */}
//       <Card>
//         <CardContent className="flex flex-col gap-3 py-4">
//           <Label className="text-sm font-semibold text-heading">Image Proofs</Label>
//           <ImageGallery images={images} />
//         </CardContent>
//       </Card>

//       {/* Evidence — PDFs (separate layout, not the gallery) */}
//       <Card>
//         <CardContent className="flex flex-col gap-3 py-4">
//           <Label className="text-sm font-semibold text-heading">Document Proofs (PDF)</Label>
//           {pdfs.length === 0 ? (
//             <p className="text-sm text-muted">No PDF documents uploaded yet.</p>
//           ) : (
//             <div className="flex flex-col gap-2">
//               {pdfs.map((e) => (
//                 <div
//                   key={e._id}
//                   className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
//                 >
//                   <div className="flex min-w-0 items-center gap-2">
//                     <FileText className="size-5 shrink-0 text-danger" />
//                     <div className="min-w-0">
//                       <p className="truncate text-sm font-medium text-heading">
//                         {e.proof?.originalName ?? 'PDF Document'}
//                       </p>
//                       {e.proof?.uploadedAt && (
//                         <p className="text-xs text-muted">
//                           {new Date(e.proof.uploadedAt).toLocaleString()}
//                         </p>
//                       )}
//                     </div>
//                   </div>
//                   <a
//                     href={e.proof?.url}
//                     target="_blank"
//                     rel="noopener noreferrer"
//                     className="shrink-0"
//                   >
//                     <Button type="button" variant="outline" leftIcon={<Download className="size-4" />}>
//                       Open
//                     </Button>
//                   </a>
//                 </div>
//               ))}
//             </div>
//           )}
//         </CardContent>
//       </Card>

//       {/* Evidence — Video (TODO: component to be provided) */}
//       <Card>
//         <CardContent className="flex flex-col gap-2 py-4">
//           <Label className="text-sm font-semibold text-heading">Video Proofs</Label>
//           {/* TODO: render video proofs here once the video player component is provided.
//               videoCount currently holds how many video evidence objects exist for this form. */}
//           <p className="flex items-center gap-2 text-sm text-muted">
//             <Video className="size-4" />
//             {videoCount > 0 ? `${videoCount} video(s) attached — viewer coming soon` : 'No videos uploaded yet.'}
//           </p>
//         </CardContent>
//       </Card>

//       {/* Upload */}
//       {!isLocked && (
//         <Card>
//           <CardContent className="flex flex-col gap-3 py-4">
//             <Label className="text-sm font-semibold text-heading">Attach Proofs</Label>
//             <input
//               ref={fileInputRef}
//               type="file"
//               multiple
//               accept="image/*,application/pdf,video/*"
//               onChange={(e) => handleFilesSelected(e.target.files)}
//               className="text-sm"
//             />
//             {pendingFiles.length > 0 && (
//               <p className="text-xs text-muted">{pendingFiles.length} file(s) selected</p>
//             )}
//             <Button
//               type="button"
//               onClick={handleUpload}
//               disabled={pendingFiles.length === 0 || isUploading}
//               leftIcon={isUploading ? <Loader2 className="size-4 animate-spin" /> : <UploadCloud className="size-4" />}
//               className="w-full sm:w-auto"
//             >
//               {isUploading ? 'Uploading…' : 'Upload'}
//             </Button>
//           </CardContent>
//         </Card>
//       )}

//       {/* Sign / Approve */}
//       <Card>
//         <CardContent className="flex flex-col gap-3 py-4">
//           <Label className="text-sm font-semibold text-heading">Approval</Label>

//           {form.signOff ? (
//             <div className="rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm">
//               <p className="flex items-center gap-2 font-medium text-success">
//                 <FileCheck2 className="size-4" /> Signed
//               </p>
//               <p className="mt-1 text-xs text-body">
//                 {form.signOff.actorName} · {form.signOff.actorRole} · Reg {form.signOff.actorReg}
//               </p>
//               <p className="text-xs text-muted">
//                 {new Date(form.signOff.signedAt).toLocaleString()}
//               </p>
//             </div>
//           ) : (
//             <>
//               <div className="grid gap-3 sm:grid-cols-2">
//                 <div className="flex flex-col gap-1.5">
//                   <Label htmlFor="signRole" className="text-xs">Signing as role</Label>
//                   <select
//                     id="signRole"
//                     value={signRole}
//                     onChange={(e) => setSignRole(e.target.value)}
//                     className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
//                   >
//                     <option value="">Select role</option>
//                     {SIGNER_ROLES.map((r) => (
//                       <option key={r} value={r}>{r}</option>
//                     ))}
//                   </select>
//                 </div>
//                 <div className="flex flex-col gap-1.5">
//                   <Label htmlFor="signReg" className="text-xs">Registration number</Label>
//                   <Input
//                     id="signReg"
//                     value={signReg}
//                     onChange={(e) => setSignReg(e.target.value)}
//                     autoComplete="off"
//                   />
//                 </div>
//               </div>
//               <Button
//                 type="button"
//                 onClick={() => setShowSignConfirm(true)}
//                 disabled={!canSign || !signRole || !signReg.trim() || isSigning}
//                 className="w-full sm:w-auto"
//               >
//                 {currentApplicability === 'NA' ? 'Approve N/A Determination' : 'Complete & Sign Record'}
//               </Button>
//               {!canSign && currentApplicability !== 'NA' && (
//                 <p className="text-xs text-muted">At least one proof must be attached before signing.</p>
//               )}
//             </>
//           )}
//         </CardContent>
//       </Card>

//       <ConfirmDialog
//         open={showSignConfirm}
//         title="Sign this record?"
//         description="Confirm this record has been reviewed against the project source set and attached evidence. This cannot be edited once signed."
//         confirmText="Sign"
//         variant="primary"
//         loading={isSigning}
//         onConfirm={handleSign}
//         onCancel={() => setShowSignConfirm(false)}
//       />
//     </div>
//   );
// };

// export default StatutoryFormSingle;





// import { useMemo, useRef, useState } from 'react';
// import { useNavigate, useParams } from 'react-router-dom';
// import {
//   AlertCircle, ArrowLeft, ClipboardCheck, Download, FileCheck2, FileText,
//   Loader2, UploadCloud, Video,
// } from 'lucide-react';

// import { Card, CardContent } from '../../components/ui/Card';
// import { Input } from '../../components/ui/Input';
// import { Label } from '../../components/ui/Label';
// import { Button } from '../../components/ui/Button';
// import { Skeleton } from '../../components/ui/Skeleton';
// import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
// import { toast } from '../../components/ui/toast/Toast';
// import { cn } from '../../lib/cn';
// import { PageHeader } from '../../components/ui/PageHeader';
// import { ImageGallery, type IFileUpload } from '../../components/shared/ImageGallery';
// import {
//   useGetStatutoryFormByIdV2,
//   useUpdateStatutoryFormDraft,
//   useUploadStatutoryProofs,
//   useSignStatutoryForm,
//   type IStatutoryFormEvidence,
//   type StatutoryFormApplicability,
// } from '../../api_service/statutoryForm_api/statutoryFormApi';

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

// const SIGNER_ROLES = [
//   'Registered Architect / Engineer',
//   'Registered Structural Engineer',
//   'Registered Construction Engineer',
//   'Quality Auditor',
//   'Fire & Life Safety Consultant',
//   'MEP Lead',
//   'Compliance Manager',
// ];

// const MAX_FILES = 20;

// const StatutoryFormSingle = () => {
//   const { projectId, formId: recordId } = useParams() as { projectId: string; formId: string };
//   const navigate = useNavigate();

//   const { data: form, isLoading, isError, error } = useGetStatutoryFormByIdV2(projectId, recordId);
//   const draftMutation = useUpdateStatutoryFormDraft(projectId);
//   const uploadMutation = useUploadStatutoryProofs(projectId);
//   const signMutation = useSignStatutoryForm(projectId);

//   const [applicability, setApplicability] = useState<StatutoryFormApplicability | null>(null);
//   const [naReason, setNaReason] = useState('');
//   const [isSavingDraft, setIsSavingDraft] = useState(false);

//   const [pendingFiles, setPendingFiles] = useState<File[]>([]);
//   const [isUploading, setIsUploading] = useState(false);
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   const [signRole, setSignRole] = useState('');
//   const [signReg, setSignReg] = useState('');
//   const [showSignConfirm, setShowSignConfirm] = useState(false);
//   const [isSigning, setIsSigning] = useState(false);

//   const label = form ? FORM_LABELS[form.formId] : undefined;
//   const isLocked = form?.status === 'COMPLETE' || form?.status === 'NA';
//   const currentApplicability = applicability ?? form?.applicability ?? 'REQUIRED';
//   const applicabilityDirty =
//     !!form &&
//     (currentApplicability !== form.applicability ||
//       (currentApplicability === 'NA' && naReason.trim() !== (form.naReason ?? '')));

//   const { images, pdfs, videoCount } = useMemo(() => {
//     const evidences = (form?.evidenceIds ?? []).filter(
//       (e): e is IStatutoryFormEvidence => typeof e !== 'string' && !!e.proof
//     );
//     return {
//       images: evidences
//         .filter((e) => e.proof!.type === 'image')
//         .map<IFileUpload>((e) => ({
//           type: 'image',
//           key: e.proof!.key,
//           url: e.proof!.url,
//           originalName: e.proof!.originalName,
//           uploadedAt: e.proof!.uploadedAt ?? new Date().toISOString(),
//         })),
//       pdfs: evidences.filter((e) => e.proof!.type === 'pdf'),
//       videoCount: evidences.filter((e) => e.proof!.type === 'video').length,
//     };
//   }, [form]);

//   if (isLoading) {
//     return (
//       <div className="flex flex-col gap-2">
//         <Skeleton className="h-16 w-full rounded-xl" />
//         <Skeleton className="h-20 w-full rounded-lg" />
//         <Skeleton className="h-24 w-full rounded-lg" />
//       </div>
//     );
//   }

//   if (isError || !form) {
//     return (
//       <div role="alert" className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
//         <AlertCircle className="size-4 shrink-0" />
//         <span>{error?.message ?? 'Statutory form not found'}</span>
//       </div>
//     );
//   }

//   const handleSaveDraft = async () => {
//     setIsSavingDraft(true);
//     try {
//       await draftMutation.mutateAsync({
//         formId: form.gateId,
//         payload: {
//           applicability: currentApplicability,
//           naReason: currentApplicability === 'NA' ? naReason.trim() : undefined,
//         },
//       });
//       toast.success('Saved');
//     } catch (err: any) {
//       toast.error(err.message || 'Failed to save');
//     } finally {
//       setIsSavingDraft(false);
//     }
//   };

//   const handleFilesSelected = (fileList: FileList | null) => {
//     if (!fileList || fileList.length === 0) return;
//     const files = Array.from(fileList);
//     if (files.length > MAX_FILES) {
//       toast.error(`Max ${MAX_FILES} files at a time`);
//       return;
//     }
//     setPendingFiles(files);
//   };

//   const handleUpload = async () => {
//     if (pendingFiles.length === 0) return;
//     setIsUploading(true);
//     try {
//       await uploadMutation.mutateAsync({ formId: recordId, files: pendingFiles });
//       toast.success('Proofs uploaded');
//       setPendingFiles([]);
//       if (fileInputRef.current) fileInputRef.current.value = '';
//     } catch (err: any) {
//       toast.error(err.message || 'Failed to upload');
//     } finally {
//       setIsUploading(false);
//     }
//   };

//   const handleSign = async () => {
//     setIsSigning(true);
//     try {
//       await signMutation.mutateAsync({
//         formId: form.gateId,
//         payload: { role: signRole, registrationNumber: signReg.trim() },
//       });
//       toast.success('Signed');
//     } catch (err: any) {
//       toast.error(err.message || 'Failed to sign');
//     } finally {
//       setIsSigning(false);
//       setShowSignConfirm(false);
//     }
//   };

//   const canSign = !isLocked && (currentApplicability === 'NA' || images.length + pdfs.length > 0);

//   return (
//     <div className="flex flex-col gap-2.5 text-sm">
//       <PageHeader
//         title={label?.title ?? form.formId}
//         icon={ClipboardCheck}
//         description={`${form.formId} · Gate ${form.gateId} · ${form.source}`}
//         action={
//           <Button
//             type="button"
//             variant="outline"
//             leftIcon={<ArrowLeft className="size-4" />}
//             onClick={() => navigate(`/project-layout/${projectId}/statutory-forms`)}
//             className="w-full sm:w-auto"
//           >
//             Back to forms
//           </Button>
//         }
//       />

//       {/* Applicability — single row, 3 columns */}
//       <Card>
//         <CardContent className="grid gap-2 py-2.5 sm:grid-cols-3 sm:items-center">
//           <div className="flex flex-wrap items-center gap-2">
//             <span
//               className={cn(
//                 'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
//                 form.status === 'COMPLETE' && 'bg-success/10 text-success',
//                 form.status === 'NA' && 'bg-muted/20 text-muted',
//                 form.status === 'DRAFT' && 'bg-warning/10 text-warning'
//               )}
//             >
//               {form.status === 'DRAFT' ? 'PENDING' : form.status}
//             </span>
//             {(['REQUIRED', 'NA'] as StatutoryFormApplicability[]).map((opt) => (
//               <button
//                 key={opt}
//                 type="button"
//                 disabled={isLocked}
//                 onClick={() => setApplicability(opt)}
//                 className={cn(
//                   'rounded-md border px-2 py-1 text-xs font-medium transition-colors',
//                   currentApplicability === opt
//                     ? 'border-primary bg-primary/10 text-primary'
//                     : 'border-border text-muted hover:bg-surface-hover',
//                   isLocked && 'opacity-60'
//                 )}
//               >
//                 {opt === 'NA' ? 'Not Applicable' : 'Required'}
//               </button>
//             ))}
//           </div>

//           <Input
//             value={naReason || form.naReason || ''}
//             onChange={(e) => setNaReason(e.target.value)}
//             disabled={isLocked || currentApplicability !== 'NA'}
//             placeholder={currentApplicability === 'NA' ? 'N/A reason' : 'N/A reason (select Not Applicable)'}
//             className="h-8 text-xs"
//           />

//           {!isLocked ? (
//             <Button
//               type="button"
//               size="sm"
//               variant="outline"
//               onClick={handleSaveDraft}
//               disabled={!applicabilityDirty || isSavingDraft}
//               className="h-8 w-full text-xs sm:w-auto sm:justify-self-end"
//               leftIcon={isSavingDraft ? <Loader2 className="size-3.5 animate-spin" /> : undefined}
//             >
//               Save changes
//             </Button>
//           ) : (
//             <span />
//           )}
//         </CardContent>
//       </Card>

//       {/* Attach Proofs + Approval — same row, 2 columns */}
//       <div className="grid gap-2.5 sm:grid-cols-2">
//         {!isLocked && (
//           <Card>
//             <CardContent className="flex flex-col gap-2 py-2.5">
//               <Label className="text-xs font-semibold text-heading">Attach Proofs</Label>
//               <div className="flex flex-wrap items-center gap-2">
//                 <input
//                   ref={fileInputRef}
//                   type="file"
//                   multiple
//                   accept="image/*,application/pdf,video/*"
//                   onChange={(e) => handleFilesSelected(e.target.files)}
//                   className="min-w-0 flex-1 text-xs"
//                 />
//                 <Button
//                   type="button"
//                   size="sm"
//                   onClick={handleUpload}
//                   disabled={pendingFiles.length === 0 || isUploading}
//                   leftIcon={isUploading ? <Loader2 className="size-3.5 animate-spin" /> : <UploadCloud className="size-3.5" />}
//                   className="h-8 px-2.5 text-xs"
//                 >
//                   {isUploading ? 'Uploading…' : `Upload${pendingFiles.length ? ` (${pendingFiles.length})` : ''}`}
//                 </Button>
//               </div>
//             </CardContent>
//           </Card>
//         )}

//         <Card className={cn(isLocked && 'sm:col-span-2')}>
//           <CardContent className="flex flex-col gap-2 py-2.5">
//             <Label className="text-xs font-semibold text-heading">Approval</Label>
//             {form.signOff ? (
//               <div className="flex items-center gap-2 text-xs text-success">
//                 <FileCheck2 className="size-4 shrink-0" />
//                 <span className="truncate">
//                   Signed by {form.signOff.actorName} · {form.signOff.actorRole} · Reg {form.signOff.actorReg} ·{' '}
//                   {new Date(form.signOff.signedAt).toLocaleDateString()}
//                 </span>
//               </div>
//             ) : (
//               <div className="flex flex-wrap items-center gap-2">
//                 <select
//                   value={signRole}
//                   onChange={(e) => setSignRole(e.target.value)}
//                   className="h-8 rounded-md border border-border bg-surface px-2 text-xs"
//                 >
//                   <option value="">Signer role</option>
//                   {SIGNER_ROLES.map((r) => (
//                     <option key={r} value={r}>{r}</option>
//                   ))}
//                 </select>
//                 <Input
//                   value={signReg}
//                   onChange={(e) => setSignReg(e.target.value)}
//                   placeholder="Reg. number"
//                   className="h-8 min-w-[110px] flex-1 text-xs"
//                 />
//                 <Button
//                   type="button"
//                   size="sm"
//                   onClick={() => setShowSignConfirm(true)}
//                   disabled={!canSign || !signRole || !signReg.trim() || isSigning}
//                   className="h-8 px-2.5 text-xs"
//                 >
//                   {currentApplicability === 'NA' ? 'Approve N/A' : 'Sign'}
//                 </Button>
//                 {!canSign && currentApplicability !== 'NA' && (
//                   <p className="w-full text-[11px] text-muted">Attach at least one proof before signing.</p>
//                 )}
//               </div>
//             )}
//           </CardContent>
//         </Card>
//       </div>

//       {/* Evidence sections */}
//       <Card>
//         <CardContent className="flex flex-col gap-2 py-2.5">
//           <Label className="text-xs font-semibold text-heading">Image Proofs</Label>
//           <ImageGallery images={images} heightClass="h-20 sm:h-24" widthClass="w-20 sm:w-24" />
//         </CardContent>
//       </Card>

//       <Card>
//         <CardContent className="flex flex-col gap-2 py-2.5">
//           <Label className="text-xs font-semibold text-heading">Document Proofs (PDF)</Label>
//           {pdfs.length === 0 ? (
//             <p className="text-xs text-muted">No PDFs uploaded yet.</p>
//           ) : (
//             <div className="flex flex-col gap-1.5">
//               {pdfs.map((e) => (
//                 <div key={e._id} className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5">
//                   <div className="flex min-w-0 items-center gap-1.5">
//                     <FileText className="size-4 shrink-0 text-danger" />
//                     <p className="truncate text-xs font-medium text-heading">
//                       {e.proof?.originalName ?? 'PDF Document'}
//                     </p>
//                   </div>
//                   <a href={e.proof?.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
//                     <Button type="button" size="sm" variant="outline" leftIcon={<Download className="size-3.5" />} className="h-7 px-2 text-xs">
//                       Open
//                     </Button>
//                   </a>
//                 </div>
//               ))}
//             </div>
//           )}
//         </CardContent>
//       </Card>

//       {/* TODO: video proof viewer — component to be provided */}
//       <Card>
//         <CardContent className="flex items-center gap-2 py-2.5 text-xs text-muted">
//           <Video className="size-4 shrink-0" />
//           {videoCount > 0 ? `${videoCount} video(s) attached — viewer coming soon` : 'No videos uploaded yet.'}
//         </CardContent>
//       </Card>

//       <ConfirmDialog
//         open={showSignConfirm}
//         title="Sign this record?"
//         description="This cannot be edited once signed."
//         confirmText="Sign"
//         variant="primary"
//         loading={isSigning}
//         onConfirm={handleSign}
//         onCancel={() => setShowSignConfirm(false)}
//       />
//     </div>
//   );
// };

// export default StatutoryFormSingle;




import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle, ArrowLeft, ClipboardCheck, Download, FileCheck2, FileText,
  Loader2, UploadCloud, Video,
} from 'lucide-react';

import { Card, CardContent } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Label } from '../../components/ui/Label';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { toast } from '../../components/ui/toast/Toast';
import { cn } from '../../lib/cn';
import { PageHeader } from '../../components/ui/PageHeader';
import { ImageGallery, type IFileUpload } from '../../components/shared/ImageGallery';
import {
  useGetStatutoryFormByIdV2,
  useUpdateStatutoryFormDraft,
  useUploadStatutoryProofs,
  useSignStatutoryForm,
  type IStatutoryFormEvidence,
  type StatutoryFormApplicability,
} from '../../api_service/statutoryForm_api/statutoryFormApi';

const FORM_LABELS: Record<string, { title: string; role: string }> = {
  'FORM-01': { title: 'Structural Design Basis Report', role: 'Registered Structural Engineer' },
  'FORM-02': { title: 'Commencement Notice', role: 'Registered Architect / Engineer' },
  'FORM-03': { title: 'Progress Certificate — Plinth', role: 'Applicable registered professionals' },
  'FORM-04': { title: 'Progress Certificate — Last Storey', role: 'Applicable registered professionals' },
  'FORM-05': { title: 'Completion Report', role: 'Applicant / registered professionals' },
  'FORM-06': { title: 'Building Completion Certificate (RA/RE)', role: 'Registered Architect / Engineer' },
  'FORM-07': { title: 'Building Completion Certificate (Construction Engineer)', role: 'Registered Construction Engineer' },
  'FORM-08': { title: 'Building Completion Certificate (Structural Engineer)', role: 'Registered Structural Engineer' },
  'FORM-09-PLINTH': { title: 'Structural Inspection Report — Plinth', role: 'Registered Structural Engineer' },
  'FORM-09-LASTSTOREY': { title: 'Structural Inspection Report — Last Storey', role: 'Registered Structural Engineer' },
  'FORM-10': { title: 'Technical Audit Report', role: 'Quality Auditor' },
  'AUTH-COMP-OCC': { title: 'Completion / Occupancy Approval', role: 'Competent authority' },
};

const SIGNER_ROLES = [
  'Registered Architect / Engineer',
  'Registered Structural Engineer',
  'Registered Construction Engineer',
  'Quality Auditor',
  'Fire & Life Safety Consultant',
  'MEP Lead',
  'Compliance Manager',
];

const MAX_FILES = 20;

const StatutoryFormSingle = () => {
  const { projectId, formId: recordId } = useParams() as { projectId: string; formId: string };
  const navigate = useNavigate();

  const { data: form, isLoading, isError, error } = useGetStatutoryFormByIdV2(projectId, recordId);
  const draftMutation = useUpdateStatutoryFormDraft(projectId);
  const uploadMutation = useUploadStatutoryProofs(projectId);
  const signMutation = useSignStatutoryForm(projectId);

  const [applicability, setApplicability] = useState<StatutoryFormApplicability | null>(null);
  const [naReason, setNaReason] = useState('');
  const [isSavingDraft, setIsSavingDraft] = useState(false);

  const [isDragOver, setIsDragOver] = useState<boolean>(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [signRole, setSignRole] = useState('');
  const [signReg, setSignReg] = useState('');
  const [showSignConfirm, setShowSignConfirm] = useState(false);
  const [isSigning, setIsSigning] = useState(false);

  const label = form ? FORM_LABELS[form.formId] : undefined;
  const isLocked = form?.status === 'COMPLETE' || form?.status === 'NA';
  const currentApplicability = applicability ?? form?.applicability ?? 'REQUIRED';
  const applicabilityDirty =
    !!form &&
    (currentApplicability !== form.applicability ||
      (currentApplicability === 'NA' && naReason.trim() !== (form.naReason ?? '')));

  const { images, pdfs, videoCount } = useMemo(() => {
    const evidences = (form?.evidenceIds ?? []).filter(
      (e): e is IStatutoryFormEvidence => typeof e !== 'string' && !!e.proof
    );
    return {
      images: evidences
        .filter((e) => e.proof!.type === 'image')
        .map<IFileUpload>((e) => ({
          type: 'image',
          key: e.proof!.key,
          url: e.proof!.url,
          originalName: e.proof!.originalName,
          uploadedAt: e.proof!.uploadedAt ?? new Date().toISOString(),
        })),
      pdfs: evidences.filter((e) => e.proof!.type === 'pdf'),
      videoCount: evidences.filter((e) => e.proof!.type === 'video').length,
    };
  }, [form]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-lg" />
        <Skeleton className="h-24 w-full rounded-lg" />
      </div>
    );
  }

  if (isError || !form) {
    return (
      <div role="alert" className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
        <AlertCircle className="size-4 shrink-0" />
        <span>{error?.message ?? 'Statutory form not found'}</span>
      </div>
    );
  }

  const handleSaveDraft = async () => {
    setIsSavingDraft(true);
    try {
      await draftMutation.mutateAsync({
        formId: form.formId,
        payload: {
          applicability: currentApplicability,
          naReason: currentApplicability === 'NA' ? naReason.trim() : undefined,
        },
      });
      toast.success('Saved');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save');
    } finally {
      setIsSavingDraft(false);
    }
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    if (files.length > MAX_FILES) {
      toast.error(`Max ${MAX_FILES} files at a time`);
      return;
    }
    setPendingFiles(files);
  };

  const handleUpload = async () => {
    if (pendingFiles.length === 0) return;
    setIsUploading(true);
    try {
      await uploadMutation.mutateAsync({ formId: form.formId, files: pendingFiles });
      toast.success('Proofs uploaded');
      setPendingFiles([]);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err: any) {
      toast.error(err.message || 'Failed to upload');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSign = async () => {
    setIsSigning(true);
    try {
      await signMutation.mutateAsync({
        formId: form.formId,
        payload: { role: signRole, registrationNumber: signReg.trim() },
      });
      toast.success('Signed');
    } catch (err: any) {
      toast.error(err.message || 'Failed to sign');
    } finally {
      setIsSigning(false);
      setShowSignConfirm(false);
    }
  };

  const canSign = !isLocked && (currentApplicability === 'NA' || images.length + pdfs.length > 0);

  return (
    <div className="flex flex-col gap-2.5 text-sm">
      <PageHeader
        title={label?.title ?? form.formId}
        icon={ClipboardCheck}
        description={`${form.formId} · Gate ${form.gateId} · ${form.source}`}
        action={
          <Button
            type="button"
            variant="outline"
            leftIcon={<ArrowLeft className="size-4" />}
            onClick={() => navigate(`/project-layout/${projectId}/statutory-forms`)}
            className="w-full sm:w-auto"
          >
            Back to forms
          </Button>
        }
      />

      {/* Applicability + Attach Proofs + Approval — one row, 3 columns */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        {/* Applicability */}
        <Card>
          <CardContent className="flex flex-col gap-2 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Label className="text-xs font-semibold text-heading">Applicability</Label>
              <span
                className={cn(
                  'ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium',
                  form.status === 'COMPLETE' && 'bg-success/10 text-success',
                  form.status === 'NA' && 'bg-muted/20 text-muted',
                  form.status === 'DRAFT' && 'bg-warning/10 text-warning'
                )}
              >
                {form.status === 'DRAFT' ? 'PENDING' : form.status}
              </span>
            </div>
            <div className="flex gap-1.5">
              {(['REQUIRED', 'NA'] as StatutoryFormApplicability[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={isLocked}
                  onClick={() => setApplicability(opt)}
                  className={cn(
                    'rounded-md border px-2 py-1 text-xs font-medium transition-colors',
                    currentApplicability === opt
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-muted hover:bg-surface-hover',
                    isLocked && 'opacity-60'
                  )}
                >
                  {opt === 'NA' ? 'N/A' : 'Required'}
                </button>
              ))}
            </div>
            {currentApplicability === 'NA' && (
              <Input
                value={naReason || form.naReason || ''}
                onChange={(e) => setNaReason(e.target.value)}
                disabled={isLocked}
                placeholder="N/A reason"
                className="h-8 text-xs"
              />
            )}
            {!isLocked && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleSaveDraft}
                disabled={!applicabilityDirty || isSavingDraft}
                className="h-8 w-full text-xs"
                leftIcon={isSavingDraft ? <Loader2 className="size-3.5 animate-spin" /> : undefined}
              >
                Save changes
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Attach Proofs */}
        {/* {!isLocked ? (
          <Card>
            <CardContent className="flex flex-col gap-2 py-2.5">
              <Label className="text-xs font-semibold text-heading">Attach Proofs</Label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/*,application/pdf,video/*"
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="w-full text-xs"
              />
              <Button
                type="button"
                size="sm"
                onClick={handleUpload}
                disabled={pendingFiles.length === 0 || isUploading}
                leftIcon={isUploading ? <Loader2 className="size-3.5 animate-spin" /> : <UploadCloud className="size-3.5" />}
                className="h-8 w-full text-xs"
              >
                {isUploading ? 'Uploading…' : `Upload${pendingFiles.length ? ` (${pendingFiles.length})` : ''}`}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center py-2.5 text-xs text-muted">
              Record locked — no further uploads
            </CardContent>
          </Card>
        )} */}


                      {!isLocked ? (
          <Card>
            <CardContent className="flex flex-col gap-2 py-2.5">
              <Label className="text-xs font-semibold text-heading">Attach Proofs</Label>
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragOver(true);
                }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragOver(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border border-dashed px-3 py-4 text-center transition-colors',
                  isDragOver ? 'border-primary bg-primary/5' : 'border-border hover:bg-surface-hover'
                )}
              >
                <UploadCloud className={cn('size-5', isDragOver ? 'text-primary' : 'text-muted')} />
                <p className="text-xs text-muted">
                  {pendingFiles.length > 0
                    ? `${pendingFiles.length} file(s) selected`
                    : 'Drag & drop files, or click to browse'}
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/*,application/pdf,video/*"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                  className="hidden"
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleUpload}
                disabled={pendingFiles.length === 0 || isUploading}
                title={pendingFiles.length === 0 ? 'Select at least one file first' : undefined}
                leftIcon={isUploading ? <Loader2 className="size-3.5 animate-spin" /> : <UploadCloud className="size-3.5" />}
                className="h-8 w-full text-xs"
              >
                {isUploading ? 'Uploading…' : `Upload${pendingFiles.length ? ` (${pendingFiles.length})` : ''}`}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardContent className="flex items-center justify-center py-2.5 text-xs text-muted">
              Record locked — no further uploads
            </CardContent>
          </Card>
        )}



        {/* Approval */}
        <Card>
          <CardContent className="flex flex-col gap-2 py-2.5">
            <Label className="text-xs font-semibold text-heading">Approval</Label>
            {form.signOff ? (
              <div className="flex items-start gap-1.5 text-xs text-success">
                <FileCheck2 className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  {form.signOff.actorName} · {form.signOff.actorRole} · Reg {form.signOff.actorReg} ·{' '}
                  {new Date(form.signOff.signedAt).toLocaleDateString()}
                </span>
              </div>
            ) : (
              <>
                <select
                  value={signRole}
                  onChange={(e) => setSignRole(e.target.value)}
                  className="h-8 w-full rounded-md border border-border bg-surface px-2 text-xs"
                >
                  <option value="">Signer role</option>
                  {SIGNER_ROLES.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <Input
                  value={signReg}
                  onChange={(e) => setSignReg(e.target.value)}
                  placeholder="Reg. number"
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShowSignConfirm(true)}
                  disabled={!canSign || !signRole || !signReg.trim() || isSigning}
                  className="h-8 w-full text-xs"
                >
                  {currentApplicability === 'NA' ? 'Approve N/A' : 'Sign'}
                </Button>
                {!canSign && currentApplicability !== 'NA' && (
                  <p className="text-[11px] text-muted">Attach a proof before signing.</p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Evidence sections */}
      <Card>
        <CardContent className="flex flex-col gap-2 py-2.5">
          <Label className="text-xs font-semibold text-heading">Image Proofs</Label>
          <ImageGallery images={images} heightClass="h-20 sm:h-24" widthClass="w-20 sm:w-24" />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-2 py-2.5">
          <Label className="text-xs font-semibold text-heading">Document Proofs (PDF)</Label>
          {pdfs.length === 0 ? (
            <p className="text-xs text-muted">No PDFs uploaded yet.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {pdfs.map((e) => (
                <div key={e._id} className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5">
                  <div className="flex min-w-0 items-center gap-1.5">
                    <FileText className="size-4 shrink-0 text-danger" />
                    <p className="truncate text-xs font-medium text-heading">
                      {e.proof?.originalName ?? 'PDF Document'}
                    </p>
                  </div>
                  <a href={e.proof?.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                    <Button type="button" size="sm" variant="outline" leftIcon={<Download className="size-3.5" />} className="h-7 px-2 text-xs">
                      Open
                    </Button>
                  </a>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* TODO: video proof viewer — component to be provided */}
      <Card>
        <CardContent className="flex items-center gap-2 py-2.5 text-xs text-muted">
          <Video className="size-4 shrink-0" />
          {videoCount > 0 ? `${videoCount} video(s) attached — viewer coming soon` : 'No videos uploaded yet.'}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={showSignConfirm}
        title="Sign this record?"
        description="This cannot be edited once signed."
        confirmText="Sign"
        variant="primary"
        loading={isSigning}
        onConfirm={handleSign}
        onCancel={() => setShowSignConfirm(false)}
      />
    </div>
  );
};

export default StatutoryFormSingle;  