import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthData } from '../../hooks/useAuthData';
import type { BaseApiResponse } from '../material_api/materialCategoryApi';
import { checkPermission } from '../../utils/utils';
import { Api } from '../../lib/api';
import type { UserRole } from '../../features/slices/authSlice';
import type { IControl } from '../control_api/controlApi';

// --- Roles defined by Express router ---
const READ_ROLES: UserRole[] = ['owner', 'admin', 'cto', 'staff'];
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

// --- Types & Interfaces ---
export type GateApplicability = 'REQUIRED' | 'NA' | 'PENDING';
export type GateStatus = 'DRAFT' | 'LOCKED' | 'REVIEW_REQUIRED';

export interface IGateChecklistItem {
  _id?: string;
  label: string;
  checked: boolean;
}

export interface IGateSignOff {
  _id?: string;
  actorId: string | { _id: string; userName: string };
  actorName: string;
  actorRole: string;
  actorReg: string;
  signedAt: string | Date;
}


export interface IGateEvidenceProof {
  type: 'image' | 'pdf' | 'video' | string;
  key: string;
  url: string;
  originalName?: string;
  uploadedAt?: string;
}


export interface IGateEvidence {
  _id: string;
  proof: IGateEvidenceProof | null;
  context?: { kind: string; refId: unknown };
}

export type IControlIds = Pick<
  IControl,
  "_id" | "type" | "description" | "severity" | "controlNo" | "blocksWork" | "affectedFromGateId"
>;

export interface ILifeCycle {
  _id: string;
  organizationId: string;
  projectId: string | { _id: string; projectName?: string };
  gateId: string;
  phase: string;
  title: string;
  applicability: GateApplicability;
  naReason?: string | null;
  checklist: IGateChecklistItem[];
  // evidenceIds: string[] | Array<{ _id: string; url?: string; originalName?: string; type?: string }>;
    evidenceIds: string[] | IGateEvidence[];
    controlIds: string[] | IControlIds[]
  notes?: string | null;
  status: GateStatus;
  signOff?: IGateSignOff | null;
  reviewReason?: string | null;
  createdBy: string | { _id: string; userName: string };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IUpdateDraftInput {
  checklist?: IGateChecklistItem[];
  notes?: string;
  applicability?: GateApplicability;
  naReason?: string;
  evidenceIds?: string[];
}

export interface ILockGateInput {
  role: string;
  registrationNumber: string;
}

// --- Query Key Factory ---
export const lifeCycleKeys = {
  all: ['life-cycle'] as const,
  lists: () => [...lifeCycleKeys.all, 'list'] as const,
  list: (organizationId?: string, projectId?: string) =>
    [...lifeCycleKeys.lists(), organizationId!, projectId] as const,
  details: () => [...lifeCycleKeys.all, 'detail'] as const,
  detail: (organizationId?: string, projectId?: string, gateId?: string) =>
    [...lifeCycleKeys.details(), organizationId!, projectId, gateId] as const,
};

// ============================================================================
// 1. Get All Lifecycle Gates for a Project
// Route: GET /api/life-cycle/v1/:organizationId/:projectId
// ============================================================================
export const useGetLifeCycleGates = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: lifeCycleKeys.list(organizationId!, projectId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const url = `/api/life-cycle/v1/${organizationId!}/${projectId}`;
        const { data } = await Api.get<BaseApiResponse<{ gates: ILifeCycle[] }>>(url);

        if (data.ok) return data.data?.gates ?? [];
        throw new Error(data.message || 'Failed to fetch lifecycle gates');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

// ============================================================================
// 2. Get Lifecycle Gate By ID
// Route: GET /api/life-cycle/v1/:organizationId/:projectId/:gateId
// ============================================================================
export const useGetLifeCycleGateById = (projectId?: string, gateId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: lifeCycleKeys.detail(organizationId!, projectId, gateId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!gateId) throw new Error('Gate ID is required');

        const url = `/api/life-cycle/v1/${organizationId!}/${projectId}/${gateId}`;
        const { data } = await Api.get<BaseApiResponse<{ gate: ILifeCycle }>>(url);

        // if (data.ok) return data.data?.gate;
                if (data.ok) return data.data?.gate ?? null;

        throw new Error(data.message || 'Failed to fetch lifecycle gate details');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!gateId,
  });
};

// ============================================================================
// 3. Initialize Lifecycle Gates
// Route: POST /api/life-cycle/v1/:organizationId/:projectId/init
// ============================================================================
export const useInitializeLifeCycleGates = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const url = `/api/life-cycle/v1/${organizationId!}/${projectId}/init`;
        const { data } = await Api.post<BaseApiResponse<{ gates: ILifeCycle[] }>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || 'Lifecycle gates initialization failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: lifeCycleKeys.list(organizationId!, projectId),
      });
    },
  });
};

// ============================================================================
// 4. Update Lifecycle Gate Draft
// Route: PATCH /api/life-cycle/v1/:organizationId/:projectId/:gateId
// ============================================================================
export const useUpdateLifeCycleGateDraft = (projectId?: string, gateId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IUpdateDraftInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!gateId) throw new Error('Gate ID is required');

        const url = `/api/life-cycle/v1/${organizationId!}/${projectId}/${gateId}`;
        const { data } = await Api.patch<BaseApiResponse<{ gate: ILifeCycle }>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || 'Lifecycle gate draft update failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: lifeCycleKeys.detail(organizationId!, projectId, gateId),
      });
      queryClient.invalidateQueries({
        queryKey: lifeCycleKeys.list(organizationId!, projectId),
      });
    },
  });
};

// ============================================================================
// 5. Lock Lifecycle Gate
// Route: PATCH /api/life-cycle/v1/:organizationId/:projectId/:gateId/lock
// ============================================================================
export const useLockLifeCycleGate = (projectId?: string, gateId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ILockGateInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!gateId) throw new Error('Gate ID is required');
        if (!payload.role) throw new Error('Role is required');
        if (!payload.registrationNumber) throw new Error('Registration number is required');

        const url = `/api/life-cycle/v1/${organizationId!}/${projectId}/${gateId}/lock`;
        const { data } = await Api.patch<BaseApiResponse<{ gate: ILifeCycle }>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || 'Locking lifecycle gate failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: lifeCycleKeys.detail(organizationId!, projectId, gateId),
      });
      queryClient.invalidateQueries({
        queryKey: lifeCycleKeys.list(organizationId!, projectId),
      });
    },
  });
};


// ============================================================================
// 6. Upload Gate Evidence
// Route: PUT /api/life-cycle/v1/:organizationId/:projectId/:gateId/evidence
// ============================================================================
export interface IUploadGateEvidenceInput {
  files: File[];
}

export const useUploadGateEvidence = (projectId?: string, gateId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ files }: IUploadGateEvidenceInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!gateId) throw new Error('Gate ID is required');
        if (!files || files.length === 0) throw new Error('At least one file is required');

        const formData = new FormData();
        files.forEach((file) => formData.append('files', file));

        const url = `/api/life-cycle/v1/${organizationId!}/${projectId}/${gateId}/evidence`;
        const { data } = await Api.put<BaseApiResponse<{ gate: ILifeCycle }>>(url, formData, 

          { headers: { "Content-Type": "multipart/form-data" } }

        );

        if (data.ok) return data.data;
        throw new Error(data.message || 'Evidence upload failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: lifeCycleKeys.detail(organizationId!, projectId, gateId),
      });
      queryClient.invalidateQueries({
        queryKey: lifeCycleKeys.list(organizationId!, projectId),
      });
    },
  });
};