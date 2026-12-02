import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthData } from '../../hooks/useAuthData';
import type { BaseApiResponse } from '../material_api/materialCategoryApi';
import { checkPermission } from '../../utils/utils';
import { Api } from '../../lib/api';
import type { UserRole } from '../../features/slices/authSlice';

// --- Roles defined by Express router ---
const READ_ROLES: UserRole[] = ['owner', 'admin', 'cto', 'staff'];
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

// --- Types & Interfaces ---
export type EvidenceFileType = 'image' | 'pdf' | 'video' | 'other';
export type EvidenceContextKind = 'gate' | 'lot' | 'control' | 'form' | 'general';

export interface IUpload {
  type?: EvidenceFileType;
  key?: string;
  url?: string;
  originalName?: string;
  uploadedAt?: string | Date;
}

export interface IEvidenceContext {
  kind: EvidenceContextKind;
  refId: string | number | null;
}

export interface IEvidence {
  _id: string;
  organizationId: string;
  projectId: string;
  proof: IUpload | null;
  sha256: string;
  uploadedBy: string | { _id: string; userName: string };
  uploadedByRole: string;
  context: IEvidenceContext;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}


export interface ICreateEvidenceInput {
  file: File;
  contextKind: EvidenceContextKind;
  contextRefId?: string | number | null;
}

export interface IGetEvidenceListParams {
  contextKind?: EvidenceContextKind;
  contextRefId?: string;
}

// --- Query Key Factory ---
export const evidenceKeys = {
  all: ['evidence'] as const,
  lists: () => [...evidenceKeys.all, 'list'] as const,
  list: (organizationId?: string, projectId?: string, params?: IGetEvidenceListParams) =>
    [...evidenceKeys.lists(), organizationId, projectId, params] as const,
  details: () => [...evidenceKeys.all, 'detail'] as const,
  detail: (organizationId?: string, projectId?: string, evidenceId?: string) =>
    [...evidenceKeys.details(), organizationId, projectId, evidenceId] as const,
};

// ============================================================================
// 1. Get Evidence List
// Route: GET /api/evidence/v1/:organizationId/:projectId
// ============================================================================
export const useGetEvidenceList = (
  projectId?: string,
  params?: IGetEvidenceListParams
) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: evidenceKeys.list(organizationId!, projectId, params),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const queryArgs: Record<string, string> = {};
        if (params?.contextKind) queryArgs.contextKind = params.contextKind;
        if (params?.contextRefId !== undefined && params?.contextRefId !== null) {
          queryArgs.contextRefId = String(params.contextRefId);
        }

        const queryString = new URLSearchParams(queryArgs).toString();
        const url = `/api/evidence/v1/${organizationId!}/${projectId}${queryString ? `?${queryString}` : ''}`;

        const { data } = await Api.get<BaseApiResponse<IEvidence[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || 'Failed to fetch evidence list');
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
// 2. Get Evidence By ID
// Route: GET /api/evidence/v1/:organizationId/:projectId/:evidenceId
// ============================================================================
export const useGetEvidenceById = (
  projectId?: string,
  evidenceId?: string
) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: evidenceKeys.detail(organizationId!, projectId, evidenceId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!evidenceId) throw new Error('Evidence ID is missing');

        const url = `/api/evidence/v1/${organizationId!}/${projectId}/${evidenceId}`;
        const { data } = await Api.get<BaseApiResponse<IEvidence>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || 'Failed to fetch evidence details');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!evidenceId,
  });
};

// ============================================================================
// 3. Create / Upload Evidence (Multipart Form Data)
// Route: POST /api/evidence/v1/:organizationId/:projectId
// ============================================================================
export const useCreateEvidence = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateEvidenceInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!payload.file) throw new Error('File is required');
        if (!payload.contextKind) throw new Error('Context kind is required');

        const formData = new FormData();
        formData.append('file', payload.file);
        formData.append('contextKind', payload.contextKind);

        if (payload.contextRefId !== undefined && payload.contextRefId !== null) {
          formData.append('contextRefId', String(payload.contextRefId));
        }

        const url = `/api/evidence/v1/${organizationId!}/${projectId}`;
        const { data } = await Api.post<BaseApiResponse<IEvidence>>(url, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        if (data.ok) return data;
        throw new Error(data.message || 'Evidence upload failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...evidenceKeys.lists(), organizationId!, projectId],
      });
    },
  });
};



// ============================================================================
// 3b. Create / Upload Multiple Evidence (Multipart Form Data, max 20 files)
// Route: POST /api/evidence/v1/:organizationId/:projectId/bulk
// ============================================================================
export interface ICreateMultipleEvidenceInput {
  files: File[];
  contextKind: ICreateEvidenceInput['contextKind'];
  contextRefId?: ICreateEvidenceInput['contextRefId'];
}

export const useCreateMultipleEvidence = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateMultipleEvidenceInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!payload.files || payload.files.length === 0) throw new Error('At least one file is required');
        if (payload.files.length > 20) throw new Error('Maximum 20 files allowed per upload');
        if (!payload.contextKind) throw new Error('Context kind is required');

        const formData = new FormData();
        payload.files.forEach((file) => {
          formData.append('files', file);
        });
        formData.append('contextKind', payload.contextKind);

        if (payload.contextRefId !== undefined && payload.contextRefId !== null) {
          formData.append('contextRefId', String(payload.contextRefId));
        }

        const url = `/api/evidence/v1/${organizationId!}/${projectId}/bulk`;
        const { data } = await Api.post<BaseApiResponse<{ evidences: IEvidence[] }>>(url, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        });

        if (data.ok) return data;
        throw new Error(data.message || 'Evidence upload failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...evidenceKeys.lists(), organizationId!, projectId],
      });
    },
  });
};


// ============================================================================
// 4. Delete Evidence
// Route: DELETE /api/evidence/v1/:organizationId/:projectId/:evidenceId
// ============================================================================
export interface IDeleteEvidenceInput {
  evidenceId: string;
}

export const useDeleteEvidence = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IDeleteEvidenceInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!payload.evidenceId) throw new Error('Evidence ID is required');

        const url = `/api/evidence/v1/${organizationId!}/${projectId}/${payload.evidenceId}`;
        const { data } = await Api.delete<BaseApiResponse<IEvidence>>(url);

        if (data.ok) return data;
        throw new Error(data.message || 'Evidence deletion failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...evidenceKeys.lists(), organizationId!, projectId],
      });
    },
  });
};


