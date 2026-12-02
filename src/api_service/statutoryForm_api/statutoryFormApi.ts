import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthData } from "../../hooks/useAuthData"; // Adjust to your auth hook path
import { Api } from "../../lib/api";
import { checkPermission } from "../../utils/utils";
import type { UserRole } from "../../features/slices/authSlice";

// ============================================================================
// Core Enums & Literals
// ============================================================================

export type StatutoryFormApplicability = "REQUIRED" | "NA" | "PENDING";
export type StatutoryFormStatus = "DRAFT" | "COMPLETE" | "NA";

// ============================================================================
// Nested Models
// ============================================================================

export interface IFormSignOff {
  actorId: {
    _id: string;
    userName: string;
  } | string;
  actorName: string;
  actorRole: string;
  actorReg: string;
  signedAt: string | Date;
}

export interface IStatutoryFormEvidence {
  _id: string;
  proof?: {
    type: "image" | "pdf" | "video" | "other" | string;
    key?: string;
    url?: string;
    originalName?: string;
    uploadedAt?: string;
  };
}


export interface IStatutoryFormUserRef {
  _id: string;
  userName: string;
}

// ============================================================================
// Main Document
// ============================================================================

export interface IStatutoryForm {
  _id: string;
  organizationId: string;
  projectId: string;
  formId: string;
  gateId: string;
  source: string;

  applicability: StatutoryFormApplicability;
  naReason: string | null;
  status: StatutoryFormStatus;
  evidenceIds: (IStatutoryFormEvidence | string)[];
  signOff: IFormSignOff | null;
  createdBy: IStatutoryFormUserRef | string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IStatutoryFormConfig {
  formId: string;
  gateId: string;
  title: string;
}

// ============================================================================
// Query & Mutation Payloads
// ============================================================================

export interface IGetStatutoryFormsParams {
  gateId?: string;
}

export interface IUpdateStatutoryFormDraftInput {
  applicability?: StatutoryFormApplicability;
  naReason?: string;
}

export interface ISignStatutoryFormInput {
  role: string;
  registrationNumber: string;
}

// ============================================================================
// API Response Wrappers
// ============================================================================

export interface BaseApiResponse<T> {
  ok: boolean;
  message?: string;
  data: T;
}

export interface IStatutoryFormsListResponse {
  forms: IStatutoryForm[];
}

export interface IStatutoryFormDetailResponse {
  form: IStatutoryForm;
}

// ============================================================================
// Roles Configuration
// ============================================================================

const READ_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];
const WRITE_ROLES: UserRole[] = ["owner", "admin", "cto", "staff"];

// ============================================================================
// Query Keys Factory
// ============================================================================

export const statutoryFormKeys = {
  all: ["statutoryForms"] as const,
  lists: () => [...statutoryFormKeys.all, "list"] as const,
  list: (organizationId?: string, projectId?: string, params?: IGetStatutoryFormsParams) =>
    [...statutoryFormKeys.lists(), organizationId, projectId, params] as const,
  details: () => [...statutoryFormKeys.all, "detail"] as const,
  detail: (organizationId?: string, projectId?: string, formId?: string) =>
    [...statutoryFormKeys.details(), organizationId, projectId, formId] as const,
  byGate: (organizationId: string, projectId?: string, gateId?: string) =>
    ['statutoryForms', organizationId, projectId, 'gate', gateId] as const,
};

// ============================================================================
// 1. Initialize Statutory Forms
// Route: POST /api/statutoryform/v1/:organizationId/:projectId/init
// ============================================================================
export const useInitializeStatutoryForms = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const url = `/api/statutoryform/v1/${organizationId}/${projectId}/init`;
        const { data } = await Api.post<BaseApiResponse<IStatutoryFormsListResponse>>(url, {});

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to initialize statutory forms");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...statutoryFormKeys.lists(), organizationId, projectId],
      });
    },
  });
};

// ============================================================================
// 2. Get Statutory Forms List
// Route: GET /api/statutoryform/v1/:organizationId/:projectId
// ============================================================================
export const useGetStatutoryForms = (
  projectId?: string,
  params?: IGetStatutoryFormsParams
) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: statutoryFormKeys.list(organizationId, projectId, params),
    queryFn: async (): Promise<IStatutoryForm[]> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");

        const queryArgs: Record<string, string> = {};
        if (params?.gateId) queryArgs.gateId = params.gateId;

        const queryString = new URLSearchParams(queryArgs).toString();
        const url = `/api/statutoryform/v1/${organizationId}/${projectId}${queryString ? `?${queryString}` : ""}`;

        const { data } = await Api.get<BaseApiResponse<IStatutoryFormsListResponse>>(url);

        if (data.ok) return data.data.forms;
        throw new Error(data.message || "Failed to fetch statutory forms");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId,
  });
};

// // ============================================================================
// // 3. Get Statutory Form By ID
// // Route: GET /api/statutoryform/v1/:organizationId/:projectId/:formId
// // ============================================================================
// export const useGetStatutoryFormById = (
//   projectId?: string,
//   formId?: string
// ) => {
//   const { currentRole, organizationId } = useAuthData();

//   return useQuery({
//     queryKey: statutoryFormKeys.detail(organizationId, projectId, formId),
//     queryFn: async (): Promise<IStatutoryForm> => {
//       try {
//         checkPermission(currentRole, READ_ROLES);
//         if (!organizationId) throw new Error("Organization ID is missing");
//         if (!projectId) throw new Error("Project ID is missing");
//         if (!formId) throw new Error("Form ID is missing");

//         const url = `/api/statutoryform/v1/${organizationId}/${projectId}/${formId}`;
//         const { data } = await Api.get<BaseApiResponse<IStatutoryFormDetailResponse>>(url);

//         if (data.ok) return data.data.form;
//         throw new Error(data.message || "Failed to fetch statutory form details");
//       } catch (error: any) {
//         const errorMessage =
//           error.response?.data?.message || error.message || "An unexpected error occurred";
//         throw new Error(errorMessage, { cause: error });
//       }
//     },
//     enabled: !!currentRole && !!organizationId && !!projectId && !!formId,
//   });
// };


// ============================================================================
// 3b. Get Statutory Form By ID (v2 — looks up by Mongo _id, not config formId)
// Route: GET /api/statutoryform/v2/:organizationId/:projectId/:recordId
// ============================================================================
export const useGetStatutoryFormByIdV2 = (
  projectId?: string,
  recordId?: string
) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: statutoryFormKeys.detail(organizationId, projectId, recordId),
    queryFn: async (): Promise<IStatutoryForm> => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!recordId) throw new Error("Form record ID is missing");

        const url = `/api/statutoryform/v2/${organizationId}/${projectId}/${recordId}`;
        const { data } = await Api.get<BaseApiResponse<IStatutoryFormDetailResponse>>(url);

        if (data.ok) return data.data.form;
        throw new Error(data.message || "Failed to fetch statutory form details");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!recordId,
  });
};



// ============================================================================
// 4. Update Statutory Form Draft
// Route: PATCH /api/statutoryform/v1/:organizationId/:projectId/:formId
// ============================================================================
export const useUpdateStatutoryFormDraft = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      formId,
      payload,
    }: {
      formId: string;
      payload: IUpdateStatutoryFormDraftInput;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!formId) throw new Error("Form ID is missing");

        const url = `/api/statutoryform/v1/${organizationId}/${projectId}/${formId}`;
        const { data } = await Api.patch<BaseApiResponse<IStatutoryFormDetailResponse>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to update statutory form draft");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
   

    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: [...statutoryFormKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: statutoryFormKeys.detail(organizationId, projectId, data.form._id),
      });
    },

  });
};

// ============================================================================
// 5. Sign Statutory Form
// Route: PATCH /api/statutoryform/v1/:organizationId/:projectId/:formId/sign
// ============================================================================
export const useSignStatutoryForm = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      formId,
      payload,
    }: {
      formId: string;
      payload: ISignStatutoryFormInput;
    }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!formId) throw new Error("Form ID is missing");
        if (!payload.role) throw new Error("Signer role is required");
        if (!payload.registrationNumber) throw new Error("Signer registration number is required");

        const url = `/api/statutoryform/v1/${organizationId}/${projectId}/${formId}/sign`;
        const { data } = await Api.patch<BaseApiResponse<IStatutoryFormDetailResponse>>(url, payload);

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to sign statutory form");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
    // onSuccess: (_, variables) => {
    //   queryClient.invalidateQueries({
    //     queryKey: [...statutoryFormKeys.lists(), organizationId, projectId],
    //   });
    //   queryClient.invalidateQueries({
    //     queryKey: statutoryFormKeys.detail(organizationId, projectId, variables.formId),
    //   });
    // },

    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: [...statutoryFormKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: statutoryFormKeys.detail(organizationId, projectId, data.form._id),
      });
    },

  });
};


// ============================================================================
// 6. Upload Statutory Proofs (multipart, up to 20 files — image/pdf/video)
// Route: PUT /api/statutoryform/v1/:organizationId/:projectId/:formId/proofs
// ============================================================================
export const useUploadStatutoryProofs = (projectId?: string) => {
  const { currentRole, organizationId } = useAuthData();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ formId, files }: { formId: string; files: File[] }) => {
      try {
        checkPermission(currentRole, WRITE_ROLES);
        if (!organizationId) throw new Error("Organization ID is missing");
        if (!projectId) throw new Error("Project ID is missing");
        if (!formId) throw new Error("Form ID is missing");
        if (!files.length) throw new Error("At least one file is required");

        const formData = new FormData();
        files.forEach((f) => formData.append("files", f));

        const url = `/api/statutoryform/v1/${organizationId}/${projectId}/${formId}/proofs`;
        const { data } = await Api.put<BaseApiResponse<IStatutoryFormDetailResponse>>(
          url,
          formData,
          { headers: { "Content-Type": "multipart/form-data" } }
        );

        if (data.ok) return data.data;
        throw new Error(data.message || "Failed to upload proofs");
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || "An unexpected error occurred";
        throw new Error(errorMessage, { cause: error });
      }
    },
   
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: [...statutoryFormKeys.lists(), organizationId, projectId],
      });
      queryClient.invalidateQueries({
        queryKey: statutoryFormKeys.detail(organizationId, projectId, data.form._id),
      });
    },

  });
};


// ============================================================================
// Get Statutory Forms by Gate
// Route: GET /api/statutory-form/v1/:organizationId/:projectId/gate/:gateId
// ============================================================================
export const useGetStatutoryFormsByGate = (projectId?: string, gateId?: string) => {
  const { currentRole, organizationId } = useAuthData();

  return useQuery({
    queryKey: statutoryFormKeys.byGate(organizationId!, projectId, gateId),
    queryFn: async () => {
      try {
        checkPermission(currentRole, READ_ROLES);
        if (!organizationId) throw new Error('Organization ID is missing');
        if (!projectId) throw new Error('Project ID is missing');
        if (!gateId) throw new Error('Gate ID is required');

        const url = `/api/statutoryform/v1/${organizationId}/${projectId}/gate/${gateId}`;
        const { data } = await Api.get<BaseApiResponse<{ forms: IStatutoryForm[] }>>(url);

        if (data.ok) return data.data?.forms ?? [];
        throw new Error(data.message || 'Failed to fetch statutory forms');
      } catch (error: any) {
        const errorMessage =
          error.response?.data?.message || error.message || 'An unexpected error occurred';
        throw new Error(errorMessage, { cause: error });
      }
    },
    enabled: !!currentRole && !!organizationId && !!projectId && !!gateId,
  });
};

