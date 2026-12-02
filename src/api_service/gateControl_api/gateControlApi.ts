import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust to your auth hook path
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import type { UserRole } from "../../features/slices/authSlice";


// ============================================================================
// Core Enums & Literals
// ============================================================================

export type GateControlType = "STOP" | "CHANGE" | "NCR" | "RFI";
export type GateControlSeverity = "Critical" | "Major" | "Minor";
export type GateControlStatus = "OPEN" | "CLOSED";

// ============================================================================
// Nested Models
// ============================================================================

export interface IGateControlUserRef {
  _id: string;
  userName: string;
}

export interface IGateControlActor {
  actorId:
    | {
        _id: string;
        userName: string;
      }
    | string;
  actorName: string;
  actorRole: string;
  actorReg?: string;
}

export interface IGateControlEvidence {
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

export interface IGateControl {
  _id: string;
  organizationId: string;
  projectId: string;
  controlId: string;
  type: GateControlType;
  gateId: string;
  affectedFromGateId: string;
  scopeId?: string | null;

  description: string;
  severity?: GateControlSeverity;
  rfiBlocking?: boolean;
  blocksWork: boolean;
  status: GateControlStatus;

  raisedBy: IGateControlActor;
  raisedAt: string | Date;

  evidenceIds: (IGateControlEvidence | string)[];

  resolution?: string | null;
  closedBy?: IGateControlActor | null;
  closedAt?: string | Date | null;

  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Request Payloads
// ============================================================================

export interface IRaiseControlInput {
  type: GateControlType;
  description: string;
  severity?: GateControlSeverity;       // required for STOP / CHANGE / NCR
  rfiBlocking?: boolean;                // required for RFI
  affectedFromGateId?: string;          // CHANGE only
  scopeId?: string;
  role: string;
  registrationNumber: string;
}

export interface ICloseControlInput {
  resolution: string;
  role: string;
  registrationNumber: string;
}

export interface IGateControlListQuery {
  page?: number;
  limit?: number;
  status?: GateControlStatus;
  type?: GateControlType;
  gateId?: string;
  search?: string;
}

// ============================================================================
// API Response Shapes
// ============================================================================

export interface IGateControlDetailResponse {
  control: IGateControl;
}

export interface IGateControlListResponse {
  controls: IGateControl[];
  total: number;
  page: number;
  limit: number;
}


export interface BaseApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}


const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];
const WRITE_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];


// ============================================================================
// Query keys
// ============================================================================
export const gateControlKeys = {
  all: ["gateControls"] as const,
  lists: () => [...gateControlKeys.all, "list"] as const,
  list: (organizationId?: string, projectId?: string, filters?: Record<string, any>) =>
    [...gateControlKeys.lists(), organizationId, projectId, filters] as const,
  details: () => [...gateControlKeys.all, "detail"] as const,
  detail: (organizationId?: string, projectId?: string, controlId?: string) =>
    [...gateControlKeys.details(), organizationId, projectId, controlId] as const,
};

// ============================================================================
// 1. Raise a control (STOP / CHANGE / NCR / RFI)
// Route: POST /api/gatecontrol/v1/:organizationId/:projectId/:gateId/controls
// ============================================================================
export const useRaiseGateControl = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ gateId, payload }: { gateId: string; payload: IRaiseControlInput }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!gateId) throw new Error("Gate ID is missing");
        if (!payload.type) throw new Error("Control type is required");
        if (!payload.description?.trim()) throw new Error("Description is required");

        const url = `/api/gatecontrol/v1/${organizationId}/${projectId}/${gateId}/controls`;
        const { data } = await Api.post<BaseApiResponse<IGateControlDetailResponse>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to raise control");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [...gateControlKeys.lists(), organizationId, projectId] });
      // Raising a CHANGE can invalidate already-locked gates — refresh the lifecycle view too.
    //   queryClient.invalidateQueries({ queryKey: [...lifeCycleKeys.lists(), organizationId, projectId] });
    },
  });
};

// ============================================================================
// 2. Upload closure evidence (multipart, up to 20 files — image/pdf/video)
// Route: PUT /api/gatecontrol/v1/:organizationId/:projectId/:controlId/evidence
// ============================================================================
export const useUploadGateControlEvidence = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ controlId, files }: { controlId: string; files: File[] }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!controlId) throw new Error("Control ID is missing");
        if (!files.length) throw new Error("At least one file is required");

        const formData = new FormData();
        files.forEach((f) => formData.append("files", f));

        const url = `/api/gatecontrol/v1/${organizationId}/${projectId}/${controlId}/evidence`;
        const { data } = await Api.put<BaseApiResponse<IGateControlDetailResponse>>(
          url,
          formData,
          { headers: { "Content-Type": "multipart/form-data" } }
        );

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to upload evidence");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },

    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [...gateControlKeys.lists(), organizationId, projectId] });
      queryClient.invalidateQueries({
        queryKey: gateControlKeys.detail(organizationId, projectId, data.control.controlId),
      });
    },
  });
};

// ============================================================================
// 3. Close a control (resolution text + role/registration)
// Route: PUT /api/gatecontrol/v1/:organizationId/:projectId/:controlId/close
// ============================================================================
export const useCloseGateControl = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ controlId, payload }: { controlId: string; payload: ICloseControlInput }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!controlId) throw new Error("Control ID is missing");
        if (!payload.resolution || payload.resolution.trim().length < 15)
          throw new Error("Resolution must be at least 15 characters");

        const url = `/api/gatecontrol/v1/${organizationId}/${projectId}/${controlId}/close`;
        const { data } = await Api.put<BaseApiResponse<IGateControlDetailResponse>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to close control");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },

    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [...gateControlKeys.lists(), organizationId, projectId] });
      queryClient.invalidateQueries({
        queryKey: gateControlKeys.detail(organizationId, projectId, data.control.controlId),
      });
      // Closing a STOP may unblock a lot, and closing anything may unblock a gate's lock-readiness.
    //   queryClient.invalidateQueries({ queryKey: [...lifeCycleKeys.lists(), organizationId, projectId] });
    //   queryClient.invalidateQueries({ queryKey: [...inspectionLotKeys.lists(), organizationId, projectId] });
    },
  });
};

// ============================================================================
// 4. List controls (paginated + filtered)
// Route: GET /api/gatecontrol/v1/:organizationId/:projectId/controls
// ============================================================================
export const useGateControls = (
  projectId?: string,
  filters?: { page?: number; limit?: number; status?: "OPEN" | "CLOSED"; type?: string; gateId?: string; search?: string }
) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
      
      queryKey: gateControlKeys.list(organizationId, projectId, filters),
      enabled: !!organizationId && !!projectId,
      queryFn: async () => {
          try {
          checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const url = `/api/gatecontrol/v1/${organizationId}/${projectId}/controls`;
        const { data } = await Api.get<BaseApiResponse<IGateControlListResponse>>(url, { params: filters });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch controls");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
  });
};

// ============================================================================
// 5. Get a single control
// Route: GET /api/gatecontrol/v1/:organizationId/:projectId/controls/:controlId
// ============================================================================
export const useGateControlById = (projectId?: string, controlId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: gateControlKeys.detail(organizationId, projectId, controlId),
    enabled: !!organizationId && !!projectId && !!controlId,
    queryFn: async () => {
      try {
          checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!controlId) throw new Error("Control ID is missing");

        const url = `/api/gatecontrol/v1/${organizationId}/${projectId}/controls/${controlId}`;
        const { data } = await Api.get<BaseApiResponse<IGateControlDetailResponse>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch control");
      } catch (error: any) {
        const errorMessage = error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
  });
};