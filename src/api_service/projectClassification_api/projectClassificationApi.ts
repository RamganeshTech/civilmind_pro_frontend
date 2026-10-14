import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthData } from '../../hooks/useAuthData';
import type { BaseApiResponse } from '../material_api/materialCategoryApi';
import { checkPermission } from '../../utils/utils';
import { Api } from '../../lib/api';
import type { UserRole } from '../../features/slices/authSlice';

// --- Roles defined by your Express router ---
const READ_ROLES: UserRole[] = ['owner', 'admin', 'cto', 'staff'];
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

// --- Types ---
export interface IProjectClassification {
  _id: string;
  organizationId: string;
  projectId: string | { _id: string; projectName: string };
  createdBy: string | { _id: string; userName: string };
  occupancyType?: string;
  buildingHeight?: number;
  numberOfStoreys?: number;
  dwellingUnits?: number;
  builtUpArea?: number;
  permitNumber?: string;
  permitValidTo?: string | Date;
  controlledDrawingRevision?: string;
  highRiseDetermination?: boolean | string;
  fireNocApplicability?: boolean | string;
  completionRoute?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ICreateClassificationInput = Partial<
  Pick<
    IProjectClassification,
    | 'occupancyType'
    | 'buildingHeight'
    | 'numberOfStoreys'
    | 'dwellingUnits'
    | 'builtUpArea'
    | 'permitNumber'
    | 'permitValidTo'
    | 'controlledDrawingRevision'
    | 'highRiseDetermination'
    | 'fireNocApplicability'
    | 'completionRoute'
  >
>;

export interface ClassificationResponseData {
  classification: IProjectClassification | null;
}

// --- Query Key Factory ---
export const projectClassificationKeys = {
  all: ['project-classification'] as const,
  detail: (organizationId?: string, projectId?: string) =>
    ['project-classification', organizationId, projectId] as const,
};

// ============================================================================
// 1. Get Project Classification
// Route: GET /api/project-classification/v1/:organizationId/:projectId
// ============================================================================
export const useGetProjectClassification = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: projectClassificationKeys.detail(organizationId!, projectId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const { data } = await Api.get<BaseApiResponse<ClassificationResponseData>>(
          `/api/project-classification/v1/${organizationId}/${projectId}`
        );

        if (data.ok) return data.data;
        throw new Error(data.message || 'Failed to fetch project classification');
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
// 2. Create Project Classification
// Route: POST /api/project-classification/v1/:organizationId/:projectId
// ============================================================================
export const useCreateProjectClassification = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateClassificationInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const { data } = await Api.post<BaseApiResponse<ClassificationResponseData>>(
          `/api/project-classification/v1/${organizationId}/${projectId}`,
          payload
        );

        if (data.ok) return data;
        throw new Error(data.message || 'Project classification creation failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: projectClassificationKeys.detail(organizationId!, projectId),
      });
    },
  });
};

// ============================================================================
// 3. Update Project Classification
// Route: PATCH /api/project-classification/v1/:organizationId/:projectId
// ============================================================================
export const useUpdateProjectClassification = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateClassificationInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const { data } = await Api.patch<BaseApiResponse<ClassificationResponseData>>(
          `/api/project-classification/v1/${organizationId}/${projectId}`,
          payload
        );

        if (data.ok) return data;
        throw new Error(data.message || 'Project classification update failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: projectClassificationKeys.detail(organizationId!, projectId),
      });
    },
  });
};