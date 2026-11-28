import { useState } from "react";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import type { ComplianceReport, DesignView } from "../types/construction.types";
import { useClearSignOff, useSignOff } from "../hooks/useConstruction";
import { formatDate, notifyError, notifySuccess } from "../utils/format";
import { Field, inputClass, primaryButtonClass, secondaryButtonClass } from "./constructionControls";

const SIGN_OFF_STATEMENT = "I have reviewed this design, its working and the rule results as they stand. I accept responsibility for what I sign, and I will sign the drawings separately. This record is not an approval by the authority.";

/**
 * Records that a licensed structural engineer reviewed THIS version of the design. The record is tied to the design's
 * fingerprint: change anything and the sign-off shows as out of date. It is a record, not an approval by the studio.
 */
export const SignOffPanel = ({ organizationId, design, report, isSaved }: { organizationId: string; design: DesignView | null; report: ComplianceReport | null; isSaved: boolean }) => {
  const signOff = useSignOff(organizationId);
  const clear = useClearSignOff(organizationId);
  const [engineerName, setEngineerName] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [registrationBody, setRegistrationBody] = useState("");
  const [accepted, setAccepted] = useState(false);
  const record = design?.signOff ?? null;
  const blockedByFailure = report?.overall === "hasFailures";

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
        <p className="flex items-center gap-1.5 font-black"><ShieldAlert size={14} aria-hidden="true" /> The studio checks, flags and pre-fills. It does not approve.</p>
        <p className="mt-1">A licensed structural engineer, a registered architect and the planning authority carry the legal responsibility. This page only records which engineer reviewed which version.</p>
      </div>
      {record && (
        <div className={`rounded-xl border p-3 text-sm ${design?.isSignOffCurrent ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-red-300 bg-red-50 text-red-900"}`}>
          <p className="flex items-center gap-1.5 font-black"><BadgeCheck size={16} aria-hidden="true" /> {design?.isSignOffCurrent ? "Engineer sign-off recorded for this version" : "Out of date: the design changed after the sign-off"}</p>
          <p className="mt-1 text-xs">{record.engineerName} · {record.registrationBody} · registration {record.registrationNumber} · {formatDate(record.signedAt)}</p>
          <p className="mt-1 text-[11px] italic">{record.statement}</p>
          <button type="button" className={`${secondaryButtonClass} mt-2`} disabled={clear.isPending || !design} onClick={() => design && clear.mutate(design._id, { onSuccess: () => notifySuccess("Sign-off cleared", "The record has been removed."), onError: (error) => notifyError(error, "Could not clear the sign-off") })}>Clear sign-off</button>
        </div>
      )}
      {!record || !design?.isSignOffCurrent ? (
        <form
          className="grid gap-3 rounded-xl border border-gray-200 bg-white p-3 sm:grid-cols-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!design) return;
            signOff.mutate({ designId: design._id, signOff: { engineerName, registrationNumber, registrationBody } }, { onSuccess: () => notifySuccess("Sign-off recorded", "Tied to this version of the design."), onError: (error) => notifyError(error, "Could not record the sign-off") });
          }}
        >
          <Field label="Engineer's name"><input className={inputClass} required value={engineerName} onChange={(event) => setEngineerName(event.target.value)} /></Field>
          <Field label="Registration number"><input className={inputClass} required value={registrationNumber} onChange={(event) => setRegistrationNumber(event.target.value)} /></Field>
          <Field label="Registered with"><input className={inputClass} required value={registrationBody} onChange={(event) => setRegistrationBody(event.target.value)} placeholder="e.g. the licensing body or council" /></Field>
          <label className="flex items-start gap-2 text-xs sm:col-span-3"><input type="checkbox" className="mt-0.5" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /> <span>{SIGN_OFF_STATEMENT}</span></label>
          <div className="sm:col-span-3">
            <button type="submit" className={primaryButtonClass} disabled={!accepted || !isSaved || !design || blockedByFailure || signOff.isPending}>Record engineer's sign-off</button>
            {!isSaved && <p className="mt-1 text-xs text-gray-600">Save the design first.</p>}
            {blockedByFailure && <p className="mt-1 text-xs text-red-700">Fix the failing checks first. A design with failures cannot be signed off here.</p>}
          </div>
        </form>
      ) : null}
    </div>
  );
};
