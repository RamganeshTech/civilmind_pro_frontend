import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust path if necessary
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Types & Interfaces
// ============================================================================


export interface IRateMasterCategory {
  _id: string;
  organizationId: string;
  refNo: string;
  categoryName: string;
  isActive: boolean;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface ICategoryDropdownItem {
  _id: string;
  categoryName: string;
}

export interface ICreateCategoryInput {
  categoryName: string;
}

export interface IUpdateCategoryInput {
  categoryName?: string;
}

export interface IInitializeCategoriesResult {
  alreadyInitialized?: boolean;
  categoriesCreated?: number;
  [key: string]: unknown;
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

export const rateMasterCategoryKeys = {
  all: ["rateMasterCategories"] as const,
  lists: () => [...rateMasterCategoryKeys.all, "list"] as const,
  list: (organizationId?: string) =>
    [...rateMasterCategoryKeys.lists(), organizationId] as const,
  dropdowns: () => [...rateMasterCategoryKeys.all, "dropdown"] as const,
  dropdown: (organizationId?: string) =>
    [...rateMasterCategoryKeys.dropdowns(), organizationId] as const,
  inactives: () => [...rateMasterCategoryKeys.all, "inactive"] as const,
  inactive: (organizationId?: string) =>
    [...rateMasterCategoryKeys.inactives(), organizationId] as const,
  details: () => [...rateMasterCategoryKeys.all, "detail"] as const,
  detail: (organizationId?: string, categoryId?: string) =>
    [...rateMasterCategoryKeys.details(), organizationId, categoryId] as const,
};

// ============================================================================
// 1. Initialize Rate Master Categories
// Route: POST /api/rate-master-category/v1/:organizationId/initialize
// ============================================================================
export const useInitializeRateMasterCategories = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<IInitializeCategoriesResult> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}/initialize`;
        const { data } = await Api.post<BaseApiResponse<IInitializeCategoriesResult>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to initialize rate master categories");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.dropdown(organizationId),
      });
    },
  });
};

// ============================================================================
// 2. Get Category Dropdown (Active only: _id, categoryName)
// Route: GET /api/rate-master-category/v1/:organizationId/dropdown
// ============================================================================
export const useGetCategoryDropdown = () => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: rateMasterCategoryKeys.dropdown(organizationId),
    queryFn: async (): Promise<ICategoryDropdownItem[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}/dropdown`;
        const { data } = await Api.get<BaseApiResponse<ICategoryDropdownItem[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch category dropdown");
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
// 3. Get Inactive Categories (Recycle bin)
// Route: GET /api/rate-master-category/v1/:organizationId/inactive
// ============================================================================
export const useGetInactiveCategories = () => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: rateMasterCategoryKeys.inactive(organizationId),
    queryFn: async (): Promise<IRateMasterCategory[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}/inactive`;
        const { data } = await Api.get<BaseApiResponse<IRateMasterCategory[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch inactive categories");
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
// 4. Create Category
// Route: POST /api/rate-master-category/v1/:organizationId
// ============================================================================
export const useCreateCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateCategoryInput): Promise<IRateMasterCategory> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!payload.categoryName) throw new Error("categoryName is required");

        const url = `/api/rate-master-category/v1/${organizationId}`;
        const { data } = await Api.post<BaseApiResponse<IRateMasterCategory>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to create category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.dropdown(organizationId),
      });
    },
  });
};

// ============================================================================
// 5. Get All Categories (Active)
// Route: GET /api/rate-master-category/v1/:organizationId
// ============================================================================
export const useGetAllCategories = () => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: rateMasterCategoryKeys.list(organizationId),
    queryFn: async (): Promise<IRateMasterCategory[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}`;
        const { data } = await Api.get<BaseApiResponse<IRateMasterCategory[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch categories");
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
// 6. Get Category By ID
// Route: GET /api/rate-master-category/v1/:organizationId/:categoryId
// ============================================================================
export const useGetCategoryById = (categoryId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: rateMasterCategoryKeys.detail(organizationId, categoryId),
    queryFn: async (): Promise<IRateMasterCategory> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}/${categoryId}`;
        const { data } = await Api.get<BaseApiResponse<IRateMasterCategory>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch category details");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!categoryId,
  });
};

// ============================================================================
// 7. Update Category
// Route: PATCH /api/rate-master-category/v1/:organizationId/:categoryId
// ============================================================================
export const useUpdateCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      categoryId,
      payload,
    }: {
      categoryId: string;
      payload: IUpdateCategoryInput;
    }): Promise<IRateMasterCategory> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}/${categoryId}`;
        const { data } = await Api.patch<BaseApiResponse<IRateMasterCategory>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.dropdown(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.detail(organizationId, variables.categoryId),
      });
    },
  });
};

// ============================================================================
// 8. Soft Delete / Deactivate Category
// Route: PATCH /api/rate-master-category/v1/:organizationId/:categoryId/deactivate
// ============================================================================
export const useSoftDeleteCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryId: string): Promise<IRateMasterCategory> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}/${categoryId}/deactivate`;
        const { data } = await Api.patch<BaseApiResponse<IRateMasterCategory>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to deactivate category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, categoryId) => {
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.dropdown(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.inactive(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.detail(organizationId, categoryId),
      });
    },
  });
};

// ============================================================================
// 9. Recover Soft-Deleted Category
// Route: PATCH /api/rate-master-category/v1/:organizationId/:categoryId/recover
// ============================================================================
export const useRecoverCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryId: string): Promise<IRateMasterCategory> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}/${categoryId}/recover`;
        const { data } = await Api.patch<BaseApiResponse<IRateMasterCategory>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to recover category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, categoryId) => {
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.dropdown(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.inactive(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.detail(organizationId, categoryId),
      });
    },
  });
};

// ============================================================================
// 10. Hard Delete Category
// Route: DELETE /api/rate-master-category/v1/:organizationId/:categoryId
// ============================================================================
export const useHardDeleteCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryId: string): Promise<void> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/rate-master-category/v1/${organizationId}/${categoryId}`;
        const { data } = await Api.delete<BaseApiResponse<null>>(url);

        if (data.ok) return;
        throw new Error(data.message || "Failed to permanently delete category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, categoryId) => {
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.dropdown(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: rateMasterCategoryKeys.inactive(organizationId),
      });
      queryClient.removeQueries({
        queryKey: rateMasterCategoryKeys.detail(organizationId, categoryId),
      });
    },
  });
};