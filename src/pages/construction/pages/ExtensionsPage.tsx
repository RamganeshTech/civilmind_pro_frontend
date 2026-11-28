import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRightCircle, Undo2, XCircle } from "lucide-react";
import { ADAPTER_PERMISSIONS, ADAPTER_RUNTIMES, CAPABILITY_IDS, EXTENSION_ADMIN_ROLES, LICENCES_CLEARED, LICENCES_NEEDING_REVIEW, LICENCE_UNKNOWN } from "../types/constructionEnums";
import type { AdapterPermission, AdapterRuntime, CapabilityId } from "../types/constructionEnums";
import type { ContractView, RegistryEntryView } from "../types/construction.types";
import { CAPABILITY_LABELS, STAGE_LABELS } from "../types/constructionLabels";
// import { useGetRole } from "../integration/crmAdapters";
import { useExtensionActions, useExtensions } from "../hooks/useConstruction";
import { formatDate, notifyError, notifySuccess } from "../utils/format";
import { DraftBadge, Field, SectionCard, SelectInput, inputClass, primaryButtonClass, secondaryButtonClass } from "../components/constructionControls";
import { useAuthData } from "../../../hooks/useAuthData";

const STAGE_TONE: Record<RegistryEntryView["stage"], string> = { proposed: "bg-gray-100 text-gray-800", sandbox: "bg-sky-100 text-sky-900", shadow: "bg-violet-100 text-violet-900", active: "bg-emerald-100 text-emerald-900", retired: "bg-gray-200 text-gray-600", rejected: "bg-red-100 text-red-800" };

const AdapterCard = ({ entry, contract, canManage, onPromote, onReject, onRollback, onRemove, onAttest, busy }: {
  entry: RegistryEntryView; contract: ContractView | undefined; canManage: boolean; busy: boolean;
  onPromote: () => void; onReject: () => void; onRollback: () => void; onRemove: () => void; onAttest: (engineerName: string, registrationNumber: string, statement: string) => void;
}) => {
  const [engineerName, setEngineerName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const report = entry.latestReport;
  const live = entry.stage === "proposed" || entry.stage === "sandbox" || entry.stage === "shadow";
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-extrabold">{entry.manifest.name} <span className="text-xs font-normal text-text-soft">v{entry.manifest.version}</span></p>
        <span className={`rounded px-1.5 py-0.5 text-[10px] font-black ${STAGE_TONE[entry.stage]}`}>{STAGE_LABELS[entry.stage].toUpperCase()}</span>
        {entry.isBuiltin && <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-black text-indigo-800">OURS</span>}
        {entry.manifest.source.licence === LICENCE_UNKNOWN && !entry.isBuiltin && <DraftBadge>LICENCE UNKNOWN</DraftBadge>}
        <span className="ml-auto text-[11px] text-text-soft">{entry.manifest.runtime}</span>
      </div>
      <p className="text-xs text-gray-600">{entry.manifest.description}</p>
      {entry.manifest.source.repositoryUrl && <p className="text-[11px] text-text-soft">{entry.manifest.source.repositoryUrl} {entry.manifest.source.commitOrTag && `@ ${entry.manifest.source.commitOrTag}`} · {entry.manifest.source.licence}{entry.manifest.source.licenceVerified ? " (verified)" : ""}</p>}
      {report && (
        <ul className="mt-2 space-y-0.5 text-xs">
          {report.gates.map((gate) => <li key={gate.gateId} className={gate.passed ? "text-emerald-800" : "text-red-700"}>{gate.passed ? "✓" : "✗"} <b>{gate.title}:</b> {gate.detail}</li>)}
          {report.shadow && <li className="text-gray-700">Shadow: {report.shadow.matched} of {report.shadow.cases} cases match (largest difference {(report.shadow.maximumRelativeDifference * 100).toFixed(2)}%)</li>}
          <li className="text-[11px] text-text-soft">Last run {formatDate(report.ranAt)} · golden cases {report.goldenPassed}/{report.goldenTotal}</li>
        </ul>
      )}
      {entry.attestation && <p className="mt-1 text-xs text-emerald-800">Engineer attestation: {entry.attestation.engineerName}, {entry.attestation.registrationNumber}</p>}
      {canManage && live && (
        <div className="mt-2 space-y-2">
          {contract?.safetyCritical && !entry.attestation && (
            <div className="grid gap-2 rounded-lg bg-amber-50 p-2 sm:grid-cols-[1fr_1fr_auto]">
              <input className={inputClass} placeholder="Licensed engineer's name" value={engineerName} onChange={(event) => setEngineerName(event.target.value)} />
              <input className={inputClass} placeholder="Registration number" value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} />
              <button type="button" className={secondaryButtonClass} disabled={busy || !engineerName || !registrationNumber} onClick={() => onAttest(engineerName, registrationNumber, "Reviewed the golden cases and the shadow run for this tool.")}>Attest</button>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryButtonClass} disabled={busy} onClick={onPromote}><ArrowRightCircle size={15} aria-hidden="true" /> Run gates for next stage</button>
            <button type="button" className={secondaryButtonClass} disabled={busy} onClick={onReject}><XCircle size={15} aria-hidden="true" /> Reject</button>
          </div>
        </div>
      )}
      {canManage && entry.stage === "active" && !entry.isBuiltin && <button type="button" className={`${secondaryButtonClass} mt-2`} disabled={busy} onClick={onRollback}><Undo2 size={15} aria-hidden="true" /> Roll back to the previous tool</button>}
      {canManage && (entry.stage === "retired" || entry.stage === "rejected" || (entry.stage === "proposed" && !entry.isBuiltin)) && <button type="button" className={`${secondaryButtonClass} ml-2 mt-2`} disabled={busy} onClick={onRemove}>Remove</button>}
    </div>
  );
};

const emptyForm = { adapterId: "", name: "", capabilityId: "ifc.import" as CapabilityId, runtime: "httpService" as AdapterRuntime, version: "", entry: "", checksumSha256: "", description: "", repositoryUrl: "", commitOrTag: "", licence: LICENCE_UNKNOWN, licenceVerified: false, network: false };

/** Where new GitHub tools are tried, tested and (only if every gate passes) switched on, without touching the studio's own code. */
export const ExtensionsPage = () => {
  // const { organizationId = "" } = useParams();

  // const { role } = useGetRole();
    const { currentRole:role, organizationId } = useAuthData() as { organizationId: string, currentRole:string };
  
  const canManage = role !== null && (EXTENSION_ADMIN_ROLES as readonly string[]).includes(role);
  const bay = useExtensions(organizationId);
  const actions = useExtensionActions(organizationId);
  const [form, setForm] = useState(emptyForm);
  const busy = Object.values(actions).some((action) => action.isPending);
  const setField = <Key extends keyof typeof emptyForm,>(key: Key, value: (typeof emptyForm)[Key]) => setForm((current) => ({ ...current, [key]: value }));
  const licenceOptions = [LICENCE_UNKNOWN, ...LICENCES_CLEARED, ...LICENCES_NEEDING_REVIEW] as const;

  const submit = () => actions.propose.mutate({
    adapterId: form.adapterId, name: form.name, capabilityId: form.capabilityId, runtime: form.runtime, version: form.version, entry: form.entry, checksumSha256: form.checksumSha256, description: form.description,
    permissions: form.network ? ["network"] : [], source: { repositoryUrl: form.repositoryUrl, commitOrTag: form.commitOrTag, licence: form.licence, licenceVerified: form.licenceVerified, note: "" },
  }, { onSuccess: () => { notifySuccess("Tool added", "It starts at “Proposed”. Nothing changes in the studio yet."); setForm(emptyForm); }, onError: (error) => notifyError(error, "Could not add the tool") });

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-center gap-3">
        <Link to={`/${organizationId}/construction/designs`} className={secondaryButtonClass}><ArrowLeft size={15} aria-hidden="true" /> Designs</Link>
        <div>
          <h1 className="text-xl font-black text-text-strong">Extension bay</h1>
          <p className="text-xs text-text-soft">New BIM and construction tools from GitHub are added here, tested against fixed cases, compared with the live tool, and switched on only when every gate passes. The studio and CivilMind Pro stay ours.</p>
        </div>
      </header>

      <SectionCard title="Capabilities" subtitle="What the studio can ask a plug-in to do. Each has fixed inputs, outputs and golden test cases.">
        <div className="grid gap-2 md:grid-cols-2">
          {(bay.data?.contracts ?? []).map((contract) => (
            <div key={contract.capabilityId} className="rounded-xl border border-gray-200 p-3 text-xs">
              <p className="text-sm font-extrabold">{contract.title} {contract.safetyCritical && <span className="ml-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-black text-red-800">ENGINEER MUST ATTEST</span>}</p>
              <p className="text-gray-600">{contract.description}</p>
              <p className="mt-1 text-text-soft">In: {contract.inputSummary} · Out: {contract.outputSummary} · {contract.goldenCases.length} golden cases</p>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Tools" subtitle="Built-in tools are active. Watchlist tools are real projects worth trying; their licence is left as “unknown” until someone reads the LICENSE file.">
        {bay.isLoading ? <p className="text-sm text-text-soft">Loading…</p> : (
          <div className="grid gap-2 lg:grid-cols-2">
            {(bay.data?.adapters ?? []).map((entry) => (
              <AdapterCard
                key={entry.adapterId} entry={entry} contract={bay.data?.contracts.find((contract) => contract.capabilityId === entry.manifest.capabilityId)} canManage={canManage} busy={busy}
                onPromote={() => actions.promote.mutate(entry.adapterId, { onSuccess: (outcome) => notifySuccess(outcome.moved ? "Moved up a stage" : "Not moved", outcome.moved ? `Now ${STAGE_LABELS[outcome.entry.stage]}` : "Some gates did not pass; the list shows which."), onError: (error) => notifyError(error, "Could not run the gates") })}
                onReject={() => actions.reject.mutate({ adapterId: entry.adapterId, reason: "Rejected from the extension bay" }, { onError: (error) => notifyError(error, "Could not reject the tool") })}
                onRollback={() => actions.rollback.mutate(entry.manifest.capabilityId, { onSuccess: (outcome) => notifySuccess("Rolled back", `${outcome.restored.manifest.name} is active again`), onError: (error) => notifyError(error, "Could not roll back") })}
                onRemove={() => actions.remove.mutate(entry.adapterId, { onError: (error) => notifyError(error, "Could not remove the tool") })}
                onAttest={(engineerName, registrationNumber, statement) => actions.attest.mutate({ adapterId: entry.adapterId, engineerName, registrationNumber, statement }, { onSuccess: () => notifySuccess("Attestation recorded", engineerName), onError: (error) => notifyError(error, "Could not record the attestation") })}
              />
            ))}
          </div>
        )}
      </SectionCard>

      {canManage && (
        <SectionCard title="Add a tool" subtitle="Record where it came from. Copy the licence from the repository's LICENSE file; never guess. Pick an exact release or commit, not “main”.">
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" onSubmit={(event) => { event.preventDefault(); submit(); }}>
            <Field label="Tool id" hint="3–80 small letters, digits, dot, dash"><input className={inputClass} required value={form.adapterId} onChange={(event) => setField("adapterId", event.target.value)} /></Field>
            <Field label="Name"><input className={inputClass} required value={form.name} onChange={(event) => setField("name", event.target.value)} /></Field>
            <Field label="Version"><input className={inputClass} value={form.version} onChange={(event) => setField("version", event.target.value)} /></Field>
            <Field label="Capability"><SelectInput value={form.capabilityId} options={CAPABILITY_IDS.map((id) => [id, CAPABILITY_LABELS[id]] as const)} onChange={(value) => setField("capabilityId", value)} /></Field>
            <Field label="Runs as"><SelectInput value={form.runtime} options={ADAPTER_RUNTIMES.filter((runtime) => runtime !== "builtin").map((runtime) => [runtime, runtime] as const)} onChange={(value) => setField("runtime", value)} /></Field>
            <Field label="Address / file" hint="Service base URL (https) or the browser file"><input className={inputClass} value={form.entry} onChange={(event) => setField("entry", event.target.value)} /></Field>
            <Field label="Repository (https)"><input className={inputClass} value={form.repositoryUrl} onChange={(event) => setField("repositoryUrl", event.target.value)} /></Field>
            <Field label="Release / commit"><input className={inputClass} value={form.commitOrTag} onChange={(event) => setField("commitOrTag", event.target.value)} /></Field>
            <Field label="SHA-256 of the build"><input className={inputClass} value={form.checksumSha256} onChange={(event) => setField("checksumSha256", event.target.value)} /></Field>
            <Field label="Licence (SPDX)"><SelectInput<string> value={form.licence} options={licenceOptions.map((licence) => [licence, licence] as const)} onChange={(value) => setField("licence", value)} /></Field>
            <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" checked={form.licenceVerified} onChange={(event) => setField("licenceVerified", event.target.checked)} /> I read the LICENSE file</label>
            <label className="flex items-center gap-2 pt-5 text-sm"><input type="checkbox" checked={form.network} onChange={(event) => setField("network", event.target.checked)} /> Needs network access</label>
            <div className="sm:col-span-2 lg:col-span-3"><Field label="What it does"><input className={inputClass} value={form.description} onChange={(event) => setField("description", event.target.value)} /></Field></div>
            <div className="sm:col-span-2 lg:col-span-3"><button type="submit" className={primaryButtonClass} disabled={busy}>Add as “Proposed”</button></div>
          </form>
        </SectionCard>
      )}
    </div>
  );
};
export type { AdapterPermission };
export const PERMISSION_LIST = ADAPTER_PERMISSIONS;
