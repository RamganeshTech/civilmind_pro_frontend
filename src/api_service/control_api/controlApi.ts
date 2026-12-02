import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust to your auth hook path
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Core Enums & Literals
// ============================================================================

export type ControlType = "STOP" | "NCR" | "RFI" | "CHANGE";
export type ControlSeverity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type ControlStatus = "OPEN" | "CLOSED";

// ============================================================================
// Nested Models
// ============================================================================

export interface IControlUserRef {
  _id: string;
  userName: string;
}

export interface IControlClosure {
  actorId: IControlUserRef | string;
  actorName: string;
  actorRole: string;
  actorReg: string;
  closedAt: string | Date;
}

export interface IControlEvidence {
  _id: string;
  proof?: {
    type: "image" | "pdf" | "video" | "other" | string;
    key?: string;
    url?: string;
    originalName?: string;
    uploadedAt?: string;
  };
}

// ============================================================================
// Main Document
// ============================================================================

export interface IControl {
  _id: string;
  organizationId: string;
  projectId: string;
  controlNo:string
  type: ControlType;
  description: string;
  severity: ControlSeverity;
  blocksWork: boolean;
  affectedFromGateId: string;
  scopeId?: string | null;
  status: ControlStatus;
  resolution?: string | null;
  evidenceIds: (IControlEvidence | string)[];
  closure?: IControlClosure | null;
  createdBy: IControlUserRef | string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Request Payloads
// ============================================================================

export interface ICreateControlInput {
  type: ControlType;
  description: string;
  severity?: ControlSeverity;
  blocksWork?: boolean; // ignored for STOP/CHANGE — server always forces true
  affectedFromGateId: string;
  scopeId?: string;
}

export interface ICloseControlInput {
  role: string;
  registrationNumber: string;
  resolution: string;
}

export interface IControlListV2Query {
  page?: number;
  limit?: number;
  status?: ControlStatus;
  type?: ControlType;
  gateId?: string;
  search?: string;
}

// ============================================================================
// API Response Shapes
// ============================================================================

export interface BaseApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}

export interface IControlDetailResponse {
  control: IControl;
}

export interface IControlListV2Response {
  controls: IControl[];
  total: number;
  page: number;
  limit: number;
}

// ============================================================================
// Roles & Query keys
// ============================================================================

const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];
const WRITE_ROLES: UserRole[] = ["owner", "admin", "cto"];

export const controlKeys = {
  all: ["controls"] as const,
  lists: () => [...controlKeys.all, "list"] as const,
  list: (organizationId?: string, projectId?: string, filters?: Record<string, any>) =>
    [...controlKeys.lists(), organizationId, projectId, filters] as const,
  details: () => [...controlKeys.all, "detail"] as const,
  detail: (organizationId?: string, projectId?: string, controlId?: string) =>
    [...controlKeys.details(), organizationId, projectId, controlId] as const,
};

// ============================================================================
// 1. Create / Raise a control
// Route: POST /api/control/v1/:organizationId/:projectId
// ============================================================================
export const useCreateControl = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateControlInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!payload.type) throw new Error("Control type is required");
        if (!payload.description?.trim()) throw new Error("Description is required");
        if (!payload.affectedFromGateId) throw new Error("affectedFromGateId is required");

        const url = `/api/control/v1/${organizationId}/${projectId}`;
        const { data } = await Api.post<BaseApiResponse<IControlDetailResponse>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to raise control");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...controlKeys.lists(), organizationId, projectId] });
    },
  });
};

// ============================================================================
// 2. Get a single control
// Route: GET /api/control/v1/:organizationId/:projectId/:controlId
// ============================================================================
export const useGetControlById = (projectId?: string, controlId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: controlKeys.detail(organizationId, projectId, controlId),
    enabled: !!organizationId && !!projectId && !!controlId,
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!controlId) throw new Error("Control ID is missing");

        const url = `/api/control/v1/${organizationId}/${projectId}/${controlId}`;
        const { data } = await Api.get<BaseApiResponse<IControlDetailResponse>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch control");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
  });
};

// ============================================================================
// 3. Close a control
// Route: PATCH /api/control/v1/:organizationId/:projectId/:controlId/close
// ============================================================================
export const useCloseControl = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ controlId, payload }: { controlId: string; payload: ICloseControlInput }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!controlId) throw new Error("Control ID is missing");
        if (!payload.role) throw new Error("Role is required");
        if (!payload.registrationNumber) throw new Error("Registration number is required");
        if (!payload.resolution?.trim()) throw new Error("Resolution is required");

        const url = `/api/control/v1/${organizationId}/${projectId}/${controlId}/close`;
        const { data } = await Api.patch<BaseApiResponse<IControlDetailResponse>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to close control");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [...controlKeys.lists(), organizationId, projectId] });
      queryClient.invalidateQueries({ queryKey: controlKeys.detail(organizationId, projectId, data.control._id) });
    },
  });
};

// ============================================================================
// 4. List controls — v2 (paginated + filtered)
// Route: GET /api/control/v2/:organizationId/:projectId
// ============================================================================
export const useGetControls = (projectId?: string, filters?: IControlListV2Query) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: controlKeys.list(organizationId, projectId, filters),
    enabled: !!organizationId && !!projectId,
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const url = `/api/control/v2/${organizationId}/${projectId}`;
        const { data } = await Api.get<BaseApiResponse<IControlListV2Response>>(url, { params: filters });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch controls");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
  });
};