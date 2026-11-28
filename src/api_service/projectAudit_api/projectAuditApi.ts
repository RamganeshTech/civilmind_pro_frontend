import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust to your auth hook path
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Types
// ============================================================================

export interface IProjectAuditActor {
    actorId: { _id: string; userName: string } | string;
    actorName: string;
    actorRole: string;
}

export interface IProjectAudit {
    _id: string;
    organizationId: string;
    projectId: string;
    actor: IProjectAuditActor;
    type: string;
    message: string;
    meta: Record<string, unknown> | null;
    prevHash: string;
    hash: string;
    createdAt: string;
    updatedAt: string;
}

export interface IGetProjectAuditLogsParams {
    page?: number;
    limit?: number;
}

export interface BaseApiResponse<T> {
    ok: boolean;
    message?: string;
    data: T;
}

export interface IProjectAuditListResponse {
    logs: IProjectAudit[];
    total: number;
    page: number;
    limit: number;
}

export interface IProjectAuditDetailResponse {
    log: IProjectAudit;
}

// ============================================================================
// Roles
// ============================================================================

const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];

// ============================================================================
// Query Keys Factory
// ============================================================================

export const projectAuditKeys = {
    all: ["projectAudit"] as const,
    lists: () => [...projectAuditKeys.all, "list"] as const,
    list: (organizationId?: string, projectId?: string, params?: IGetProjectAuditLogsParams) =>
        [...projectAuditKeys.lists(), organizationId, projectId, params] as const,
    details: () => [...projectAuditKeys.all, "detail"] as const,
    detail: (organizationId?: string, projectId?: string, auditId?: string) =>
        [...projectAuditKeys.details(), organizationId, projectId, auditId] as const,
};

// ============================================================================
// 1. Get Project Audit Logs (paginated)
// Route: GET /api/project-audit/v1/:organizationId/:projectId?page=&limit=
// ============================================================================
export const useGetProjectAuditLogs = (
    projectId?: string,
    params?: IGetProjectAuditLogsParams
) => {
    const { currentRole, organizationId } = useAuthData();

    return useQuery({
        queryKey: projectAuditKeys.list(organizationId, projectId, params),
        queryFn: async (): Promise<IProjectAuditListResponse> => {
            try {
                checkPermission(currentRole, READ_ROLES);
                if (!organizationId) throw new Error("Organization ID is missing");
                if (!projectId) throw new Error("Project ID is missing");

                const queryArgs: Record<string, string> = {};
                if (params?.page) queryArgs.page = String(params.page);
                if (params?.limit) queryArgs.limit = String(params.limit);

                const queryString = new URLSearchParams(queryArgs).toString();
                const url = `/api/project-audit/v1/${organizationId}/${projectId}${queryString ? `?${queryString}` : ""}`;

                const { data } = await Api.get<BaseApiResponse<IProjectAuditListResponse>>(url);

                if (data.ok) return data.data;
                throw new Error(data.message || "Failed to fetch audit logs");
            } catch (error: any) {
                const errorMessage =
                    error.response?.data?.message || error.message || "An unexpected error occurred";
                throw new Error(errorMessage, { cause: error });
            }
        },
        placeholderData: keepPreviousData,
        enabled: !!currentRole && !!organizationId && !!projectId,
    });
};

// ============================================================================
// 2. Get Project Audit Log By ID
// Route: GET /api/project-audit/v1/:organizationId/:projectId/:auditId
// ============================================================================
export const useGetProjectAuditLogById = (projectId?: string, auditId?: string) => {
    const { currentRole, organizationId } = useAuthData();

    return useQuery({
        queryKey: projectAuditKeys.detail(organizationId, projectId, auditId),
        queryFn: async (): Promise<IProjectAudit> => {
            try {
                checkPermission(currentRole, READ_ROLES);
                if (!organizationId) throw new Error("Organization ID is missing");
                if (!projectId) throw new Error("Project ID is missing");
                if (!auditId) throw new Error("Audit ID is missing");

                const url = `/api/project-audit/v1/${organizationId}/${projectId}/${auditId}`;
                const { data } = await Api.get<BaseApiResponse<IProjectAuditDetailResponse>>(url);

                if (data.ok) return data.data.log;
                throw new Error(data.message || "Failed to fetch audit log entry");
            } catch (error: any) {
                const errorMessage =
                    error.response?.data?.message || error.message || "An unexpected error occurred";
                throw new Error(errorMessage, { cause: error });
            }
        },
        enabled: !!currentRole && !!organizationId && !!projectId && !!auditId,
    });
};