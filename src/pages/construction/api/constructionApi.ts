import { isAxiosError } from "axios";
import type { AxiosInstance } from "axios";
import type {
  AdapterManifest, AnalysisView, CivilMindProjectsView, CivilMindRatesView, ApiErrorBody, ApiSuccessBody, ConstructionInput, DesignForSave, DesignView, ExportedFile, ExtensionBayView, PriceInputs, RegistryEntryView, RulePackSummary, RuleWatchView, AiRenderCreated, AiRenderStatusView, AiRenderView, ScheduleOptionsView, ScheduleView, SiteProgressDraft, SiteProgressEntryView, SiteProgressView,
} from "../types/construction.types";
import type { CapabilityId } from "../types/constructionEnums";

/** Base path of the construction routes. TODO (check imports only): match where ConstructionRoutes is mounted. */
export const CONSTRUCTION_API_BASE_PATH = "/api/construction";

export class ConstructionApiError extends Error {
  readonly statusCode: number;
  readonly validationErrors: string[];
  constructor(message: string, statusCode: number, validationErrors: string[]) {
    super(message);
    this.name = "ConstructionApiError";
    this.statusCode = statusCode;
    this.validationErrors = validationErrors;
  }
}

const isErrorBody = (candidate: unknown): candidate is ApiErrorBody => typeof candidate === "object" && candidate !== null && (candidate as { ok?: unknown }).ok === false;

const call = async <Data,>(request: Promise<{ data: ApiSuccessBody<Data> }>, fallbackMessage: string): Promise<Data> => {
  try {
    return (await request).data.data;
  } catch (error) {
    if (isAxiosError(error)) {
      const body: unknown = error.response?.data;
      if (isErrorBody(body)) throw new ConstructionApiError(body.errors && body.errors.length > 1 ? `${body.message} (+${body.errors.length - 1} more)` : (body.errors?.[0] ?? body.message), error.response?.status ?? 0, body.errors ?? []);
      throw new ConstructionApiError(error.message || fallbackMessage, error.response?.status ?? 0, []);
    }
    throw error;
  }
};

const base = (organizationId: string) => `${CONSTRUCTION_API_BASE_PATH}/${encodeURIComponent(organizationId)}`;

export const civilMindRatesRequest = (api: AxiosInstance, organizationId: string) => call<CivilMindRatesView>(api.get(`${base(organizationId)}/civilmind/rates`), "Could not load the CivilMind rates");
export const civilMindProjectsRequest = (api: AxiosInstance, organizationId: string) => call<CivilMindProjectsView>(api.get(`${base(organizationId)}/civilmind/projects`), "Could not load the CivilMind projects");
export const listRulePacksRequest = (api: AxiosInstance, organizationId: string) => call<RulePackSummary[]>(api.get(`${base(organizationId)}/rule-packs`), "Could not load the rule packs");
export const analyseRequest = (api: AxiosInstance, organizationId: string, input: ConstructionInput, prices: PriceInputs | null) => call<AnalysisView>(api.post(`${base(organizationId)}/analyse`, { input, prices }), "Could not check the design");
export const exportDraftRequest = (api: AxiosInstance, organizationId: string, kind: "ifc" | "dxf" | "civilmind", input: ConstructionInput, name: string) => call<ExportedFile>(api.post(`${base(organizationId)}/export/${kind}`, { input, name }), "Could not make the file");
export const listDesignsRequest = (api: AxiosInstance, organizationId: string) => call<DesignView[]>(api.get(`${base(organizationId)}/designs`), "Could not load the designs");
export const getDesignRequest = (api: AxiosInstance, organizationId: string, designId: string) => call<DesignView>(api.get(`${base(organizationId)}/designs/${designId}`), "Could not load the design");
export const createDesignRequest = (api: AxiosInstance, organizationId: string, design: DesignForSave) => call<DesignView>(api.post(`${base(organizationId)}/designs`, design), "Could not save the design");
export const updateDesignRequest = (api: AxiosInstance, organizationId: string, designId: string, design: DesignForSave) => call<DesignView>(api.put(`${base(organizationId)}/designs/${designId}`, design), "Could not save the design");
export const deleteDesignRequest = (api: AxiosInstance, organizationId: string, designId: string) => call<{ designId: string }>(api.delete(`${base(organizationId)}/designs/${designId}`), "Could not remove the design");
export const signOffRequest = (api: AxiosInstance, organizationId: string, designId: string, signOff: { engineerName: string; registrationNumber: string; registrationBody: string }) => call<DesignView>(api.post(`${base(organizationId)}/designs/${designId}/sign-off`, { ...signOff, statementAccepted: true }), "Could not record the sign-off");
export const clearSignOffRequest = (api: AxiosInstance, organizationId: string, designId: string) => call<DesignView>(api.delete(`${base(organizationId)}/designs/${designId}/sign-off`), "Could not clear the sign-off");

export const scheduleRequest = (api: AxiosInstance, organizationId: string, input: ConstructionInput, prices: PriceInputs | null, options: ScheduleOptionsView) => call<{ designHash: string; schedule: ScheduleView }>(api.post(`${base(organizationId)}/schedule`, { input, prices, options }), "Could not estimate the labour and time");
export const siteProgressRequest = (api: AxiosInstance, organizationId: string) => call<SiteProgressView>(api.get(`${base(organizationId)}/site-progress`), "Could not load the site progress");
export const addSiteProgressRequest = (api: AxiosInstance, organizationId: string, draft: SiteProgressDraft) => call<SiteProgressEntryView>(api.post(`${base(organizationId)}/site-progress`, draft), "Could not record the entry");
export const deleteSiteProgressRequest = (api: AxiosInstance, organizationId: string, entryId: string) => call<{ entryId: string }>(api.delete(`${base(organizationId)}/site-progress/${entryId}`), "Could not remove the entry");
export const aiRenderStatusRequest = (api: AxiosInstance, organizationId: string) => call<AiRenderStatusView>(api.get(`${base(organizationId)}/ai-render/status`), "Could not load the AI render status");
export const listAiRendersRequest = (api: AxiosInstance, organizationId: string, designId: string) => call<AiRenderView[]>(api.get(`${base(organizationId)}/designs/${designId}/ai-renders`), "Could not load the AI renders");
/** An AI render can take a minute or two, so this call waits longer than the others. */
export const createAiRenderRequest = (api: AxiosInstance, organizationId: string, designId: string, payload: { guideImage: string; prompt: string; view: string }) => call<AiRenderCreated>(api.post(`${base(organizationId)}/designs/${designId}/ai-renders`, payload, { timeout: 170_000 }), "Could not make the AI render");
export const getAiRenderRequest = (api: AxiosInstance, organizationId: string, renderId: string) => call<AiRenderView>(api.get(`${base(organizationId)}/ai-renders/${renderId}`), "Could not load the AI render");
export const deleteAiRenderRequest = (api: AxiosInstance, organizationId: string, renderId: string) => call<{ renderId: string }>(api.delete(`${base(organizationId)}/ai-renders/${renderId}`), "Could not remove the AI render");

export const ruleWatchRequest = (api: AxiosInstance, organizationId: string) => call<RuleWatchView>(api.get(`${base(organizationId)}/rule-watch`), "Could not load the rule watch");
export const checkRuleWatchRequest = (api: AxiosInstance, organizationId: string, sourceId: string | null) => call<RuleWatchView>(api.post(`${base(organizationId)}/rule-watch/check`, { sourceId }), "Could not check the pages");
export const reviewRuleWatchRequest = (api: AxiosInstance, organizationId: string, changeId: string, note: string) => call<RuleWatchView>(api.post(`${base(organizationId)}/rule-watch/changes/${changeId}/review`, { note }), "Could not mark the change");

export const listExtensionsRequest = (api: AxiosInstance, organizationId: string) => call<ExtensionBayView>(api.get(`${base(organizationId)}/extensions`), "Could not load the extension bay");
export const proposeExtensionRequest = (api: AxiosInstance, organizationId: string, manifest: Omit<AdapterManifest, "permissions"> & { permissions: string[] }) => call<RegistryEntryView>(api.post(`${base(organizationId)}/extensions`, manifest), "Could not add the tool");
export const promoteExtensionRequest = (api: AxiosInstance, organizationId: string, adapterId: string) => call<{ moved: boolean; entry: RegistryEntryView }>(api.post(`${base(organizationId)}/extensions/${encodeURIComponent(adapterId)}/promote`, {}), "Could not run the gates");
export const attestExtensionRequest = (api: AxiosInstance, organizationId: string, adapterId: string, attestation: { engineerName: string; registrationNumber: string; statement: string }) => call<RegistryEntryView>(api.post(`${base(organizationId)}/extensions/${encodeURIComponent(adapterId)}/attest`, attestation), "Could not record the attestation");
export const rejectExtensionRequest = (api: AxiosInstance, organizationId: string, adapterId: string, reason: string) => call<RegistryEntryView>(api.post(`${base(organizationId)}/extensions/${encodeURIComponent(adapterId)}/reject`, { reason }), "Could not reject the tool");
export const rollbackExtensionRequest = (api: AxiosInstance, organizationId: string, capabilityId: CapabilityId) => call<{ restored: RegistryEntryView; retired: RegistryEntryView }>(api.post(`${base(organizationId)}/extensions/rollback`, { capabilityId }), "Could not roll back");
export const deleteExtensionRequest = (api: AxiosInstance, organizationId: string, adapterId: string) => call<{ adapterId: string }>(api.delete(`${base(organizationId)}/extensions/${encodeURIComponent(adapterId)}`), "Could not remove the tool");
