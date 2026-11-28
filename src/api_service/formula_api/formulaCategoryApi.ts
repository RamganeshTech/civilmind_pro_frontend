import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust path if necessary
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Types & Interfaces
// ============================================================================


export interface IFormulaCategory {
  _id: string;
  organizationId: string;
  categoryKey?: string;
  categoryName: string;
  engineModules?: string;
  isActive: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface IFormulaCategoryDropdownItem {
  _id: string;
  categoryName: string;
}

export interface ICreateCategoryInput {
  categoryKey?: string;
  categoryName: string;
  engineModules?: string;
}

export interface IUpdateCategoryInput {
  categoryKey?: string;
  categoryName?: string;
  engineModules?: string;
}

export interface IInitializeFormulaLibraryResult {
  alreadyInitialized?: boolean;
  categoriesCreated?: number;
  itemsCreated?: number;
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
const WRITE_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];

// ============================================================================
// Query Keys Factory
// ============================================================================

export const formulaCategoryKeys = {
  all: ["formulaCategories"] as const,
  lists: () => [...formulaCategoryKeys.all, "list"] as const,
  list: (organizationId?: string) =>
    [...formulaCategoryKeys.lists(), organizationId] as const,
  dropdowns: () => [...formulaCategoryKeys.all, "dropdown"] as const,
  dropdown: (organizationId?: string) =>
    [...formulaCategoryKeys.dropdowns(), organizationId] as const,
  inactives: () => [...formulaCategoryKeys.all, "inactive"] as const,
  inactive: (organizationId?: string) =>
    [...formulaCategoryKeys.inactives(), organizationId] as const,
  details: () => [...formulaCategoryKeys.all, "detail"] as const,
  detail: (organizationId?: string, categoryId?: string) =>
    [...formulaCategoryKeys.details(), organizationId, categoryId] as const,
};

// ============================================================================
// 1. Initialize Formula Library
// Route: POST /api/formula-category/v1/:organizationId/initialize
// ============================================================================
export const useInitializeFormulaLibrary = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<IInitializeFormulaLibraryResult> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/formula-category/v1/${organizationId}/initialize`;
        const { data } = await Api.post<BaseApiResponse<IInitializeFormulaLibraryResult>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to initialize formula library");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.dropdown(organizationId),
      });
    },
  });
};

// ============================================================================
// 2. Get Formula Category Dropdown (Active only: _id, categoryName)
// Route: GET /api/formula-category/v1/:organizationId/dropdown
// ============================================================================
export const useGetFormulaCategoryDropdown = () => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: formulaCategoryKeys.dropdown(organizationId),
    queryFn: async (): Promise<IFormulaCategoryDropdownItem[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/formula-category/v1/${organizationId}/dropdown`;
        const { data } = await Api.get<BaseApiResponse<IFormulaCategoryDropdownItem[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch formula category dropdown");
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
// 3. Get Inactive Formula Categories (Recycle bin)
// Route: GET /api/formula-category/v1/:organizationId/inactive
// ============================================================================
export const useGetInactiveFormulaCategories = () => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: formulaCategoryKeys.inactive(organizationId),
    queryFn: async (): Promise<IFormulaCategory[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/formula-category/v1/${organizationId}/inactive`;
        const { data } = await Api.get<BaseApiResponse<IFormulaCategory[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch inactive formula categories");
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
// 4. Create Formula Category
// Route: POST /api/formula-category/v1/:organizationId
// ============================================================================
export const useCreateFormulaCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateCategoryInput): Promise<IFormulaCategory> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!payload.categoryName) throw new Error("categoryName is required");

        const url = `/api/formula-category/v1/${organizationId}`;
        const { data } = await Api.post<BaseApiResponse<IFormulaCategory>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to create formula category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.dropdown(organizationId),
      });
    },
  });
};

// ============================================================================
// 5. Get All Formula Categories (Active)
// Route: GET /api/formula-category/v1/:organizationId
// ============================================================================
export const useGetAllFormulaCategories = () => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: formulaCategoryKeys.list(organizationId),
    queryFn: async (): Promise<IFormulaCategory[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/formula-category/v1/${organizationId}`;
        const { data } = await Api.get<BaseApiResponse<IFormulaCategory[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch formula categories");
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
// 6. Get Formula Category By ID
// Route: GET /api/formula-category/v1/:organizationId/:categoryId
// ============================================================================
export const useGetFormulaCategoryById = (categoryId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: formulaCategoryKeys.detail(organizationId, categoryId),
    queryFn: async (): Promise<IFormulaCategory> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/formula-category/v1/${organizationId}/${categoryId}`;
        const { data } = await Api.get<BaseApiResponse<IFormulaCategory>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch formula category details");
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
// 7. Update Formula Category
// Route: PATCH /api/formula-category/v1/:organizationId/:categoryId
// ============================================================================
export const useUpdateFormulaCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      categoryId,
      payload,
    }: {
      categoryId: string;
      payload: IUpdateCategoryInput;
    }): Promise<IFormulaCategory> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/formula-category/v1/${organizationId}/${categoryId}`;
        const { data } = await Api.patch<BaseApiResponse<IFormulaCategory>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update formula category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.dropdown(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.detail(organizationId, variables.categoryId),
      });
    },
  });
};

// ============================================================================
// 8. Soft Delete / Deactivate Formula Category
// Route: PATCH /api/formula-category/v1/:organizationId/:categoryId/deactivate
// ============================================================================
export const useSoftDeleteFormulaCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryId: string): Promise<IFormulaCategory> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/formula-category/v1/${organizationId}/${categoryId}/deactivate`;
        const { data } = await Api.patch<BaseApiResponse<IFormulaCategory>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to deactivate formula category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, categoryId) => {
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.dropdown(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.inactive(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.detail(organizationId, categoryId),
      });
    },
  });
};

// ============================================================================
// 9. Recover Soft-Deleted Formula Category
// Route: PATCH /api/formula-category/v1/:organizationId/:categoryId/recover
// ============================================================================
export const useRecoverFormulaCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryId: string): Promise<IFormulaCategory> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/formula-category/v1/${organizationId}/${categoryId}/recover`;
        const { data } = await Api.patch<BaseApiResponse<IFormulaCategory>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to recover formula category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, categoryId) => {
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.dropdown(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.inactive(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.detail(organizationId, categoryId),
      });
    },
  });
};

// ============================================================================
// 10. Hard Delete Formula Category
// Route: DELETE /api/formula-category/v1/:organizationId/:categoryId
// ============================================================================
export const useHardDeleteFormulaCategory = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (categoryId: string): Promise<void> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!categoryId) throw new Error("Category ID is missing");

        const url = `/api/formula-category/v1/${organizationId}/${categoryId}`;
        const { data } = await Api.delete<BaseApiResponse<null>>(url);

        if (data.ok) return;
        throw new Error(data.message || "Failed to permanently delete formula category");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, categoryId) => {
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.list(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.dropdown(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaCategoryKeys.inactive(organizationId),
      });
      queryClient.removeQueries({
        queryKey: formulaCategoryKeys.detail(organizationId, categoryId),
      });
    },
  });
};