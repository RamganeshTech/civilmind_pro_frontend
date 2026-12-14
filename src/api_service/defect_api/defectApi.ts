import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust path if necessary
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Types & Interfaces
// ============================================================================


export type DefectSeverity = "Critical" | "Major" | "Minor";
export type DefectStatus = "open" | "inprogress" | "rectified" | "closed";
export type DefectPhotoStage = "before" | "after";
export type DefectHistoryColor = "red" | "amber" | "purple" | "green";

export interface IDefectActor {
  actorId: string | { _id: string; userName: string } | null;
  actorName: string;
}

export interface IDefectProof {
  _id?: string;
  type: "image" | "video" | "pdf" | "other" | string;
  key?: string;
  url?: string;
  originalName?: string;
  uploadedAt: string | Date;
  uploadedBy?: string | { _id: string; userName: string };
}




export interface IDefectMedia {
  before: IDefectProof[];
  after: IDefectProof[];
}

export interface IDefectHistoryEntry {
  _id?: string;
  date: string | Date;
  action: string;
  by: IDefectActor;
  color: DefectHistoryColor;
}

export interface IDefectAssignedTo {
  userId: string | { _id: string; userName: string } | null;
  name: string;
}

export interface IDefect {
  _id: string;
  organizationId: string;
  projectId: string;
  defectNo: string;
  stage: string | null;
  location: string | null;
  description: string | null;
  govtCode: string | null;
  severity: DefectSeverity;
  status: DefectStatus;
  assignedTo: IDefectAssignedTo;
  dueDate: string | Date;
  raisedBy: string | { _id: string; userName: string };
  raisedOn: string | Date;
  closedOn: string | Date | null;
  media: IDefectMedia;
  history: IDefectHistoryEntry[];
  createdBy: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// Request & Payload Types
// ----------------------------------------------------------------------------

export interface IGetDefectsParams {
  status?: DefectStatus | string;
  severity?: DefectSeverity | string;
}

export interface ICreateDefectInput {
  stage?: string;
  location?: string;
  description?: string;
  govtCode?: string;
  severity: DefectSeverity;
  assignedToUserId?: string;
  assignedToName: string;
  dueDate?: Date | string;
  files?: File[];
}

export interface IUpdateDefectDetailsInput {
  stage?: string;
  location?: string;
  description?: string;
  govtCode?: string;
  severity?: DefectSeverity;
  assignedToUserId?: string;
  assignedToName?: string;
  dueDate?: Date | string;
}

export interface IUpdateDefectStatusInput {
  status: DefectStatus;
}

export interface IUpdateDefectMediaInput {
  mediaStage: DefectPhotoStage;
  files: File[];
}

export interface IDeleteDefectMediaInput {
  mediaStage: DefectPhotoStage;
  key: string;
}

// ----------------------------------------------------------------------------
// Response Wrappers
// ----------------------------------------------------------------------------

export interface BaseApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}

export interface IDefectMutationResult {
  defect: IDefect;
}

export interface IDefectsListResult {
  defects: IDefect[];
}

// ============================================================================
// Roles Configuration
// ============================================================================

const READ_ROLES:UserRole[] = ["owner", "admin", "cto", "staff"];
const WRITE_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];
const DELETE_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];

// ============================================================================
// Query Keys Factory
// ============================================================================

export const defectKeys = {
  all: ["defects"] as const,
  lists: () => [...defectKeys.all, "list"] as const,
  list: (organizationId?: string, projectId?: string, params?: IGetDefectsParams) =>
    [...defectKeys.lists(), organizationId, projectId, params] as const,
  inactiveLists: () => [...defectKeys.all, "inactiveList"] as const,
  inactiveList: (organizationId?: string, projectId?: string) =>
    [...defectKeys.inactiveLists(), organizationId, projectId] as const,
  details: () => [...defectKeys.all, "detail"] as const,
  detail: (organizationId?: string, projectId?: string, defectId?: string) =>
    [...defectKeys.details(), organizationId, projectId, defectId] as const,
};

// ============================================================================
// 1. Get Active Defects
// Route: GET /api/defectRoutes/v1/:organizationId/:projectId
// ============================================================================
export const useGetDefects = (
  projectId?: string,
  params?: IGetDefectsParams
) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: defectKeys.list(organizationId, projectId, params),
    queryFn: async (): Promise<IDefectsListResult | IDefect[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const queryArgs: Record<string, string> = {};
        if (params?.status) queryArgs.status = params.status;
        if (params?.severity) queryArgs.severity = params.severity;

        const queryString = new URLSearchParams(queryArgs).toString();
        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}${queryString ? `?${queryString}` : ""}`;

        const { data } = await Api.get<BaseApiResponse<IDefectsListResult | IDefect[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch defects");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

// ============================================================================
// 2. Get Inactive / Deleted Defects
// Route: GET /api/defectRoutes/v1/:organizationId/:projectId/deleted
// ============================================================================
export const useGetInactiveDefects = (projectId?: string, enabled = true) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: defectKeys.inactiveList(organizationId, projectId),
    queryFn: async (): Promise<IDefectsListResult | IDefect[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/deleted`;
        const { data } = await Api.get<BaseApiResponse<IDefectsListResult | IDefect[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch deleted defects");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && enabled,
  });
};

// ============================================================================
// 3. Get Defect By ID
// Route: GET /api/defectRoutes/v1/:organizationId/:projectId/:defectId
// ============================================================================
export const useGetDefectById = (projectId?: string, defectId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: defectKeys.detail(organizationId, projectId, defectId),
    queryFn: async (): Promise<IDefectMutationResult | IDefect> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!defectId) throw new Error("Defect ID is missing");

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/${defectId}`;
        const { data } = await Api.get<BaseApiResponse<IDefectMutationResult | IDefect>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch defect details");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!defectId,
  });
};

// ============================================================================
// 4. Create Defect (Multipart Form Data with files)
// Route: POST /api/defectRoutes/v1/:organizationId/:projectId
// ============================================================================
export const useCreateDefect = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateDefectInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const formData = new FormData();
        if (payload.stage) formData.append("stage", payload.stage);
        if (payload.location) formData.append("location", payload.location);
        if (payload.description) formData.append("description", payload.description);
        if (payload.govtCode) formData.append("govtCode", payload.govtCode);
        if (payload.severity) formData.append("severity", payload.severity);
        if (payload.assignedToUserId) formData.append("assignedToUserId", payload.assignedToUserId);
        if (payload.assignedToName) formData.append("assignedToName", payload.assignedToName);
        if (payload.dueDate) {
          formData.append(
            "dueDate",
            payload.dueDate instanceof Date ? payload.dueDate.toISOString() : payload.dueDate
          );
        }

        if (payload.files && payload.files.length > 0) {
          payload.files.forEach((file) => {
            formData.append("files", file);
          });
        }

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}`;
        const { data } = await Api.post<BaseApiResponse<IDefectMutationResult>>(url, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to create defect");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.lists(), organizationId, projectId],
      });
    },
  });
};

// ============================================================================
// 5. Update Defect Details
// Route: PATCH /api/defectRoutes/v1/:organizationId/:projectId/:defectId/details
// ============================================================================
export const useUpdateDefectDetails = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      defectId,
      payload,
    }: {
      defectId: string;
      payload: IUpdateDefectDetailsInput;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!defectId) throw new Error("Defect ID is missing");

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/${defectId}/details`;
        const { data } = await Api.patch<BaseApiResponse<IDefectMutationResult>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update defect details");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: defectKeys.detail(organizationId, projectId, variables.defectId),
      });
    },
  });
};

// ============================================================================
// 6. Update Defect Status
// Route: PATCH /api/defectRoutes/v1/:organizationId/:projectId/:defectId/status
// ============================================================================
export const useUpdateDefectStatus = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      defectId,
      status,
    }: {
      defectId: string;
      status: DefectStatus;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!defectId) throw new Error("Defect ID is missing");

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/${defectId}/status`;
        const { data } = await Api.patch<BaseApiResponse<IDefectMutationResult>>(url, { status });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update defect status");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: defectKeys.detail(organizationId, projectId, variables.defectId),
      });
    },
  });
};

// ============================================================================
// 7. Update Defect Media (Multipart Form Data with stage)
// Route: PATCH /api/defectRoutes/v1/:organizationId/:projectId/:defectId/media
// ============================================================================
export const useUpdateDefectMedia = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      defectId,
      payload,
    }: {
      defectId: string;
      payload: IUpdateDefectMediaInput;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!defectId) throw new Error("Defect ID is missing");
        if (!payload.mediaStage) throw new Error("Media stage is required");

        const formData = new FormData();
        formData.append("mediaStage", payload.mediaStage);

        if (payload.files && payload.files.length > 0) {
          payload.files.forEach((file) => {
            formData.append("files", file);
          });
        }

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/${defectId}/media`;
        const { data } = await Api.patch<BaseApiResponse<IDefectMutationResult>>(url, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to upload defect media");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: defectKeys.detail(organizationId, projectId, variables.defectId),
      });
    },
  });
};

// ============================================================================
// 8. Delete Defect Media
// Route: DELETE /api/defectRoutes/v1/:organizationId/:projectId/:defectId/media
// ============================================================================
export const useDeleteDefectMedia = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      defectId,
      payload,
    }: {
      defectId: string;
      payload: IDeleteDefectMediaInput;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!defectId) throw new Error("Defect ID is missing");
        if (!payload.mediaStage) throw new Error("Media stage is required");
        if (!payload.key) throw new Error("Media key is required");

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/${defectId}/media`;
        const { data } = await Api.delete<BaseApiResponse<IDefectMutationResult>>(url, {
          data: payload,
        });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to delete defect media");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: defectKeys.detail(organizationId, projectId, variables.defectId),
      });
    },
  });
};

// ============================================================================
// 9. Soft Delete Defect
// Route: DELETE /api/defectRoutes/v1/:organizationId/:projectId/:defectId
// ============================================================================
export const useSoftDeleteDefect = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (defectId: string) => {
      try {
        checkPermission(currentRole, DELETE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!defectId) throw new Error("Defect ID is missing");

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/${defectId}`;
        const { data } = await Api.delete<BaseApiResponse<IDefectMutationResult>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to soft delete defect");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, defectId) => {
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.inactiveLists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: defectKeys.detail(organizationId, projectId, defectId),
      });
    },
  });
};

// ============================================================================
// 9. Recover Soft Deleted Defect
// Route: PATCH /api/defectRoutes/v1/:organizationId/:projectId/:defectId/recover
// ============================================================================
export const useRecoverDefect = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (defectId: string) => {
      try {
        checkPermission(currentRole, DELETE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!defectId) throw new Error("Defect ID is missing");

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/${defectId}/recover`;
        const { data } = await Api.patch<BaseApiResponse<IDefectMutationResult>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to recover defect");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, defectId) => {
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.inactiveLists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: defectKeys.detail(organizationId, projectId, defectId),
      });
    },
  });
};

// ============================================================================
// 10. Hard Delete Defect
// Route: DELETE /api/defectRoutes/v1/:organizationId/:projectId/:defectId/hard
// ============================================================================
export const useHardDeleteDefect = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (defectId: string) => {
      try {
        checkPermission(currentRole, DELETE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!defectId) throw new Error("Defect ID is missing");

        const url = `/api/defectRoutes/v1/${organizationId}/${projectId}/${defectId}/hard`;
        const { data } = await Api.delete<BaseApiResponse<unknown>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to permanently delete defect");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, defectId) => {
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: [...defectKeys.inactiveLists(), organizationId, projectId],
      });
      queryClient.removeQueries({
        queryKey: defectKeys.detail(organizationId, projectId, defectId),
      });
    },
  });
};