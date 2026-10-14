import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthData } from '../../hooks/useAuthData';
import type { BaseApiResponse } from '../material_api/materialCategoryApi';
import { checkPermission } from '../../utils/utils';
import { Api } from '../../lib/api';
import type { UserRole } from '../../features/slices/authSlice';

// --- Roles defined by Express router ---
const READ_ROLES: UserRole[] = ['owner', 'admin', 'cto', 'staff'];
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];

// --- Types & Interfaces (erasableSyntaxOnly compliant) ---
export const LotStatus = {
  DRAFT: 'DRAFT',
  RELEASED: 'RELEASED',
  BLOCKED: 'BLOCKED',
} as const;

export type ILotStatus = (typeof LotStatus)[keyof typeof LotStatus];

export interface ILotSignOff {
  _id?: string;
  actorId: string | { _id: string; userName: string };
  actorName: string;
  actorRole: string;
  actorReg: string;
  signedAt: string | Date;
}

export interface IInspectionLot {
  _id: string;
  organizationId: string;
  projectId: string;
  gateId: string;
  lotType: string;
  location: string;
  drawingRev?: string | null;
  itpRef?: string | null;
  criteriaRef?: string | null;
  status: ILotStatus;
  notes?: string | null;
  evidenceIds: string[] | Array<{ _id: string; proof?: any }>;
  signOff?: ILotSignOff | null;
  createdBy: string | { _id: string; userName: string };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateLotInput {
  gateId: string;
  lotType: string;
  location: string;
  drawingRev?: string;
  itpRef?: string;
  criteriaRef?: string;
}

export interface IUpdateLotDraftInput {
  location?: string;
  drawingRev?: string;
  itpRef?: string;
  criteriaRef?: string;
  notes?: string;
}

export interface IReleaseLotInput {
  role: string;
  registrationNumber: string;
}

// --- Query Key Factory ---
export const inspectionLotKeys = {
  all: ['inspection-lots'] as const,
  lists: () => [...inspectionLotKeys.all, 'list'] as const,
  list: (organizationId?: string, projectId?: string, gateId?: string) =>
    [...inspectionLotKeys.lists(), organizationId!, projectId, gateId] as const,
  details: () => [...inspectionLotKeys.all, 'detail'] as const,
  detail: (organizationId?: string, projectId?: string, lotId?: string) =>
    [...inspectionLotKeys.details(), organizationId!, projectId, lotId] as const,
};

// ============================================================================
// 1. Get Inspection Lots List
// Route: GET /api/inspection/v1/:organizationId/:projectId
// ============================================================================
export const useGetInspectionLots = (projectId?: string, gateId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: inspectionLotKeys.list(organizationId!, projectId, gateId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const queryParams = new URLSearchParams();
        if (gateId) queryParams.append('gateId', gateId);

        const queryString = queryParams.toString();
        const url = `/api/inspection/v1/${organizationId!}/${projectId}${queryString ? `?${queryString}` : ''}`;

        const { data } = await Api.get<BaseApiResponse<{ lots: IInspectionLot[] }>>(url);

        if (data.ok) return data.data?.lots ?? [];
        throw new Error(data.message || 'Failed to fetch inspection lots');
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
// 2. Get Inspection Lot By ID
// Route: GET /api/inspection/v1/:organizationId/:projectId/:lotId
// ============================================================================
export const useGetInspectionLotById = (projectId?: string, lotId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: inspectionLotKeys.detail(organizationId!, projectId, lotId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!lotId) throw new Error('Lot ID is missing');

        const url = `/api/inspection/v1/${organizationId!}/${projectId}/${lotId}`;
        const { data } = await Api.get<BaseApiResponse<{ lot: IInspectionLot }>>(url);

        if (data.ok) return data.data?.lot;
        throw new Error(data.message || 'Failed to fetch inspection lot details');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!lotId,
  });
};

// ============================================================================
// 3. Create Inspection Lot
// Route: POST /api/inspection/v1/:organizationId/:projectId
// ============================================================================
export const useCreateInspectionLot = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateLotInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const url = `/api/inspection/v1/${organizationId!}/${projectId}`;
        const { data } = await Api.post<BaseApiResponse<{ lot: IInspectionLot }>>(
          url,
          payload
        );

        if (data.ok) return data.data;
        throw new Error(data.message || 'Inspection lot creation failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...inspectionLotKeys.lists(), organizationId!, projectId],
      });
    },
  });
};

// ============================================================================
// 4. Update Inspection Lot Draft
// Route: PATCH /api/inspection/v1/:organizationId/:projectId/:lotId
// ============================================================================
export const useUpdateInspectionLotDraft = (projectId?: string, lotId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IUpdateLotDraftInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!lotId) throw new Error('Lot ID is missing');

        const url = `/api/inspection/v1/${organizationId!}/${projectId}/${lotId}`;
        const { data } = await Api.patch<BaseApiResponse<{ lot: IInspectionLot }>>(
          url,
          payload
        );

        if (data.ok) return data.data;
        throw new Error(data.message || 'Inspection lot draft update failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: inspectionLotKeys.detail(organizationId!, projectId, lotId),
      });
      queryClient.invalidateQueries({
        queryKey: [...inspectionLotKeys.lists(), organizationId!, projectId],
      });
    },
  });
};

// ============================================================================
// 5. Release Inspection Lot
// Route: PATCH /api/inspection/v1/:organizationId/:projectId/:lotId/release
// ============================================================================
export const useReleaseInspectionLot = (projectId?: string, lotId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: IReleaseLotInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!lotId) throw new Error('Lot ID is missing');

        const url = `/api/inspection/v1/${organizationId!}/${projectId}/${lotId}/release`;
        const { data } = await Api.patch<BaseApiResponse<{ lot: IInspectionLot }>>(
          url,
          payload
        );

        if (data.ok) return data.data;
        throw new Error(data.message || 'Inspection lot release failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: inspectionLotKeys.detail(organizationId!, projectId, lotId),
      });
      queryClient.invalidateQueries({
        queryKey: [...inspectionLotKeys.lists(), organizationId!, projectId],
      });
    },
  });
};