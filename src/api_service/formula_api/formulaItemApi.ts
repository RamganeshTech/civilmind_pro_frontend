import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust path if necessary
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Types & Interfaces
// ============================================================================


export type IFormulaConfidence = "SOURCE" | "RESEARCH" | "DERIVED" | string;

export interface IFormulaVariable {
  name: string;
  symbol?: string;
  unit?: string;
  description?: string;
  defaultValue?: number | string;
  [key: string]: unknown;
}

export interface IFormulaCalcInput {
  name: string;
  label?: string;
  type?: "number" | "select" | "text" | string;
  unit?: string;
  defaultValue?: number | string;
  options?: string[];
  [key: string]: unknown;
}

export interface IFormulaCalcOutput {
  name: string;
  label?: string;
  unit?: string;
  expression?: string;
  [key: string]: unknown;
}

export interface IFormulaCategoryRef {
  _id: string;
  categoryName: string;
  categoryKey?: string;
}

export interface IFormulaItem {
  _id: string;
  organizationId: string;
  categoryId: string | IFormulaCategoryRef;
  refNo?: string;
  name: string;
  type?: string;
  confidence?: IFormulaConfidence;
  reference?: string;
  unit?: string;
  example?: string;
  workedExample?: string;
  note?: string;
  tags?: string[];
  variables?: IFormulaVariable[];
  calcInputs?: IFormulaCalcInput[];
  calcOutputs?: IFormulaCalcOutput[];
  outputExpression?: string;
  isActive: boolean;
  createdBy?: string | null;
  updatedBy?: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
}

// ----------------------------------------------------------------------------
// Request & Filter Inputs
// ----------------------------------------------------------------------------

export interface IGetAllFormulaItemsParams {
  categoryId?: string;
  confidence?: IFormulaConfidence;
}

export interface ICreateItemInput {
  categoryId: string;
  name: string;
  type?: string;
  confidence?: IFormulaConfidence;
  reference?: string;
  unit?: string;
  example?: string;
  workedExample?: string;
  note?: string;
  tags?: string[];
  variables?: IFormulaVariable[];
  calcInputs?: IFormulaCalcInput[];
  calcOutputs?: IFormulaCalcOutput[];
  outputExpression?: string;
}

export interface IUpdateItemInput {
  categoryId?: string;
  name?: string;
  type?: string;
  confidence?: string;
  reference?: string;
  unit?: string;
  example?: string;
  workedExample?: string;
  note?: string;
  tags?: string[];
  variables?: IFormulaVariable[];
  calcInputs?: IFormulaCalcInput[];
  calcOutputs?: IFormulaCalcOutput[];
  outputExpression?: string;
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

export const formulaItemKeys = {
  all: ["formulaItems"] as const,
  lists: () => [...formulaItemKeys.all, "list"] as const,
  list: (organizationId?: string, params?: IGetAllFormulaItemsParams) =>
    [...formulaItemKeys.lists(), organizationId, params] as const,
  inactives: () => [...formulaItemKeys.all, "inactive"] as const,
  inactive: (organizationId?: string) =>
    [...formulaItemKeys.inactives(), organizationId] as const,
  details: () => [...formulaItemKeys.all, "detail"] as const,
  detail: (organizationId?: string, itemId?: string) =>
    [...formulaItemKeys.details(), organizationId, itemId] as const,
};

// ============================================================================
// 1. Get All Formula Items (Active, supports ?categoryId=&confidence=)
// Route: GET /api/formula-item/v1/:organizationId
// ============================================================================
export const useGetAllFormulaItems = (params?: IGetAllFormulaItemsParams) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: formulaItemKeys.list(organizationId, params),
    queryFn: async (): Promise<IFormulaItem[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const queryArgs: Record<string, string> = {};
        if (params?.categoryId) queryArgs.categoryId = params.categoryId;
        if (params?.confidence) queryArgs.confidence = params.confidence;

        const queryString = new URLSearchParams(queryArgs).toString();
        const url = `/api/formula-item/v1/${organizationId}${queryString ? `?${queryString}` : ""}`;

        const { data } = await Api.get<BaseApiResponse<IFormulaItem[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch formula items");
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
// 2. Get Inactive Formula Items (Recycle bin)
// Route: GET /api/formula-item/v1/:organizationId/inactive
// ============================================================================
export const useGetInactiveFormulaItems = () => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: formulaItemKeys.inactive(organizationId),
    queryFn: async (): Promise<IFormulaItem[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const url = `/api/formula-item/v1/${organizationId}/inactive`;
        const { data } = await Api.get<BaseApiResponse<IFormulaItem[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch inactive formula items");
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
// 3. Get Formula Item By ID
// Route: GET /api/formula-item/v1/:organizationId/:itemId
// ============================================================================
export const useGetFormulaItemById = (itemId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: formulaItemKeys.detail(organizationId, itemId),
    queryFn: async (): Promise<IFormulaItem> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/formula-item/v1/${organizationId}/${itemId}`;
        const { data } = await Api.get<BaseApiResponse<IFormulaItem>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch formula item");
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
// 4. Create Formula Item
// Route: POST /api/formula-item/v1/:organizationId
// ============================================================================
export const useCreateFormulaItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateItemInput): Promise<IFormulaItem> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!payload.categoryId) throw new Error("categoryId is required");
        if (!payload.name) throw new Error("name is required");

        const url = `/api/formula-item/v1/${organizationId}`;
        const { data } = await Api.post<BaseApiResponse<IFormulaItem>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to create formula item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...formulaItemKeys.lists(), organizationId],
      });
    },
  });
};

// ============================================================================
// 5. Update Formula Item
// Route: PATCH /api/formula-item/v1/:organizationId/:itemId
// ============================================================================
export const useUpdateFormulaItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      itemId,
      payload,
    }: {
      itemId: string;
      payload: IUpdateItemInput;
    }): Promise<IFormulaItem> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/formula-item/v1/${organizationId}/${itemId}`;
        const { data } = await Api.patch<BaseApiResponse<IFormulaItem>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update formula item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: [...formulaItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: formulaItemKeys.detail(organizationId, variables.itemId),
      });
    },
  });
};

// ============================================================================
// 6. Soft Delete / Deactivate Formula Item
// Route: PATCH /api/formula-item/v1/:organizationId/:itemId/deactivate
// ============================================================================
export const useSoftDeleteFormulaItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string): Promise<IFormulaItem> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/formula-item/v1/${organizationId}/${itemId}/deactivate`;
        const { data } = await Api.patch<BaseApiResponse<IFormulaItem>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to deactivate formula item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, itemId) => {
      queryClient.invalidateQueries({
        queryKey: [...formulaItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: formulaItemKeys.inactive(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaItemKeys.detail(organizationId, itemId),
      });
    },
  });
};

// ============================================================================
// 7. Recover Soft-Deleted Formula Item
// Route: PATCH /api/formula-item/v1/:organizationId/:itemId/recover
// ============================================================================
export const useRecoverFormulaItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string): Promise<IFormulaItem> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/formula-item/v1/${organizationId}/${itemId}/recover`;
        const { data } = await Api.patch<BaseApiResponse<IFormulaItem>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to recover formula item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, itemId) => {
      queryClient.invalidateQueries({
        queryKey: [...formulaItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: formulaItemKeys.inactive(organizationId),
      });
      queryClient.invalidateQueries({
        queryKey: formulaItemKeys.detail(organizationId, itemId),
      });
    },
  });
};

// ============================================================================
// 8. Hard Delete Formula Item
// Route: DELETE /api/formula-item/v1/:organizationId/:itemId
// ============================================================================
export const useHardDeleteFormulaItem = () => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (itemId: string): Promise<void> => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!itemId) throw new Error("Item ID is missing");

        const url = `/api/formula-item/v1/${organizationId}/${itemId}`;
        const { data } = await Api.delete<BaseApiResponse<null>>(url);

        if (data.ok) return;
        throw new Error(data.message || "Failed to permanently delete formula item");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, itemId) => {
      queryClient.invalidateQueries({
        queryKey: [...formulaItemKeys.lists(), organizationId],
      });
      queryClient.invalidateQueries({
        queryKey: formulaItemKeys.inactive(organizationId),
      });
      queryClient.removeQueries({
        queryKey: formulaItemKeys.detail(organizationId, itemId),
      });
    },
  });
};