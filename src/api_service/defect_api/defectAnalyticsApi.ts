import { useQuery } from "@tanstack/react-query";
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import { useAuthData } from "../../hooks/useAuthData";
import type { UserRole } from "../../features/slices/authSlice";
import type { BaseApiResponse, DefectSeverity, DefectStatus } from "./defectApi";

// ============================================================================
// Types & Interfaces (Matched 1:1 with defectAnalytics.service.ts)
// ============================================================================

export interface IDefectKpiSummaryResult {
  totalDefects: number;
  open: number;
  inprogress: number;
  rectified: number;
  closed: number;
  overdue: number;
  raisedThisWeek: number;
  avgResolutionDays: number;
  targetResolutionDays: number;
  photoCompliance: {
    compliantCount: number;
    totalCount: number;
    percentage: number;
  };
}

export interface IDefectStatusFunnelItem {
  status: DefectStatus;
  label: string;
  description: string;
  count: number;
  percentage: number;
}

export interface IPendingVerificationDefect {
  _id: string;
  defectNo: string;
  stage: string | null;
  location: string | null;
  severity: DefectSeverity;
  assignedToName: string | null;
}

export interface IDefectStatusFunnelResult {
  totalDefects: number;
  funnel: IDefectStatusFunnelItem[];
  pendingVerification: {
    count: number;
    defects: IPendingVerificationDefect[];
  };
}

export interface ISeverityBreakdownItem {
  severity: DefectSeverity;
  count: number;
  percentage: number;
}

export interface ICriticalByStatusItem {
  status: DefectStatus;
  label: string;
  count: number;
  percentage: number;
}

export interface IDefectSeverityBreakdownResult {
  totalDefects: number;
  breakdown: ISeverityBreakdownItem[];
  criticalTotal: number;
  criticalByStatus: ICriticalByStatusItem[];
}

export interface IStageDefectItem {
  stage: string;
  total: number;
  Critical: number;
  Major: number;
  Minor: number;
}

export interface IDefectsByStageResult {
  totalDefects: number;
  stages: IStageDefectItem[];
}

export interface IContractorPerformanceItem {
  contractorName: string;
  userId: string | null;
  total: number;
  open: number;
  inprogress: number;
  rectified: number;
  closed: number;
  overdue: number;
  avgResolutionDays: number | null;
  performance: "Good" | "Fair" | "Poor";
}

export interface IContractorPerformanceResult {
  contractors: IContractorPerformanceItem[];
}

export interface IGovtCodeDefectRef {
  _id: string;
  defectNo: string;
  severity: DefectSeverity;
  description: string | null;
}

export interface IGovtCodeMatrixItem {
  govtCode: string;
  total: number;
  Critical: number;
  Major: number;
  Minor: number;
  defects: IGovtCodeDefectRef[];
}

export interface IGovtCodeMatrixResult {
  codes: IGovtCodeMatrixItem[];
  untaggedCount: number;
}

export interface IWeeklyTrendBucket {
  weekLabel: string;
  raised: number;
  closed: number;
  inprogress: number;
}

export interface IDailyCalendarBucket {
  date: string;
  raised: number;
  closed: number;
}

export interface IDefectTimelineTrendResult {
  month: string;
  weeklyTrend: IWeeklyTrendBucket[];
  dailyActivity: IDailyCalendarBucket[];
}

export interface IResolutionBucket {
  label: string;
  count: number;
  percentage: number;
}

export interface IResolutionBySeverity {
  severity: DefectSeverity;
  avgDays: number;
  count: number;
}

export interface IResolutionDistributionResult {
  resolvedCount: number;
  avgDays: number;
  targetDays: number;
  buckets: IResolutionBucket[];
  bySeverity: IResolutionBySeverity[];
}

export interface IPhotoComplianceMetric {
  count: number;
  total: number;
  percentage: number;
}

export interface IPhotoComplianceResult {
  totalDefects: number;
  compliantCount: number;
  compliancePercentage: number;
  metrics: {
    beforeUploaded: IPhotoComplianceMetric;
    afterOnClosed: IPhotoComplianceMetric;
    govtCodeTagged: IPhotoComplianceMetric;
    multiPhoto: IPhotoComplianceMetric;
  };
  missingGovtCodeDefectNos: string[];
}

export interface IRiskRegisterItem {
  _id: string;
  defectNo: string;
  description: string | null;
  severity: DefectSeverity;
  status: DefectStatus;
  assignedToName: string | null;
  dueDate: string | Date;
  daysOverdue: number;
}

export interface IOverdueRiskResult {
  overdueCount: number;
  dueSoonCount: number;
  overdue: IRiskRegisterItem[];
  dueSoon: IRiskRegisterItem[];
  underControl: IRiskRegisterItem[];
}

export interface IDefectHealthSummaryResult {
  grade: "A" | "B" | "C" | "D+" | "F";
  closeRate: number;
  targetCloseRate: number;
  criticalOpenCount: number;
  overdueCount: number;
  photoCompliancePercentage: number;
}

// ============================================================================
// Roles & Query Keys
// ============================================================================

const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];

export const defectAnalyticsKeys = {
  all: ["defectAnalytics"] as const,
  kpiSummary: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "kpiSummary", organizationId, projectId, stage ?? "all"] as const,
  statusFunnel: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "statusFunnel", organizationId, projectId, stage ?? "all"] as const,
  severityBreakdown: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "severityBreakdown", organizationId, projectId, stage ?? "all"] as const,
  stageAnalysis: (organizationId?: string, projectId?: string) =>
    [...defectAnalyticsKeys.all, "stageAnalysis", organizationId, projectId] as const,
  contractorPerformance: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "contractorPerformance", organizationId, projectId, stage ?? "all"] as const,
  govtCodeMatrix: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "govtCodeMatrix", organizationId, projectId, stage ?? "all"] as const,
  timelineTrend: (organizationId?: string, projectId?: string, stage?: string, month?: string) =>
    [...defectAnalyticsKeys.all, "timelineTrend", organizationId, projectId, stage ?? "all", month ?? "current"] as const,
  resolutionDistribution: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "resolutionDistribution", organizationId, projectId, stage ?? "all"] as const,
  photoCompliance: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "photoCompliance", organizationId, projectId, stage ?? "all"] as const,
  overdueRisk: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "overdueRisk", organizationId, projectId, stage ?? "all"] as const,
  healthSummary: (organizationId?: string, projectId?: string, stage?: string) =>
    [...defectAnalyticsKeys.all, "healthSummary", organizationId, projectId, stage ?? "all"] as const,
};

// ============================================================================
// Shared Fetcher Helper
// ============================================================================

function buildAnalyticsUrl(
  organizationId: string,
  projectId: string,
  endpoint: string,
  queryParams?: Record<string, string | undefined>
): string {
  const searchParams = new URLSearchParams();
  if (queryParams) {
    for (const [key, val] of Object.entries(queryParams)) {
      if (val && val.trim() && val.trim().toLowerCase() !== "all") {
        searchParams.set(key, val.trim());
      }
    }
  }
  const qs = searchParams.toString();
  return `/api/defect-analytics/v1/${organizationId}/${projectId}/${endpoint}${qs ? `?${qs}` : ""}`;
}

async function fetchDefectAnalytics<T>(
  currentRole: UserRole,
  organizationId: string | undefined,
  projectId: string | undefined,
  endpoint: string,
  queryParams?: Record<string, string | undefined>
): Promise<T> {
  try {
    checkPermission(currentRole, READ_ROLES);
    if (!organizationId) throw new Error("Organization ID is missing");
    if (!projectId) throw new Error("Project ID is missing");

    const url = buildAnalyticsUrl(organizationId, projectId, endpoint, queryParams);
    const { data } = await Api.get<BaseApiResponse<T>>(url);

    if (data.ok) return data.data;
    throw new Error(data.message || "Failed to load defect analytics");
  } catch (error: any) {
    const errorMessage =
      error.response?.data?.message || error.message || "An unexpected error occurred";
    throw new Error(errorMessage, { cause: error });
  }
}

// ============================================================================
// Analytics Hooks (1:1 with defectAnalytics.routes.ts)
// ============================================================================

export const useGetDefectKpiSummary = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.kpiSummary(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IDefectKpiSummaryResult>(
        currentRole,
        organizationId,
        projectId,
        "kpi-summary",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetDefectStatusFunnel = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.statusFunnel(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IDefectStatusFunnelResult>(
        currentRole,
        organizationId,
        projectId,
        "status-funnel",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetDefectSeverityBreakdown = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.severityBreakdown(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IDefectSeverityBreakdownResult>(
        currentRole,
        organizationId,
        projectId,
        "severity-breakdown",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetDefectsByStage = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.stageAnalysis(organizationId, projectId),
    queryFn: () =>
      fetchDefectAnalytics<IDefectsByStageResult>(
        currentRole,
        organizationId,
        projectId,
        "stage-analysis"
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetContractorPerformance = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.contractorPerformance(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IContractorPerformanceResult>(
        currentRole,
        organizationId,
        projectId,
        "contractor-performance",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetGovtCodeMatrix = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.govtCodeMatrix(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IGovtCodeMatrixResult>(
        currentRole,
        organizationId,
        projectId,
        "govt-code-matrix",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetDefectTimelineTrend = (projectId?: string, stage?: string, month?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.timelineTrend(organizationId, projectId, stage, month),
    queryFn: () =>
      fetchDefectAnalytics<IDefectTimelineTrendResult>(
        currentRole,
        organizationId,
        projectId,
        "timeline-trend",
        { stage, month }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetResolutionDistribution = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.resolutionDistribution(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IResolutionDistributionResult>(
        currentRole,
        organizationId,
        projectId,
        "resolution-distribution",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetPhotoCompliance = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.photoCompliance(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IPhotoComplianceResult>(
        currentRole,
        organizationId,
        projectId,
        "photo-compliance",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetOverdueRiskRegister = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.overdueRisk(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IOverdueRiskResult>(
        currentRole,
        organizationId,
        projectId,
        "overdue-risk",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

export const useGetDefectHealthSummary = (projectId?: string, stage?: string) => {
  const { currentRole, organizationId } = useAuthData();
  return useQuery({
    queryKey: defectAnalyticsKeys.healthSummary(organizationId, projectId, stage),
    queryFn: () =>
      fetchDefectAnalytics<IDefectHealthSummaryResult>(
        currentRole,
        organizationId,
        projectId,
        "health-summary",
        { stage }
      ),
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

