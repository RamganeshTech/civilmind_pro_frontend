import { useQuery } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import { useAuthData } from "../../hooks/useAuthData";
import type { UserRole } from "../../features/slices/authSlice";
import type { BaseApiResponse, ExpenseMode, ExpenseStatus } from "./expenseApi";

// ============================================================================
// Types & Interfaces (Matched 1:1 with expenseAnalytics.service.ts)
// ============================================================================

export type ExpenseAnalyticsPeriod = "week" | "month" | "year" | "custom" | "all";

export interface IExpenseAnalyticsFilterParams {
  projectId?: string;
  period?: ExpenseAnalyticsPeriod;
  startDate?: string;
  endDate?: string;
}

export interface IExpenseSummaryResult {
  period: ExpenseAnalyticsPeriod;
  startDate: string | null;
  endDate: string | null;
  totalAmount: number;
  totalCount: number;
  averageAmount: number;
}

export interface ICategoryExpenseItem {
  category: string;
  totalAmount: number;
  count: number;
}

export interface ICategoryWiseExpenseResult {
  period: ExpenseAnalyticsPeriod;
  startDate: string | null;
  endDate: string | null;
  breakdown: ICategoryExpenseItem[];
  chartData: {
    labels: string[];
    data: number[];
  };
}

export interface IStatusExpenseItem {
  status: ExpenseStatus;
  totalAmount: number;
  count: number;
}

export interface IStatusWiseExpenseResult {
  period: ExpenseAnalyticsPeriod;
  startDate: string | null;
  endDate: string | null;
  breakdown: IStatusExpenseItem[];
  chartData: {
    labels: ExpenseStatus[];
    data: number[];
  };
}

export interface IModeExpenseItem {
  mode: ExpenseMode;
  totalAmount: number;
  count: number;
}

export interface IModeWiseExpenseResult {
  period: ExpenseAnalyticsPeriod;
  startDate: string | null;
  endDate: string | null;
  breakdown: IModeExpenseItem[];
  chartData: {
    labels: ExpenseMode[];
    data: number[];
  };
}

export interface IProjectExpenseItem {
  projectId: string;
  projectName: string;
  projectCode: string | null;
  totalAmount: number;
  count: number;
}

export interface IProjectWiseExpenseResult {
  period: ExpenseAnalyticsPeriod;
  startDate: string | null;
  endDate: string | null;
  breakdown: IProjectExpenseItem[];
  chartData: {
    labels: string[];
    data: number[];
  };
}

export interface IExpenseKpisResult {
  period: ExpenseAnalyticsPeriod;
  startDate: string | null;
  endDate: string | null;
  spendOverview: {
    totalAmount: number;
    totalCount: number;
    percentChangeVsPreviousPeriod: number | null;
  };
  whereMoneyIsGoing: {
    topCategory: {
      category: string;
      totalAmount: number;
      count: number;
      percentOfTotal: number;
    } | null;
    topProject: {
      projectId: string;
      projectName: string;
      projectCode: string | null;
      totalAmount: number;
      count: number;
    } | null;
  };
  riskFlags: {
    highestSingleExpense: {
      _id: string;
      expenseNo: string;
      amount: number;
      category: string;
      vendor: string | null;
      date: string;
      projectId: string;
      status: ExpenseStatus;
    } | null;
    missingDocumentationCount: number;
    stalePendingExpenses: {
      thresholdDays: number;
      count: number;
      totalAmount: number;
    };
  };
}

// ============================================================================
// Roles & Query Keys
// ============================================================================

const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];

export const expenseAnalyticsKeys = {
  all: ["expenseAnalytics"] as const,
  summary: (organizationId?: string, params?: IExpenseAnalyticsFilterParams) =>
    [...expenseAnalyticsKeys.all, "summary", organizationId, params] as const,
  categoryWise: (organizationId?: string, params?: IExpenseAnalyticsFilterParams) =>
    [...expenseAnalyticsKeys.all, "categoryWise", organizationId, params] as const,
  statusWise: (organizationId?: string, params?: IExpenseAnalyticsFilterParams) =>
    [...expenseAnalyticsKeys.all, "statusWise", organizationId, params] as const,
  modeWise: (organizationId?: string, params?: IExpenseAnalyticsFilterParams) =>
    [...expenseAnalyticsKeys.all, "modeWise", organizationId, params] as const,
  projectWise: (
    organizationId?: string,
    params?: Omit<IExpenseAnalyticsFilterParams, "projectId">
  ) => [...expenseAnalyticsKeys.all, "projectWise", organizationId, params] as const,
  kpis: (organizationId?: string, params?: IExpenseAnalyticsFilterParams) =>
    [...expenseAnalyticsKeys.all, "kpis", organizationId, params] as const,
};

// ============================================================================
// Shared Fetcher Helper
// ============================================================================

function buildQueryParams(params?: IExpenseAnalyticsFilterParams): string {
  const sp = new URLSearchParams();
  if (params?.period) sp.set("period", params.period);
  if (params?.projectId && params.projectId !== "all") {
    sp.set("projectId", params.projectId);
  }
  if (params?.period === "custom") {
    if (params.startDate) sp.set("startDate", params.startDate);
    if (params.endDate) sp.set("endDate", params.endDate);
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

function isRangeReady(params?: IExpenseAnalyticsFilterParams): boolean {
  if (params?.period === "custom") {
    return !!params.startDate && !!params.endDate;
  }
  return true;
}

async function fetchExpenseAnalytics<T>(
  currentRole: UserRole,
  organizationId: string | undefined,
  endpoint: string,
  params?: IExpenseAnalyticsFilterParams
): Promise<T> {
  try {
    checkPermission(currentRole, READ_ROLES);
    if (!organizationId) throw new Error("Organization ID is missing");

    const url = `/api/expense-analytics/v1/${organizationId}/${endpoint}${buildQueryParams(params)}`;
    const { data } = await Api.get<BaseApiResponse<T>>(url);

    if (data.ok) return data.data;
    throw new Error(data.message || "Failed to load expense analytics");
  } catch (error: any) {
    const errorMessage =
      error.response?.data?.message || error.message || "An unexpected error occurred";
    throw new Error(errorMessage, { cause: error });
  }
}

// ============================================================================
// Analytics Hooks (1:1 with expenseAnalytics.routes.ts)
// ============================================================================

export const useGetExpenseSummary = (params?: IExpenseAnalyticsFilterParams) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: expenseAnalyticsKeys.summary(organizationId, params),
    queryFn: () =>
      fetchExpenseAnalytics<IExpenseSummaryResult>(currentRole, organizationId, "summary", params),
    enabled: !!currentRole && !!organizationId && isRangeReady(params),
  });
};

export const useGetCategoryWiseExpenses = (params?: IExpenseAnalyticsFilterParams) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: expenseAnalyticsKeys.categoryWise(organizationId, params),
    queryFn: () =>
      fetchExpenseAnalytics<ICategoryWiseExpenseResult>(
        currentRole,
        organizationId,
        "category-wise",
        params
      ),
    enabled: !!currentRole && !!organizationId && isRangeReady(params),
  });
};

export const useGetStatusWiseExpenses = (params?: IExpenseAnalyticsFilterParams) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: expenseAnalyticsKeys.statusWise(organizationId, params),
    queryFn: () =>
      fetchExpenseAnalytics<IStatusWiseExpenseResult>(
        currentRole,
        organizationId,
        "status-wise",
        params
      ),
    enabled: !!currentRole && !!organizationId && isRangeReady(params),
  });
};

export const useGetModeWiseExpenses = (params?: IExpenseAnalyticsFilterParams) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: expenseAnalyticsKeys.modeWise(organizationId, params),
    queryFn: () =>
      fetchExpenseAnalytics<IModeWiseExpenseResult>(
        currentRole,
        organizationId,
        "mode-wise",
        params
      ),
    enabled: !!currentRole && !!organizationId && isRangeReady(params),
  });
};

export const useGetProjectWiseExpenses = (
  params?: Omit<IExpenseAnalyticsFilterParams, "projectId">
) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: expenseAnalyticsKeys.projectWise(organizationId, params),
    queryFn: () =>
      fetchExpenseAnalytics<IProjectWiseExpenseResult>(
        currentRole,
        organizationId,
        "project-wise",
        params
      ),
    enabled: !!currentRole && !!organizationId && isRangeReady(params),
  });
};

export const useGetExpenseKpis = (params?: IExpenseAnalyticsFilterParams) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: expenseAnalyticsKeys.kpis(organizationId, params),
    queryFn: () =>
      fetchExpenseAnalytics<IExpenseKpisResult>(currentRole, organizationId, "kpis", params),
    enabled: !!currentRole && !!organizationId && isRangeReady(params),
  });
};

