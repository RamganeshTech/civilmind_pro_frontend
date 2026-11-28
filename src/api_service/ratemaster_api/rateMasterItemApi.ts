import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust path if necessary
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Types & Constants
// ============================================================================


export const RATE_MASTER_UNITS = [
  "sqft",
  "sqft opening",
  "cft",
  "cum",
  "rft",
  "kg",
  "nos",
  "point",
  "bathroom",
  "kitchen",
  "lot",
  "day",
  "load",
] as const;
export type IRateMasterUnit = (typeof RATE_MASTER_UNITS)[number];

export const RATE_MASTER_CONFIDENCE = ["SOURCE", "RESEARCH", "DERIVED"] as const;
export type IRateMasterConfidence = (typeof RATE_MASTER_CONFIDENCE)[number];

export const RATE_MASTER_STATUS = ["PROPOSED", "APPROVED", "ARCHIVED"] as const;
export type IRateMasterStatus = (typeof RATE_MASTER_STATUS)[number];

export interface IUpload {
  _id?: string;
  type?: "image" | string;
  key?: string;
  url?: string;
  originalName?: string;
  uploadedAt?: string | Date;
}

export interface IRateMasterCategoryRef {
  _id: string;
  categoryName: string;
  refNo?: string;
}

export interface IRateMasterItem {
  _id: string;
  organizationId: string;
  refNo: string;
  image: IUpload | null;
  categoryId: string | IRateMasterCategoryRef;
  sourceCategory: string | null;
  service: string;
  unit: IRateMasterUnit;
  vl: number;
  low: number | null;
  high: number | null;
  spec: string | null;
  crew: string | null;
  productivity: string | null;
  notes: string | null;
  status: IRateMasterStatus;
  basis: string | null;
  sourceUrl: string | null;
  confidence: IRateMasterConfidence;
  isActive: boolean;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

// ----------------------------------------------------------------------------
// Request & Filter Inputs
// ----------------------------------------------------------------------------

export interface IGetAllRateMasterItemsParams {
  categoryId?: string;
  confidence?: IRateMasterConfidence | string;
}

export interface ICreateItemInput {
  categoryId: string;
  sourceCategory?: string;
  service: string;
  unit: IRateMasterUnit | string;
  vl: number;
  low?: number;
  high?: number;
  spec?: string;
  crew?: string;
  productivity?: string;
  notes?: string;
  status?: IRateMasterStatus | string;
  basis?: string;
  sourceUrl?: string;
  confidence?: IRateMasterConfidence | string;
}

export interface IUpdateItemInput {
  categoryId?: string;
  sourceCategory?: string;
  service?: string;
  unit?: IRateMasterUnit | string;
  vl?: number;
  low?: number;
  high?: number;
  spec?: string;
  crew?: string;
  productivity?: string;
  notes?: string;
  status?: IRateMasterStatus | string;
  basis?: string;
  sourceUrl?: string;
  confidence?: IRateMasterConfidence | string;
}

export interface IUpdateItemImageInput {
  itemId: string;
  file: File;
}

// ----------------------------------------------------------------------------
// API Response Wrappers
// ----------------------------------------------------------------------------

export interface BaseApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}

// ============================================================================
// Roles Configuration
// ============================================================================

const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];
const WRITE_ROLES: UserRole[] = ["owner", "admin", "cto"];

// ============================================================================
// Query Keys Factory
// ============================================================================

export const rateMasterItemKeys = {
  all: ["rateMasterItems"] as const,
  lists: () => [...rateMasterItemKeys.all, "list"] as const,
  list: (organizationId?: string, params?: IGetAllRateMasterItemsParams) =>
    [...rateMasterItemKeys.lists(), organizationId, params] as const,
  inactives: () => [...rateMasterItemKeys.all, "inactive"] as const,
  inactive: (organizationId?: string) =>
    [...rateMasterItemKeys.inactives(), organizationId] as const,
  details: () => [...rateMasterItemKeys.all, "detail"] as const,
  detail: (organizationId?: string, itemId?: string) =>
    [...rateMasterItemKeys.details(), organizationId, itemId] as const,
};

// ============================================================================
// 1. Get All Rate Master Items (Active, supports ?categoryId=&confidence=)
// Route: GET /api/rate-master-item/v1/:organizationId
// ============================================================================
export const useGetAllRateMasterItems = (params?: IGetAllRateMasterItemsParams) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: rateMasterItemKeys.list(organizationId, params),
    queryFn: async (): Promise<IRateMasterItem[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const queryArgs: Record<string, string> = {};
        if (params?.categoryId) queryArgs.categoryId = params.categoryId;
        if (params?.confidence) queryArgs.confidence = params.confidence;

        const queryString = new URLSearchParams(queryArgs).toString();
        const url = `/api/rate-master-item/v1/${organizationId}${queryString ? `?${queryString}` : ""}`;

        const { data } = await Api.get<BaseApiResponse<IRateMasterItem[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch rate master items");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId,
  });
};

// ============================================================================
// 2. Get Inactive Items (Recycle bin)
// Route: GET /api/rate-master-item/v1/:organizationId/inactive
// ============================================================================
export const useGetInactiveRateMasterItems = () => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: rateMasterItemKeys.inactive(organizationId),
    queryFn: async (): Promise<IRateMasterItem[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/rate-master-item/v1/${organizationId}/inactive`;
        const { data } = await Api.get<BaseApiResponse<IRateMasterItem[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch inactive rate master items");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId,
  });
};

// ============================================================================
// 3. Get Rate Master Item By ID
// Route: GET /api/rate-master-item/v1/:organizationId/:itemId
// ============================================================================
export const useGetRateMasterItemById = (itemId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: rateMasterItemKeys.detail(organizationId, itemId),
    queryFn: async (): Promise<IRateMasterItem> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/rate-master-item/v1/${organizationId}/${itemId}`;
        const { data } = await Api.get<BaseApiResponse<IRateMasterItem>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch rate master item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!itemId,
  });
};

// ============================================================================
// 4. Create Rate Master Item
// Route: POST /api/rate-master-item/v1/:organizationId
// ============================================================================
export const useCreateRateMasterItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateItemInput): Promise<IRateMasterItem> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!payload.categoryId) throw new Error("categoryId is required");
        if (!payload.service) throw new Error("service is required");
        if (!payload.unit) throw new Error("unit is required");
        if (payload.vl === undefined || payload.vl === null) {
          throw new Error("vl (rate) is required");
        }

        const url = `/api/rate-master-item/v1/${organizationId}`;
        const { data } = await Api.post<BaseApiResponse<IRateMasterItem>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to create rate master item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...rateMasterItemKeys.lists(), organizationId],
      });
    },
  });
};

// ============================================================================
// 5. Update Rate Master Item
// Route: PATCH /api/rate-master-item/v1/:organizationId/:itemId
// ============================================================================
export const useUpdateRateMasterItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemId,
      payload,
    }: {
      itemId: string;
      payload: IUpdateItemInput;
    }): Promise<IRateMasterItem> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/rate-master-item/v1/${organizationId}/${itemId}`;
        const { data } = await Api.patch<BaseApiResponse<IRateMasterItem>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update rate master item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...rateMasterItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterItemKeys.detail(organizationId, variables.itemId),
      });
    },
  });
};

// ============================================================================
// 6. Update Rate Master Item Image
// Route: PUT /api/rate-master-item/v1/:itemId/image
// ============================================================================
export const useUpdateRateMasterItemImage = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ itemId, file }: IUpdateItemImageInput): Promise<IRateMasterItem | IUpload> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!itemId) throw new Error("Item ID is missing");
        if (!file) throw new Error("File is required");

        const formData = new FormData();
        formData.append("file", file);

        const url = `/api/rate-master-item/v1/${itemId}/image`;
        const { data } = await Api.put<BaseApiResponse<IRateMasterItem | IUpload>>(url, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update item image");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...rateMasterItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterItemKeys.detail(organizationId, variables.itemId),
      });
    },
  });
};

// ============================================================================
// 7. Soft Delete / Deactivate Rate Master Item
// Route: PATCH /api/rate-master-item/v1/:organizationId/:itemId/deactivate
// ============================================================================
export const useSoftDeleteRateMasterItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string): Promise<IRateMasterItem> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/rate-master-item/v1/${organizationId}/${itemId}/deactivate`;
        const { data } = await Api.patch<BaseApiResponse<IRateMasterItem>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to deactivate rate master item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, itemId) => {
      queryClient.invalidateQueries({
        queryKey: [...rateMasterItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterItemKeys.inactive(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterItemKeys.detail(organizationId, itemId),
      });
    },
  });
};

// ============================================================================
// 8. Recover Rate Master Item
// Route: PATCH /api/rate-master-item/v1/:organizationId/:itemId/recover
// ============================================================================
export const useRecoverRateMasterItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string): Promise<IRateMasterItem> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/rate-master-item/v1/${organizationId}/${itemId}/recover`;
        const { data } = await Api.patch<BaseApiResponse<IRateMasterItem>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to recover rate master item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, itemId) => {
      queryClient.invalidateQueries({
        queryKey: [...rateMasterItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterItemKeys.inactive(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterItemKeys.detail(organizationId, itemId),
      });
    },
  });
};

// ============================================================================
// 9. Hard Delete Rate Master Item
// Route: DELETE /api/rate-master-item/v1/:organizationId/:itemId
// ============================================================================
export const useHardDeleteRateMasterItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string): Promise<void> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/rate-master-item/v1/${organizationId}/${itemId}`;
        const { data } = await Api.delete<BaseApiResponse<null>>(url);

        if (data.ok) return;
        throw new Error(data.message || "Failed to permanently delete rate master item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, itemId) => {
      queryClient.invalidateQueries({
        queryKey: [...rateMasterItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterItemKeys.inactive(organizationId),
      });
      queryClient.removeQueries({
        queryKey: rateMasterItemKeys.detail(organizationId, itemId),
      });
    },
  });
};