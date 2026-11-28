import { FacadeEditor } from "../components/FacadeEditor";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Download, Loader2, Save } from "lucide-react";
import { useAnalysis, useCivilMindProjects, useCivilMindRates, useDesign, useExportDraft, useSaveDesign } from "../hooks/useConstruction";
import { ProjectRatesPanel } from "../components/ProjectRatesPanel";
import type { ConstructionInput } from "../types/construction.types";
import { defaultInput, OVERALL_LABELS } from "../types/constructionLabels";
import { downloadText, formatNumber, formatRupees, notifyError, notifySuccess } from "../utils/format";
import { DesignInputForm } from "../components/DesignInputForm";
import { PlanView } from "../components/PlanView";
import { ElevationView } from "../components/ElevationView";
import { Massing3D } from "../components/Massing3D";
import { RealisticRender } from "../components/RealisticRender";
import { CompliancePanel } from "../components/CompliancePanel";
import { StructurePanel } from "../components/StructurePanel";
import { QuantitiesPanel } from "../components/QuantitiesPanel";
import { TimeEstimatePanel } from "../components/TimeEstimatePanel";
import { SiteProgressPanel } from "../components/SiteProgressPanel";
import { SignOffPanel } from "../components/SignOffPanel";
import { SectionCard, inputClass, primaryButtonClass, secondaryButtonClass } from "../components/constructionControls";
import { useAuthData } from "../../../hooks/useAuthData";

const TABS = [["plan", "Plan"], ["elevation", "Elevation"], ["facade", "Facade studio"], ["model", "3D"], ["render", "Realistic render"], ["rules", "Rule check"], ["structure", "Structure"], ["estimate", "BOQ & estimate"], ["time", "Time & labour"], ["progress", "Site progress"], ["site", "Project & rates"], ["signoff", "Sign-off & export"]] as const;
type TabId = (typeof TABS)[number][0];

/** Editor: the form on the left, the live result on the right. Every change re-runs the check. */
export const DesignEditorPage = () => {
  const { designId = "new" } = useParams();

  // const {organizationId} = useAuthData() 
  const { organizationId } = useAuthData() as { organizationId: string };
  const navigate = useNavigate();
  const isNew = designId === "new";
  const saved = useDesign(organizationId, isNew ? null : designId);
  const save = useSaveDesign(organizationId);
  const exportFile = useExportDraft(organizationId);
  const [name, setName] = useState("Untitled building");
  const [input, setInput] = useState<ConstructionInput>(defaultInput);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>("plan");
  const [loadedId, setLoadedId] = useState<string | null>(null);

  useEffect(() => {
    if (saved.data && loadedId !== saved.data._id) {
      setName(saved.data.name);
      setInput(saved.data.input);
      setProjectId(saved.data.projectId);
      setLoadedId(saved.data._id);
    }
  }, [saved.data, loadedId]);

  const civilMindRates = useCivilMindRates(organizationId);
  const civilMindProjects = useCivilMindProjects(organizationId);
  /** Rates read from CivilMind; keys it does not price yet keep their labelled sample rates in the backend. */
  const prices = civilMindRates.data?.prices ?? null;

  // A short wait after typing so the check does not run on every keystroke.
  const [settled, setSettled] = useState({ input, prices });
  useEffect(() => { const timer = window.setTimeout(() => setSettled({ input, prices }), 350); return () => window.clearTimeout(timer); }, [input, prices]);
  const analysis = useAnalysis(organizationId, settled.input, settled.prices);
  const result = analysis.data;

  const onSave = () => {
    save.mutate({ designId: isNew ? null : designId, design: { name: name.trim() || "Untitled building", input, projectId } }, {
      onSuccess: (design) => { notifySuccess("Saved", design.name); setLoadedId(design._id); if (isNew) navigate(`../${design._id}`, { replace: true, relative: "path" }); },
      onError: (error) => notifyError(error, "Could not save the design"),
    });
  };
  const download = (kind: "ifc" | "dxf" | "civilmind") => exportFile.mutate({ kind, input, name }, { onSuccess: (file) => downloadText(file.fileName, file.mimeType, file.content), onError: (error) => notifyError(error, "Could not make the file") });

  return (
    <div className="mx-auto max-w-[1500px] space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        <Link to=".." relative="path" className={secondaryButtonClass}><ArrowLeft size={15} aria-hidden="true" /> Designs</Link>
        <input aria-label="Design name" className={`${inputClass} max-w-sm font-bold`} value={name} onChange={(event) => setName(event.target.value)} />
        {analysis.isFetching && <Loader2 size={16} className="animate-spin text-indigo-600" aria-label="Checking" />}
        <button type="button" className={`${primaryButtonClass} ml-auto`} onClick={onSave} disabled={save.isPending}><Save size={15} aria-hidden="true" /> Save</button>
      </header>

      {result && (
        <div className="flex flex-wrap gap-2 text-xs">
          {[["Plot", `${formatNumber(result.summary.plotAreaSquareFeet, 0)} sq ft`], ["Building", result.summary.floorsLabel], ["Height", `${result.summary.buildingHeightMetres.toFixed(1)} m`], ["Built-up", `${formatNumber(result.summary.builtUpAreaSquareFeet, 0)} sq ft`], ["FSI", result.summary.floorAreaRatio.toFixed(2)], ["Estimate", formatRupees(result.quantities.total)], ["Verdict", OVERALL_LABELS[result.compliance.overall]]].map(([label, value]) => (
            <span key={label} className="rounded-full border border-gray-200 bg-white px-3 py-1"><b className="text-text-soft">{label}:</b> <span className="font-bold">{value}</span></span>
          ))}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(300px,380px)_minmax(0,1fr)]">
        <DesignInputForm input={input} onChange={setInput} />
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-1" role="tablist" aria-label="Views">
            {TABS.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={`rounded-lg px-3 py-1.5 text-sm font-bold ${tab === id ? "bg-[#0F6E56] text-white" : "bg-white text-gray-700 hover:bg-gray-100"}`}>{label}</button>)}
          </div>
          {analysis.isError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900"><b>This design cannot be checked yet.</b> {analysis.error.message}</div>}
          {result?.providerNotes && result.providerNotes.length > 0 && <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">{result.providerNotes.join(" ")}</div>}
          {tab === "site" ? (
            <ProjectRatesPanel projects={civilMindProjects.data} rates={civilMindRates.data} isLoading={civilMindProjects.isLoading || civilMindRates.isLoading} projectId={projectId} onProjectChange={setProjectId} />
          ) : !result ? (
            <div className="rounded-xl border border-gray-200 bg-white p-6 text-sm text-text-soft">{analysis.isLoading ? "Checking the design…" : "Fix the message above to see the result."}</div>
          ) : tab === "plan" ? <PlanView analysis={result} />
          : tab === "elevation" ? <ElevationView analysis={result} style={input.building.elevationStyle} designName={name} frontFacing={input.plot.frontFacing} />
          : tab === "facade" ? <FacadeEditor analysis={result} input={input} designName={name} organizationId={organizationId} prices={settled.prices} onChange={setInput} />
          : tab === "model" ? <Massing3D analysis={result} />
          : tab === "render" ? <RealisticRender analysis={result} style={input.building.elevationStyle} designName={name} site={{ roadWidthMetres: input.plot.roadWidthMetres, frontFacing: input.plot.frontFacing }} organizationId={organizationId} designId={isNew ? null : designId} />
          : tab === "rules" ? <CompliancePanel report={result.compliance} />
          : tab === "structure" ? <StructurePanel structure={result.structure} />
          : tab === "estimate" ? <QuantitiesPanel quantities={result.quantities} />
          : tab === "time" ? <TimeEstimatePanel organizationId={organizationId} input={settled.input} prices={settled.prices} isActive />
          : tab === "progress" ? <SiteProgressPanel organizationId={organizationId} designId={isNew ? null : designId} lines={result.quantities.lines} />
          : (
            <div className="space-y-3">
              <SectionCard title="Export" subtitle="IFC4 opens in Revit, ArchiCAD, BIMcollab and other BIM viewers. DXF opens in AutoCAD and most CAD tools. Units: millimetres (IFC and DXF).">
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={secondaryButtonClass} disabled={exportFile.isPending} onClick={() => download("ifc")}><Download size={15} aria-hidden="true" /> IFC (BIM model)</button>
                  <button type="button" className={secondaryButtonClass} disabled={exportFile.isPending} onClick={() => download("dxf")}><Download size={15} aria-hidden="true" /> DXF (plans)</button>
                  <button type="button" className={secondaryButtonClass} disabled={exportFile.isPending} onClick={() => download("civilmind")}><Download size={15} aria-hidden="true" /> CivilMind handoff (JSON)</button>
                </div>
              </SectionCard>
              <SignOffPanel organizationId={organizationId} design={saved.data ?? null} report={result.compliance} isSaved={!isNew} />
              {result.providers.length > 0 && <p className="text-[11px] text-text-soft">Tools used: {result.providers.map((provider) => `${provider.name} ${provider.version}${provider.isBuiltin ? "" : " (plug-in)"}`).join(" · ")}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
