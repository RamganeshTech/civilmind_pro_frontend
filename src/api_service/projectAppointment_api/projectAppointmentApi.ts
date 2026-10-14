import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthData } from '../../hooks/useAuthData';
import type { BaseApiResponse } from '../material_api/materialCategoryApi';
import { checkPermission } from '../../utils/utils';
import { Api } from '../../lib/api';
import type { UserRole } from '../../features/slices/authSlice';

// --- Roles defined by Express router ---
const READ_ROLES: UserRole[] = ['owner', 'admin', 'cto', 'staff'];
const WRITE_ROLES: UserRole[] = ['owner', 'admin', 'cto'];
// 1. Runtime object with `as const` (legal under erasableSyntaxOnly)
export const ProfessionalRole = {
  RA_RE: 'Registered Architect / Engineer',
  RSE: 'Registered Structural Engineer',
  RCE: 'Registered Construction Engineer',
  QUALITY_AUDITOR: 'Quality Auditor',
  FIRE_LIFE_SAFETY_CONSULTANT: 'Fire & Life Safety Consultant',
  MEP_LEAD: 'MEP Lead',
} as const;

// 2. TypeScript type derived from the values
export type IProfessionalRole =
  (typeof ProfessionalRole)[keyof typeof ProfessionalRole];
  

export interface IAppointment {
  _id: string;
  organizationId: string;
  projectId: string;
  role: IProfessionalRole;
  userId: string | { _id: string; userName: string } | null;
  name: string;
  registrationNumber: string | null;
  isValid: boolean;
  validFrom: string | Date | null;
  validTo: string | Date | null;
  scopeNotes: string | null;
  verifiedBy: string | { _id: string; userName: string } | null;
  verifiedAt: string | Date | null;
  createdBy: string | { _id: string; userName: string };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateAppointmentInput {
  role: IProfessionalRole;
  name: string;
  registrationNumber: string;
  userId?: string;
  validFrom?: Date | string;
  validTo?: Date | string;
  scopeNotes?: string;
}

// --- Query Key Factory ---
export const appointmentKeys = {
  all: ['appointments'] as const,
  lists: () => [...appointmentKeys.all, 'list'] as const,
  list: (organizationId?: string, projectId?: string) =>
    [...appointmentKeys.lists(), organizationId!, projectId] as const,
  details: () => [...appointmentKeys.all, 'detail'] as const,
  detail: (organizationId?: string, projectId?: string, appointmentId?: string) =>
    [...appointmentKeys.details(), organizationId!, projectId, appointmentId] as const,
};

// ============================================================================
// 1. Get All Appointments for a Project
// Route: GET /api/appointment/v1/:organizationId/:projectId
// ============================================================================
export const useGetAppointments = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: appointmentKeys.list(organizationId!, projectId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const url = `/api/appointment/v1/${organizationId!}/${projectId}`;
        const { data } = await Api.get<BaseApiResponse<{ appointments: IAppointment[] }>>(url);

        if (data.ok) return data.data?.appointments ?? [];
        throw new Error(data.message || 'Failed to fetch appointments');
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
// 2. Get Appointment By ID
// Route: GET /api/appointment/v1/:organizationId/:projectId/:appointmentId
// ============================================================================
export const useGetAppointmentById = (
  projectId?: string,
  appointmentId?: string
) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: appointmentKeys.detail(organizationId!, projectId, appointmentId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!appointmentId) throw new Error('Appointment ID is missing');

        const url = `/api/appointment/v1/${organizationId!}/${projectId}/${appointmentId}`;
        const { data } = await Api.get<BaseApiResponse<{ appointment: IAppointment }>>(url);

        if (data.ok) return data.data?.appointment;
        throw new Error(data.message || 'Failed to fetch appointment details');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!appointmentId,
  });
};

// ============================================================================
// 3. Create Appointment
// Route: POST /api/appointment/v1/:organizationId/:projectId
// ============================================================================
export const useCreateAppointment = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateAppointmentInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');

        const url = `/api/appointment/v1/${organizationId!}/${projectId}`;
        const { data } = await Api.post<BaseApiResponse<{ appointment: IAppointment }>>(
          url,
          payload
        );

        if (data.ok) return data.data;
        throw new Error(data.message || 'Appointment creation failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.list(organizationId!, projectId),
      });
    },
  });
};

// ============================================================================
// 4. Verify Appointment
// Route: PATCH /api/appointment/v1/:organizationId/:projectId/:appointmentId/verify
// ============================================================================
export const useVerifyAppointment = (
  projectId?: string,
  appointmentId?: string
) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!appointmentId) throw new Error('Appointment ID is missing');

        const url = `/api/appointment/v1/${organizationId!}/${projectId}/${appointmentId}/verify`;
        const { data } = await Api.patch<BaseApiResponse<{ appointment: IAppointment }>>(
          url,
          {}
        );

        if (data.ok) return data.data;
        throw new Error(data.message || 'Appointment verification failed');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.detail(organizationId!, projectId, appointmentId),
      });
      queryClient.invalidateQueries({
        queryKey: appointmentKeys.list(organizationId!, projectId),
      });
    },
  });
};