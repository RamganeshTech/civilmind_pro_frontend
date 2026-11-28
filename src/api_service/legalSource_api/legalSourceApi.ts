// import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
// import { useAuthData } from "../../hooks/useAuthData"; // Adjust import to your useAuthData path
// import { checkPermission } from "../../utils/utils";
// import { Api } from "../../lib/api";
// import type { UserRole } from "../../features/slices/authSlice";

// // ============================================================================
// // Types & Interfaces
// // ============================================================================

// export interface ILegalSource {
//   _id: string;
//   organizationId: string;
//   projectId: string;
//   name: string;
//   editionOrRevision?: string;
//   notes?: string;
//   isVerified?: boolean;
//   verifiedBy?: string;
//   verifiedAt?: string;
//   createdBy: string;
//   createdAt: string;
//   updatedAt: string;
// }

// export interface ICreateLegalSourceInput {
//   name: string;
//   editionOrRevision?: string;
//   notes?: string;
// }

// export interface IUpdateLegalSourceInput {
//   name?: string;
//   editionOrRevision?: string;
//   notes?: string;
// }

// export interface BaseApiResponse<T> {
//   ok: boolean;
//   message?: string;
//   data: T;
// }

// // ============================================================================
// // Roles
// // ============================================================================

// const READ_ROLES:UserRole [] = ["owner", "admin", "cto", "staff"];
// const WRITE_ROLES:UserRole [] = ["owner", "admin", "cto", "staff"];

// // ============================================================================
// // Query Keys Factory
// // ============================================================================

// export const legalSourceKeys = {
//   all: ["legalSources"] as const,
//   lists: () => [...legalSourceKeys.all, "list"] as const,
//   list: (organizationId?: string, projectId?: string) =>
//     [...legalSourceKeys.lists(), organizationId, projectId] as const,
//   details: () => [...legalSourceKeys.all, "detail"] as const,
//   detail: (organizationId?: string, projectId?: string, sourceId?: string) =>
//     [...legalSourceKeys.details(), organizationId, projectId, sourceId] as const,
// };

// // ============================================================================
// // 1. Get Legal Sources List
// // Route: GET /api/legalsource/v1/:organizationId/:projectId
// // ============================================================================
// export const useGetLegalSources = (projectId?: string) => {
//   const { currentRole, organizationId } = useAuthData();

//   return useQuery({
//     queryKey: legalSourceKeys.list(organizationId!, projectId),
//     queryFn: async () => {
//       try {
//         checkPermission(currentRole, READ_ROLES);
//         if (!organizationId) throw new Error("Organization ID is missing");
//         if (!projectId) throw new Error("Project ID is missing");

//         const url = `/api/legalsource/v1/${organizationId}/${projectId}`;
//         const { data } = await Api.get<BaseApiResponse<ILegalSource[]>>(url);

//         if (data.ok) return data.data;
//         throw new Error(data.message || "Failed to fetch legal sources");
//       } catch (error: any) {
//         const errorMessage =
//           error.response?.data?.message || error.message || "An unexpected error occurred";
//         throw new Error(errorMessage, { cause: error });
//       }
//     },
//     enabled: !!currentRole && !!organizationId && !!projectId,
//   });
// };

// // ============================================================================
// // 2. Get Legal Source By ID
// // Route: GET /api/legalsource/v1/:organizationId/:projectId/:sourceId
// // ============================================================================
// export const useGetLegalSourceById = (projectId?: string, sourceId?: string) => {
//   const { currentRole, organizationId } = useAuthData();

//   return useQuery({
//     queryKey: legalSourceKeys.detail(organizationId!, projectId, sourceId),
//     queryFn: async () => {
//       try {
//         checkPermission(currentRole, READ_ROLES);
//         if (!organizationId) throw new Error("Organization ID is missing");
//         if (!projectId) throw new Error("Project ID is missing");
//         if (!sourceId) throw new Error("Source ID is missing");

//         const url = `/api/legalsource/v1/${organizationId}/${projectId}/${sourceId}`;
//         const { data } = await Api.get<BaseApiResponse<ILegalSource>>(url);

//         if (data.ok) return data.data;
//         throw new Error(data.message || "Failed to fetch legal source details");
//       } catch (error: any) {
//         const errorMessage =
//           error.response?.data?.message || error.message || "An unexpected error occurred";
//         throw new Error(errorMessage, { cause: error });
//       }
//     },
//     enabled: !!currentRole && !!organizationId && !!projectId && !!sourceId,
//   });
// };

// // ============================================================================
// // 3. Create Legal Source
// // Route: POST /api/legalsource/v1/:organizationId/:projectId
// // ============================================================================
// export const useCreateLegalSource = (projectId?: string) => {
//   const { currentRole, organizationId } = useAuthData();
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: async (payload: ICreateLegalSourceInput) => {
//       try {
//         checkPermission(currentRole, WRITE_ROLES);
//         if (!organizationId) throw new Error("Organization ID is missing");
//         if (!projectId) throw new Error("Project ID is missing");
//         if (!payload.name) throw new Error("Name is required");

//         const url = `/api/legalsource/v1/${organizationId}/${projectId}`;
//         const { data } = await Api.post<BaseApiResponse<ILegalSource>>(url, payload);

//         if (data.ok) return data;
//         throw new Error(data.message || "Failed to create legal source");
//       } catch (error: any) {
//         const errorMessage =
//           error.response?.data?.message || error.message || "An unexpected error occurred";
//         throw new Error(errorMessage, { cause: error });
//       }
//     },
//     onSuccess: () => {
//       queryClient.invalidateQueries({
//         queryKey: legalSourceKeys.list(organizationId!, projectId),
//       });
//     },
//   });
// };

// // ============================================================================
// // 4. Update Legal Source
// // Route: PATCH /api/legalsource/v1/:organizationId/:projectId/:sourceId
// // ============================================================================
// export const useUpdateLegalSource = (projectId?: string) => {
//   const { currentRole, organizationId } = useAuthData();
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: async ({
//       sourceId,
//       payload,
//     }: {
//       sourceId: string;
//       payload: IUpdateLegalSourceInput;
//     }) => {
//       try {
//         checkPermission(currentRole, WRITE_ROLES);
//         if (!organizationId) throw new Error("Organization ID is missing");
//         if (!projectId) throw new Error("Project ID is missing");
//         if (!sourceId) throw new Error("Source ID is missing");

//         const url = `/api/legalsource/v1/${organizationId}/${projectId}/${sourceId}`;
//         const { data } = await Api.patch<BaseApiResponse<ILegalSource>>(url, payload);

//         if (data.ok) return data;
//         throw new Error(data.message || "Failed to update legal source");
//       } catch (error: any) {
//         const errorMessage =
//           error.response?.data?.message || error.message || "An unexpected error occurred";
//         throw new Error(errorMessage, { cause: error });
//       }
//     },
//     onSuccess: (_, variables) => {
//       queryClient.invalidateQueries({
//         queryKey: legalSourceKeys.list(organizationId!, projectId),
//       });
//       queryClient.invalidateQueries({
//         queryKey: legalSourceKeys.detail(organizationId!, projectId, variables.sourceId),
//       });
//     },
//   });
// };

// // ============================================================================
// // 5. Verify Legal Source
// // Route: PATCH /api/legalsource/v1/:organizationId/:projectId/:sourceId/verify
// // ============================================================================
// export const useVerifyLegalSource = (projectId?: string) => {
//   const { currentRole, organizationId } = useAuthData();
//   const queryClient = useQueryClient();

//   return useMutation({
//     mutationFn: async (sourceId: string) => {
//       try {
//         checkPermission(currentRole, WRITE_ROLES);
//         if (!organizationId) throw new Error("Organization ID is missing");
//         if (!projectId) throw new Error("Project ID is missing");
//         if (!sourceId) throw new Error("Source ID is missing");

//         const url = `/api/legalsource/v1/${organizationId}/${projectId}/${sourceId}/verify`;
//         const { data } = await Api.patch<BaseApiResponse<ILegalSource>>(url, {});

//         if (data.ok) return data;
//         throw new Error(data.message || "Failed to verify legal source");
//       } catch (error: any) {
//         const errorMessage =
//           error.response?.data?.message || error.message || "An unexpected error occurred";
//         throw new Error(errorMessage, { cause: error });
//       }
//     },
//     onSuccess: (_, sourceId) => {
//       queryClient.invalidateQueries({
//         queryKey: legalSourceKeys.list(organizationId!, projectId),
//       });
//       queryClient.invalidateQueries({
//         queryKey: legalSourceKeys.detail(organizationId!, projectId, sourceId),
//       });
//     },
//   });
// };




import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust import to your useAuthData path
import { checkPermission } from "../../utils/utils";
import { Api } from "../../lib/api";
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Types & Interfaces
// ============================================================================

export type LegalSourceVerificationStatus = "VERIFIED" | "UNVERIFIED";

export interface ILegalSource {
  _id: string;
  organizationId: string;
  projectId: string;
  name: string;
    regCode: string;

  editionOrRevision?: string | null;
  amendmentOrGazetteReference?: string | null;
  verificationStatus: LegalSourceVerificationStatus;
  verifiedBy?: string | null;
  verifiedAt?: string | null;
  notes?: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ICreateLegalSourceInput {
  name: string;
  regCode: string;
  editionOrRevision?: string;
  amendmentOrGazetteReference?: string;
  notes?: string;
}

export interface IUpdateLegalSourceInput {
  name?: string;
  editionOrRevision?: string;
  amendmentOrGazetteReference?: string;
  notes?: string;
}

export interface BaseApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}

// ============================================================================
// Roles
// ============================================================================

const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];
const WRITE_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];

// ============================================================================
// Query Keys Factory
// ============================================================================

export const legalSourceKeys = {
  all: ["legalSources"] as const,
  lists: () => [...legalSourceKeys.all, "list"] as const,
  list: (organizationId?: string, projectId?: string) =>
    [...legalSourceKeys.lists(), organizationId, projectId] as const,
  details: () => [...legalSourceKeys.all, "detail"] as const,
  detail: (organizationId?: string, projectId?: string, sourceId?: string) =>
    [...legalSourceKeys.details(), organizationId, projectId, sourceId] as const,
};

// ============================================================================
// 1. Get Legal Sources List
// Route: GET /api/legalsource/v1/:organizationId/:projectId
// ============================================================================
export const useGetLegalSources = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: legalSourceKeys.list(organizationId!, projectId),
    queryFn: async (): Promise<ILegalSource[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const url = `/api/legalsource/v1/${organizationId}/${projectId}`;
        const { data } = await Api.get<BaseApiResponse<ILegalSource[]>>(url);

        if (data.ok) return Array.isArray(data.data) ? data.data : [];
        throw new Error(data.message || "Failed to fetch legal sources");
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
// 2. Get Legal Source By ID
// Route: GET /api/legalsource/v1/:organizationId/:projectId/:sourceId
// ============================================================================
export const useGetLegalSourceById = (projectId?: string, sourceId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: legalSourceKeys.detail(organizationId!, projectId, sourceId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!sourceId) throw new Error("Source ID is missing");

        const url = `/api/legalsource/v1/${organizationId}/${projectId}/${sourceId}`;
        const { data } = await Api.get<BaseApiResponse<ILegalSource>>(url);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to fetch legal source details");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!sourceId,
  });
};

// ============================================================================
// 3. Create Legal Source
// Route: POST /api/legalsource/v1/:organizationId/:projectId
// ============================================================================
export const useCreateLegalSource = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: ICreateLegalSourceInput) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!payload.name) throw new Error("Name is required");

        const url = `/api/legalsource/v1/${organizationId}/${projectId}`;
        const { data } = await Api.post<BaseApiResponse<ILegalSource>>(url, payload);

        if (data.ok) return data;
        throw new Error(data.message || "Failed to create legal source");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: legalSourceKeys.list(organizationId!, projectId),
      });
    },
  });
};

// ============================================================================
// 4. Update Legal Source
// Route: PATCH /api/legalsource/v1/:organizationId/:projectId/:sourceId
// ============================================================================
export const useUpdateLegalSource = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      sourceId,
      payload,
    }: {
      sourceId: string;
      payload: IUpdateLegalSourceInput;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!sourceId) throw new Error("Source ID is missing");

        const url = `/api/legalsource/v1/${organizationId}/${projectId}/${sourceId}`;
        const { data } = await Api.patch<BaseApiResponse<ILegalSource>>(url, payload);

        if (data.ok) return data;
        throw new Error(data.message || "Failed to update legal source");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: legalSourceKeys.list(organizationId!, projectId),
      });
      queryClient.invalidateQueries({
        queryKey: legalSourceKeys.detail(organizationId!, projectId, variables.sourceId),
      });
    },
  });
};

// ============================================================================
// 5. Verify Legal Source
// Route: PATCH /api/legalsource/v1/:organizationId/:projectId/:sourceId/verify
// ============================================================================
export const useVerifyLegalSource = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sourceId: string) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!sourceId) throw new Error("Source ID is missing");

        const url = `/api/legalsource/v1/${organizationId}/${projectId}/${sourceId}/verify`;
        const { data } = await Api.patch<BaseApiResponse<ILegalSource>>(url, {});

        if (data.ok) return data;
        throw new Error(data.message || "Failed to verify legal source");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: (_, sourceId) => {
      queryClient.invalidateQueries({
        queryKey: legalSourceKeys.list(organizationId!, projectId),
      });
      queryClient.invalidateQueries({
        queryKey: legalSourceKeys.detail(organizationId!, projectId, sourceId),
      });
    },
  });
};