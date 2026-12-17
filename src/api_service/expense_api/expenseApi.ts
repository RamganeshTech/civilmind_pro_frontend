import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import { useAuthData } from "../../hooks/useAuthData";
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Types & Interfaces
// ============================================================================

export type ExpenseStatus = "paid" | "pending" | "committed";
export type ExpenseMode = "cash" | "bank_transfer" | "cheque" | "upi";

export interface IExpenseProof {
  _id?: string;
  type: "image" | "pdf" | "video" | "other" | string;
  key?: string;
  url?: string;
  originalName?: string;
  uploadedAt: string | Date;
}

export interface IExpense {
  _id: string;
  organizationId: string;
  projectId: string;
  expenseNo: string;
  category: string;
  description: string;
  amount: number;
  date: string | Date;
  proofs: IExpenseProof[] | null;
  vendor: string | null;
  invoice: string | null;
  status: ExpenseStatus;
  mode: ExpenseMode;
  notes: string | null;
  createdBy: string | { _id: string; userName: string };
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// ----------------------------------------------------------------------------
// Request & Payload Types
// ----------------------------------------------------------------------------

export interface IGetExpensesParams {
  page?: number;
  limit?: number;
  projectId?: string;
  category?: string;
  status?: ExpenseStatus | string;
  search?: string;
}

export interface IGetAllExpensesParams {
  projectId?: string;
  category?: string;
  status?: ExpenseStatus | string;
}

export interface ICreateExpenseInput {
  category: string;
  description: string;
  amount: number;
  date: Date | string;
  vendor?: string | null;
  invoice?: string | null;
  status?: ExpenseStatus;
  mode?: ExpenseMode;
  notes?: string | null;
  files?: File[];
}

export interface IUpdateExpenseInput {
  category?: string;
  description?: string;
  amount?: number;
  date?: Date | string;
  vendor?: string | null;
  invoice?: string | null;
  status?: ExpenseStatus;
  mode?: ExpenseMode;
  notes?: string | null;
}

// ----------------------------------------------------------------------------
// Response Wrappers
// ----------------------------------------------------------------------------

export interface BaseApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}

export interface IPaginatedExpensesResponse {
  ok: boolean;
  message?: string;
  data: IExpense[];
  total: number;
  page: number;
  limit: number;
}

// ============================================================================
// Roles Configuration
// ============================================================================

const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];
const WRITE_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];

// ============================================================================
// Query Keys Factory
// ============================================================================

export const expenseKeys = {
  all: ["expenses"] as const,
  lists: () => [...expenseKeys.all, "list"] as const,
  list: (organizationId?: string, params?: IGetExpensesParams) =>
    [...expenseKeys.lists(), organizationId, params] as const,
  allLists: () => [...expenseKeys.all, "allList"] as const,
  allList: (organizationId?: string, params?: IGetAllExpensesParams) =>
    [...expenseKeys.allLists(), organizationId, params] as const,
  details: () => [...expenseKeys.all, "detail"] as const,
  detail: (organizationId?: string, projectId?: string, expenseId?: string) =>
    [...expenseKeys.details(), organizationId, projectId, expenseId] as const,
};

// ============================================================================
// 1. Get Expenses (Paginated)
// Route: GET /api/expenses/v1/:organizationId/:projectId
// ============================================================================
export const useGetExpenses = (params?: IGetExpensesParams) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: expenseKeys.list(organizationId, params),
    queryFn: async (): Promise<IPaginatedExpensesResponse> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const queryArgs: Record<string, string> = {};
        if (params?.page) queryArgs.page = String(params.page);
        if (params?.limit) queryArgs.limit = String(params.limit);
        if (params?.projectId) queryArgs.projectId = params.projectId;
        if (params?.category) queryArgs.category = params.category;
        if (params?.status) queryArgs.status = params.status;
        if (params?.search) queryArgs.search = params.search;

        const queryString = new URLSearchParams(queryArgs).toString();
        const pathProjectId = params?.projectId || "all";
        const url = `/api/expenses/v1/${organizationId}/${pathProjectId}${queryString ? `?${queryString}` : ""}`;

        const { data } = await Api.get<IPaginatedExpensesResponse>(url);

        if (data.ok) return data;
        throw new Error(data.message || "Failed to fetch expenses");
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
// 2. Get All Expenses (Without Pagination)
// Route: GET /api/expenses/v1/:organizationId/:projectId/all
// ============================================================================
export const useGetAllExpenses = (params?: IGetAllExpensesParams, enabled = true) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: expenseKeys.allList(organizationId, params),
    queryFn: async (): Promise<IExpense[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");

        const queryArgs: Record<string, string> = {};
        if (params?.projectId) queryArgs.projectId = params.projectId;
        if (params?.category) queryArgs.category = params.category;
        if (params?.status) queryArgs.status = params.status;

        const queryString = new URLSearchParams(queryArgs).toString();
        const pathProjectId = params?.projectId || "all";
        const url = `/api/expenses/v1/${organizationId}/${pathProjectId}/all${queryString ? `?${queryString}` : ""}`;

        const { data } = await Api.get<BaseApiResponse<IExpense[]>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch expenses");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && enabled,
  });
};

// ============================================================================
// 3. Get Expense By ID
// Route: GET /api/expenses/v1/:organizationId/:projectId/:expenseId
// ============================================================================
export const useGetExpenseById = (projectId?: string, expenseId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: expenseKeys.detail(organizationId, projectId, expenseId),
    queryFn: async (): Promise<IExpense> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!expenseId) throw new Error("Expense ID is missing");

        const url = `/api/expenses/v1/${organizationId}/${projectId}/${expenseId}`;
        const { data } = await Api.get<BaseApiResponse<IExpense>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch expense details");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!expenseId,
  });
};

// ============================================================================
// 4. Create Expense (Multipart Form Data with optional proof files)
// Route: POST /api/expenses/v1/:organizationId/:projectId
// ============================================================================
export const useCreateExpense = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateExpenseInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const formData = new FormData();
        formData.append("category", payload.category);
        formData.append("description", payload.description);
        formData.append("amount", String(payload.amount));
        formData.append(
          "date",
          payload.date instanceof Date ? payload.date.toISOString() : payload.date
        );
        if (payload.vendor) formData.append("vendor", payload.vendor);
        if (payload.invoice) formData.append("invoice", payload.invoice);
        if (payload.status) formData.append("status", payload.status);
        if (payload.mode) formData.append("mode", payload.mode);
        if (payload.notes) formData.append("notes", payload.notes);

        if (payload.files && payload.files.length > 0) {
          payload.files.forEach((file) => {
            formData.append("files", file);
          });
        }

        const url = `/api/expenses/v1/${organizationId}/${projectId}`;
        const { data } = await Api.post<BaseApiResponse<IExpense>>(url, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to create expense");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.allLists() });
    },
  });
};

// ============================================================================
// 5. Update Expense Details
// Route: PUT /api/expenses/v1/:organizationId/:projectId/:expenseId
// ============================================================================
export const useUpdateExpense = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      expenseId,
      payload,
    }: {
      expenseId: string;
      payload: IUpdateExpenseInput;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!expenseId) throw new Error("Expense ID is missing");

        const url = `/api/expenses/v1/${organizationId}/${projectId}/${expenseId}`;
        const { data } = await Api.put<BaseApiResponse<IExpense>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update expense");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.allLists() });
      queryClient.invalidateQueries({
        queryKey: expenseKeys.detail(organizationId, projectId, variables.expenseId),
      });
    },
  });
};

// ============================================================================
// 6. Upload / Update Expense Proofs
// Route: PUT /api/expenses/v1/:organizationId/:projectId/:expenseId/proofs
// ============================================================================
export const useUpdateExpenseProofs = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      expenseId,
      files,
    }: {
      expenseId: string;
      files: File[];
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!expenseId) throw new Error("Expense ID is missing");
        if (!files || files.length === 0) throw new Error("At least one file is required");

        const formData = new FormData();
        files.forEach((file) => {
          formData.append("files", file);
        });

        const url = `/api/expenses/v1/${organizationId}/${projectId}/${expenseId}/proofs`;
        const { data } = await Api.put<BaseApiResponse<IExpense>>(url, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to upload expense proofs");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.allLists() });
      queryClient.invalidateQueries({
        queryKey: expenseKeys.detail(organizationId, projectId, variables.expenseId),
      });
    },
  });
};

// ============================================================================
// 7. Delete Expense Proof
// Route: DELETE /api/expenses/v1/:organizationId/:projectId/:expenseId/proofs/:proofId
// ============================================================================
export const useDeleteExpenseProof = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      expenseId,
      proofId,
    }: {
      expenseId: string;
      proofId: string;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!expenseId) throw new Error("Expense ID is missing");
        if (!proofId) throw new Error("Proof ID is missing");

        const url = `/api/expenses/v1/${organizationId}/${projectId}/${expenseId}/proofs/${proofId}`;
        const { data } = await Api.delete<BaseApiResponse<IExpense>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to delete proof");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.allLists() });
      queryClient.invalidateQueries({
        queryKey: expenseKeys.detail(organizationId, projectId, variables.expenseId),
      });
    },
  });
};

// ============================================================================
// 8. Soft Delete (Deactivate) Expense
// Route: PATCH /api/expenses/v1/:organizationId/:projectId/:expenseId/deactivate
// ============================================================================
export const useSoftDeleteExpense = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (expenseId: string) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!expenseId) throw new Error("Expense ID is missing");

        const url = `/api/expenses/v1/${organizationId}/${projectId}/${expenseId}/deactivate`;
        const { data } = await Api.patch<BaseApiResponse<IExpense>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to deactivate expense");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, expenseId) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.allLists() });
      queryClient.invalidateQueries({
        queryKey: expenseKeys.detail(organizationId, projectId, expenseId),
      });
    },
  });
};

// ============================================================================
// 9. Hard Delete Expense
// Route: DELETE /api/expenses/v1/:organizationId/:projectId/:expenseId
// ============================================================================
export const useHardDeleteExpense = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (expenseId: string) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!expenseId) throw new Error("Expense ID is missing");

        const url = `/api/expenses/v1/${organizationId}/${projectId}/${expenseId}`;
        const { data } = await Api.delete<BaseApiResponse<unknown>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to permanently delete expense");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, expenseId) => {
      queryClient.invalidateQueries({ queryKey: expenseKeys.lists() });
      queryClient.invalidateQueries({ queryKey: expenseKeys.allLists() });
      queryClient.removeQueries({
        queryKey: expenseKeys.detail(organizationId, projectId, expenseId),
      });
    },
  });
};

