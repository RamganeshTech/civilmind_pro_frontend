import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
// import { getApiForRole, useGetRole } from "../integration/crmAdapters";
import {
  analyseRequest, civilMindProjectsRequest, civilMindRatesRequest, attestExtensionRequest, clearSignOffRequest, createDesignRequest, deleteDesignRequest, deleteExtensionRequest, exportDraftRequest, getDesignRequest, listDesignsRequest,
  aiRenderStatusRequest, scheduleRequest, siteProgressRequest, addSiteProgressRequest, deleteSiteProgressRequest, checkRuleWatchRequest, createAiRenderRequest, deleteAiRenderRequest, getAiRenderRequest, listAiRendersRequest, listExtensionsRequest, promoteExtensionRequest, reviewRuleWatchRequest, ruleWatchRequest, proposeExtensionRequest, rejectExtensionRequest, rollbackExtensionRequest, signOffRequest, updateDesignRequest,
} from "../api/constructionApi";
import type { ConstructionApiError } from "../api/constructionApi";
import type { AnalysisView, CivilMindProjectsView, CivilMindRatesView, ConstructionInput, DesignForSave, DesignView, ExportedFile, ExtensionBayView, PriceInputs, RegistryEntryView, RuleWatchView, ScheduleOptionsView, ScheduleView, SiteProgressDraft, SiteProgressEntryView, SiteProgressView, AiRenderCreated, AiRenderStatusView, AiRenderView } from "../types/construction.types";
import type { CapabilityId } from "../types/constructionEnums";
import { useAuthData } from "../../../hooks/useAuthData";
import { Api } from "../../../lib/api";

export const constructionKeys = {
  all: (organizationId: string) => ["construction", organizationId] as const,
  designs: (organizationId: string) => ["construction", organizationId, "designs"] as const,
  design: (organizationId: string, designId: string) => ["construction", organizationId, "design", designId] as const,
  analysis: (organizationId: string, input: ConstructionInput, prices: PriceInputs | null) => ["construction", organizationId, "analysis", input, prices] as const,
  extensions: (organizationId: string) => ["construction", organizationId, "extensions"] as const,
  ruleWatch: (organizationId: string) => ["construction", organizationId, "rule-watch"] as const,
  siteProgress: (organizationId: string) => ["construction", organizationId, "site-progress"] as const,
  aiStatus: (organizationId: string) => ["construction", organizationId, "ai-status"] as const,
  aiRenders: (organizationId: string, designId: string) => ["construction", organizationId, "ai-renders", designId] as const,
};

export const useConstructionApiClient = (): AxiosInstance | null => {
  // const { role } = useGetRole();
    const { currentRole:role } = useAuthData();
  
  if (!role) return null;
  // return getApiForRole(role) ?? null;
  return Api
};
const requireApi = (api: AxiosInstance | null): AxiosInstance => {
  if (!api) throw new Error("You do not have access to the Building Studio");
  return api;
};

export const useDesigns = (organizationId: string) => {
  const api = useConstructionApiClient();
  return useQuery<DesignView[], ConstructionApiError>({ queryKey: constructionKeys.designs(organizationId), queryFn: () => listDesignsRequest(requireApi(api), organizationId), enabled: Boolean(api && organizationId) });
};
export const useDesign = (organizationId: string, designId: string | null) => {
  const api = useConstructionApiClient();
  return useQuery<DesignView, ConstructionApiError>({ queryKey: constructionKeys.design(organizationId, designId ?? ""), queryFn: () => getDesignRequest(requireApi(api), organizationId, designId ?? ""), enabled: Boolean(api && organizationId && designId) });
};

/** Rates from CivilMind (which of the 42 keys it prices, which still use sample figures). Refreshed every 5 minutes. */
export const useCivilMindRates = (organizationId: string) => {
  const api = useConstructionApiClient();
  return useQuery<CivilMindRatesView, ConstructionApiError>({ queryKey: ["construction", organizationId, "civilmind-rates"], queryFn: () => civilMindRatesRequest(requireApi(api), organizationId), enabled: Boolean(api && organizationId), staleTime: 300_000, retry: false });
};
export const useCivilMindProjects = (organizationId: string) => {
  const api = useConstructionApiClient();
  return useQuery<CivilMindProjectsView, ConstructionApiError>({ queryKey: ["construction", organizationId, "civilmind-projects"], queryFn: () => civilMindProjectsRequest(requireApi(api), organizationId), enabled: Boolean(api && organizationId), staleTime: 300_000, retry: false });
};

/** The live check: runs again (after a short wait) every time the design or the prices change. */
export const useAnalysis = (organizationId: string, input: ConstructionInput, prices: PriceInputs | null) => {
  const api = useConstructionApiClient();
  return useQuery<AnalysisView, ConstructionApiError>({
    queryKey: constructionKeys.analysis(organizationId, input, prices),
    queryFn: () => analyseRequest(requireApi(api), organizationId, input, prices),
    enabled: Boolean(api && organizationId),
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 60_000,
  });
};

const useRefresh = (organizationId: string) => {
  const queryClient = useQueryClient();
  return () => void queryClient.invalidateQueries({ queryKey: constructionKeys.all(organizationId), refetchType: "all" });
};

export const useSaveDesign = (organizationId: string) => {
  const api = useConstructionApiClient();
  const refresh = useRefresh(organizationId);
  return useMutation<DesignView, ConstructionApiError, { designId: string | null; design: DesignForSave }>({
    mutationFn: ({ designId, design }) => (designId ? updateDesignRequest(requireApi(api), organizationId, designId, design) : createDesignRequest(requireApi(api), organizationId, design)),
    onSuccess: refresh,
  });
};
export const useDeleteDesign = (organizationId: string) => {
  const api = useConstructionApiClient();
  const refresh = useRefresh(organizationId);
  return useMutation<{ designId: string }, ConstructionApiError, string>({ mutationFn: (designId) => deleteDesignRequest(requireApi(api), organizationId, designId), onSuccess: refresh });
};
export const useSignOff = (organizationId: string) => {
  const api = useConstructionApiClient();
  const refresh = useRefresh(organizationId);
  return useMutation<DesignView, ConstructionApiError, { designId: string; signOff: { engineerName: string; registrationNumber: string; registrationBody: string } }>({
    mutationFn: ({ designId, signOff }) => signOffRequest(requireApi(api), organizationId, designId, signOff), onSuccess: refresh,
  });
};
export const useClearSignOff = (organizationId: string) => {
  const api = useConstructionApiClient();
  const refresh = useRefresh(organizationId);
  return useMutation<DesignView, ConstructionApiError, string>({ mutationFn: (designId) => clearSignOffRequest(requireApi(api), organizationId, designId), onSuccess: refresh });
};
export const useExportDraft = (organizationId: string) => {
  const api = useConstructionApiClient();
  return useMutation<ExportedFile, ConstructionApiError, { kind: "ifc" | "dxf" | "civilmind"; input: ConstructionInput; name: string }>({ mutationFn: ({ kind, input, name }) => exportDraftRequest(requireApi(api), organizationId, kind, input, name) });
};

export const useExtensions = (organizationId: string) => {
  const api = useConstructionApiClient();
  return useQuery<ExtensionBayView, ConstructionApiError>({ queryKey: constructionKeys.extensions(organizationId), queryFn: () => listExtensionsRequest(requireApi(api), organizationId), enabled: Boolean(api && organizationId) });
};
export const useExtensionActions = (organizationId: string) => {
  const api = useConstructionApiClient();
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: constructionKeys.extensions(organizationId), refetchType: "all" });
    void queryClient.invalidateQueries({ queryKey: [...constructionKeys.all(organizationId), "analysis"], refetchType: "all" });
  };
  return {
    propose: useMutation<RegistryEntryView, ConstructionApiError, Parameters<typeof proposeExtensionRequest>[2]>({ mutationFn: (manifest) => proposeExtensionRequest(requireApi(api), organizationId, manifest), onSuccess: refresh }),
    promote: useMutation<{ moved: boolean; entry: RegistryEntryView }, ConstructionApiError, string>({ mutationFn: (adapterId) => promoteExtensionRequest(requireApi(api), organizationId, adapterId), onSuccess: refresh }),
    attest: useMutation<RegistryEntryView, ConstructionApiError, { adapterId: string; engineerName: string; registrationNumber: string; statement: string }>({ mutationFn: ({ adapterId, ...attestation }) => attestExtensionRequest(requireApi(api), organizationId, adapterId, attestation), onSuccess: refresh }),
    reject: useMutation<RegistryEntryView, ConstructionApiError, { adapterId: string; reason: string }>({ mutationFn: ({ adapterId, reason }) => rejectExtensionRequest(requireApi(api), organizationId, adapterId, reason), onSuccess: refresh }),
    rollback: useMutation<{ restored: RegistryEntryView; retired: RegistryEntryView }, ConstructionApiError, CapabilityId>({ mutationFn: (capabilityId) => rollbackExtensionRequest(requireApi(api), organizationId, capabilityId), onSuccess: refresh }),
    remove: useMutation<{ adapterId: string }, ConstructionApiError, string>({ mutationFn: (adapterId) => deleteExtensionRequest(requireApi(api), organizationId, adapterId), onSuccess: refresh }),
  };
};

export const useRuleWatch = (organizationId: string) => {
  const api = useConstructionApiClient();
  return useQuery<RuleWatchView, ConstructionApiError>({ queryKey: constructionKeys.ruleWatch(organizationId), queryFn: () => ruleWatchRequest(requireApi(api), organizationId), enabled: Boolean(api && organizationId) });
};
export const useRuleWatchActions = (organizationId: string) => {
  const api = useConstructionApiClient();
  const queryClient = useQueryClient();
  const store = (view: RuleWatchView) => { queryClient.setQueryData(constructionKeys.ruleWatch(organizationId), view); };
  return {
    check: useMutation<RuleWatchView, ConstructionApiError, string | null>({ mutationFn: (sourceId) => checkRuleWatchRequest(requireApi(api), organizationId, sourceId), onSuccess: store }),
    review: useMutation<RuleWatchView, ConstructionApiError, { changeId: string; note: string }>({ mutationFn: ({ changeId, note }) => reviewRuleWatchRequest(requireApi(api), organizationId, changeId, note), onSuccess: store }),
  };
};

export const useAiRenderStatus = (organizationId: string) => {
  const api = useConstructionApiClient();
  return useQuery<AiRenderStatusView, ConstructionApiError>({ queryKey: constructionKeys.aiStatus(organizationId), queryFn: () => aiRenderStatusRequest(requireApi(api), organizationId), enabled: Boolean(api && organizationId) });
};
export const useAiRenders = (organizationId: string, designId: string | null) => {
  const api = useConstructionApiClient();
  return useQuery<AiRenderView[], ConstructionApiError>({ queryKey: constructionKeys.aiRenders(organizationId, designId ?? "none"), queryFn: () => listAiRendersRequest(requireApi(api), organizationId, designId ?? ""), enabled: Boolean(api && organizationId && designId) });
};
export const useAiRenderActions = (organizationId: string, designId: string | null) => {
  const api = useConstructionApiClient();
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: constructionKeys.aiRenders(organizationId, designId ?? "none"), refetchType: "all" });
    void queryClient.invalidateQueries({ queryKey: constructionKeys.aiStatus(organizationId), refetchType: "all" });
  };
  return {
    create: useMutation<AiRenderCreated, ConstructionApiError, { guideImage: string; prompt: string; view: string }>({ mutationFn: (payload) => createAiRenderRequest(requireApi(api), organizationId, designId ?? "", payload), onSuccess: refresh, onError: refresh }),
    open: useMutation<AiRenderView, ConstructionApiError, string>({ mutationFn: (renderId) => getAiRenderRequest(requireApi(api), organizationId, renderId) }),
    remove: useMutation<{ renderId: string }, ConstructionApiError, string>({ mutationFn: (renderId) => deleteAiRenderRequest(requireApi(api), organizationId, renderId), onSuccess: refresh }),
  };
};

/** Labour and time estimate for the design on screen. Runs only while its tab is open. */
export const useScheduleEstimate = (organizationId: string, input: ConstructionInput, prices: PriceInputs | null, options: ScheduleOptionsView, isActive: boolean) => {
  const api = useConstructionApiClient();
  return useQuery<{ designHash: string; schedule: ScheduleView }, ConstructionApiError>({
    queryKey: ["construction", organizationId, "schedule", input, prices, options] as const,
    queryFn: () => scheduleRequest(requireApi(api), organizationId, input, prices, options),
    enabled: Boolean(api && organizationId && isActive),
    placeholderData: keepPreviousData, retry: false, staleTime: 60_000,
  });
};

export const useSiteProgress = (organizationId: string) => {
  const api = useConstructionApiClient();
  return useQuery<SiteProgressView, ConstructionApiError>({ queryKey: constructionKeys.siteProgress(organizationId), queryFn: () => siteProgressRequest(requireApi(api), organizationId), enabled: Boolean(api && organizationId) });
};
export const useSiteProgressActions = (organizationId: string) => {
  const api = useConstructionApiClient();
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: constructionKeys.siteProgress(organizationId), refetchType: "all" });
    void queryClient.invalidateQueries({ queryKey: ["construction", organizationId, "schedule"], refetchType: "all" });
  };
  return {
    add: useMutation<SiteProgressEntryView, ConstructionApiError, SiteProgressDraft>({ mutationFn: (draft) => addSiteProgressRequest(requireApi(api), organizationId, draft), onSuccess: refresh }),
    remove: useMutation<{ entryId: string }, ConstructionApiError, string>({ mutationFn: (entryId) => deleteSiteProgressRequest(requireApi(api), organizationId, entryId), onSuccess: refresh }),
  };
};
