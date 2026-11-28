import { useState } from "react";
import { SectionCard } from "./constructionControls";
import { SearchableSelect } from "./SearchableSelect";
import type { CivilMindProjectsView, CivilMindRatesView } from "../types/construction.types";

interface ProjectRatesPanelProps {
  projects: CivilMindProjectsView | undefined;
  rates: CivilMindRatesView | undefined;
  isLoading: boolean;
  projectId: string | null;
  onProjectChange: (projectId: string | null) => void;
}

const REASON_TEXT: Record<string, string> = {
  noItemNamedYet: "No CivilMind item named yet",
  itemNotFoundInCivilMind: "Item not found in CivilMind",
  itemNotActive: "Item is not active",
  unitCannotBeConverted: "Unit does not fit",
  rateNotPositive: "Rate is zero or missing",
};

/** Which CivilMind project this design belongs to, and where the rates come from. Replaces the old "site and hub" step. */
export const ProjectRatesPanel = ({ projects, rates, isLoading, projectId, onProjectChange }: ProjectRatesPanelProps) => {
  const [showKeys, setShowKeys] = useState(false);
  const options = (projects?.projects ?? []).map((project) => ({ value: project.projectId, label: project.name, detail: project.projectCode }));
  return (
    <SectionCard title="Project and rates" subtitle="The design is attached to a CivilMind Pro project. Prices come from CivilMind's material rates.">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <span className="block text-[11px] font-bold uppercase tracking-wide text-text-soft">CivilMind project</span>
          <SearchableSelect ariaLabel="CivilMind project" options={options} value={projectId} onChange={onProjectChange} placeholder="Choose a project" newChoiceLabel="Create as a new project" emptyMessage="No project matches" />
          <p className="text-xs text-text-soft">{projects?.isConnected ? `${options.length} projects from CivilMind. Pick one, or keep "new project".` : isLoading ? "Loading projects" : "CivilMind is not connected, so the project list is empty. The design is saved without a project."}</p>
        </div>
        <div className="min-w-0 space-y-2 text-sm">
          <p className="font-bold">{rates?.isConnected ? rates.notice : isLoading ? "Loading rates" : (rates?.notice ?? "Sample rates are used.")}</p>
          <p className="text-xs text-text-soft">Rupee figures from sample rates are for planning only and must not be shown to a client (Q12).</p>
          {rates && rates.keptSample.length > 0 && (
            <div>
              <button type="button" onClick={() => setShowKeys((open) => !open)} className="text-xs font-bold text-[#0F6E56] underline">{showKeys ? "Hide" : "Show"} the {rates.keptSample.length} rates still on sample figures</button>
              {showKeys && (
                <ul className="mt-2 max-h-48 space-y-0.5 overflow-auto text-[11px]">
                  {rates.keptSample.map((entry) => <li key={entry.rateKey}><code>{entry.rateKey}</code>: {REASON_TEXT[entry.reason] ?? entry.reason}</li>)}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </SectionCard>
  );
};
