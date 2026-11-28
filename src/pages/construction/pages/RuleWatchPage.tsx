import { EXTENSION_ADMIN_ROLES } from "../types/constructionEnums";
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ExternalLink, Radar, RefreshCw } from "lucide-react";
import type { WatchChangeKindView, WatchChangeView, WatchSourceView } from "../types/construction.types";
// import { useGetRole } from "../integration/crmAdapters";
import { useRuleWatch, useRuleWatchActions } from "../hooks/useConstruction";
import { formatDate, notifyError, notifySuccess } from "../utils/format";
import { SectionCard, inputClass, primaryButtonClass, secondaryButtonClass } from "../components/constructionControls";
import { useAuthData } from "../../../hooks/useAuthData";

const KIND_LABEL: Record<WatchChangeKindView, string> = {
  firstSnapshot: "First look", linksChanged: "Links changed", textChanged: "Words changed", documentChanged: "File changed", unchanged: "No change", blockedByRobots: "Site does not allow automated access", failed: "Could not check",
};
const KIND_TONE: Record<WatchChangeKindView, string> = {
  firstSnapshot: "bg-gray-100 text-gray-800", linksChanged: "bg-amber-100 text-amber-900", textChanged: "bg-sky-100 text-sky-900", documentChanged: "bg-amber-100 text-amber-900",
  unchanged: "bg-emerald-100 text-emerald-900", blockedByRobots: "bg-violet-100 text-violet-900", failed: "bg-red-100 text-red-800",
};

const ChangeRow = ({ change, canReview, busy, onReview }: { change: WatchChangeView; canReview: boolean; busy: boolean; onReview: (note: string) => void }) => {
  const [note, setNote] = useState("");
  const needsReview = change.reviewState === "needsEngineerReview";
  return (
    <li className={`rounded-lg border p-2.5 text-xs ${needsReview ? "border-amber-300 bg-amber-50" : "border-gray-200 bg-white"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded px-1.5 py-0.5 text-[10px] font-black ${KIND_TONE[change.kind]}`}>{KIND_LABEL[change.kind].toUpperCase()}</span>
        <span className="text-text-soft">{formatDate(change.detectedAt)}</span>
        {needsReview && <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-black text-white">AN ENGINEER SHOULD READ THIS</span>}
        {change.reviewState === "reviewed" && <span className="inline-flex items-center gap-1 text-emerald-800"><CheckCircle2 size={13} aria-hidden="true" /> Read {change.reviewedAt && formatDate(change.reviewedAt)}</span>}
      </div>
      <p className="mt-1 text-gray-800">{change.summary}</p>
      {change.newOrderReferences.length > 0 && <p className="mt-1 font-bold text-amber-900">Orders spotted: {change.newOrderReferences.join(", ")}</p>}
      {change.addedLinks.length > 0 && (
        <ul className="mt-1 space-y-0.5">
          {change.addedLinks.slice(0, 12).map((link) => <li key={link.href + link.text}><a className="inline-flex items-center gap-1 text-teal-800 underline" href={link.href} target="_blank" rel="noreferrer noopener">{link.text || link.href} <ExternalLink size={11} aria-hidden="true" /></a></li>)}
          {change.addedLinks.length > 12 && <li className="text-text-soft">and {change.addedLinks.length - 12} more</li>}
        </ul>
      )}
      {change.reviewNote && <p className="mt-1 text-gray-700">Note: {change.reviewNote}</p>}
      {needsReview && canReview && (
        <div className="mt-2 flex flex-wrap gap-2">
          <input className={`${inputClass} max-w-md`} placeholder="What you decided (for example: no effect on houses)" value={note} onChange={(event) => setNote(event.target.value)} aria-label="Note for this change" />
          <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => onReview(note)}><CheckCircle2 size={15} aria-hidden="true" /> Mark as read</button>
        </div>
      )}
    </li>
  );
};

const SourceCard = ({ source, canCheck, busy, onCheck, onReview }: { source: WatchSourceView; canCheck: boolean; busy: boolean; onCheck: () => void; onReview: (changeId: string, note: string) => void }) => {
  const waitUntil = source.nextCheckAllowedAt && Date.parse(source.nextCheckAllowedAt) > Date.now() ? source.nextCheckAllowedAt : null;
  const pending = source.changes.filter((change) => change.reviewState === "needsEngineerReview").length;
  return (
    <SectionCard title={source.title} subtitle={source.purpose}>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <a className="inline-flex items-center gap-1 font-bold text-teal-800 underline" href={source.url} target="_blank" rel="noreferrer noopener">{source.url} <ExternalLink size={12} aria-hidden="true" /></a>
        {pending > 0 && <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[10px] font-black text-white">{pending} TO READ</span>}
        <span className="ml-auto text-text-soft">{source.latest ? `Last look ${formatDate(source.latest.checkedAt)}` : "Not looked at yet"}{source.latest && source.latest.status === "ok" ? ` · ${source.latest.links} links` : ""}</span>
        {canCheck && <button type="button" className={primaryButtonClass} disabled={busy || waitUntil !== null} onClick={onCheck}><RefreshCw size={15} aria-hidden="true" /> Check now</button>}
      </div>
      {waitUntil && <p className="mt-1 text-[11px] text-text-soft">To be polite to the website, this page is looked at once every {source.minimumHoursBetweenChecks} hours. Next look possible after {formatDate(waitUntil)}.</p>}
      {source.latest && source.latest.status !== "ok" && <p className="mt-2 rounded-lg bg-violet-50 p-2 text-xs text-violet-900">{source.latest.note || "The last look did not complete."} If it says the site does not allow automated access, open the link above and read it yourself from time to time.</p>}
      {source.changes.length > 0 && (
        <ul className="mt-3 space-y-2">
          {source.changes.slice(0, 15).map((change) => <ChangeRow key={change.changeId} change={change} canReview={canCheck} busy={busy} onReview={(note) => onReview(change.changeId, note)} />)}
        </ul>
      )}
    </SectionCard>
  );
};

/** Which official pages are watched, what changed since the last look, and who has read it. It never edits a rule. */
export const RuleWatchPage = () => {
  // const { organizationId = "" } = useParams();
    const { currentRole:role, organizationId } = useAuthData() as { organizationId: string, currentRole:string };

  // const { role } = useGetRole();
    // const { currentRole:role } = useAuthData();
  
  const canCheck = role !== null && (EXTENSION_ADMIN_ROLES as readonly string[]).includes(role);
  const watch = useRuleWatch(organizationId);
  const actions = useRuleWatchActions(organizationId);
  const busy = actions.check.isPending || actions.review.isPending;
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-center gap-3">
        <Link to={`/${organizationId}/construction/designs`} className={secondaryButtonClass}><ArrowLeft size={15} aria-hidden="true" /> Designs</Link>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 text-xl font-black text-text-strong"><Radar size={20} aria-hidden="true" /> Rule watch</h1>
          <p className="text-xs text-text-soft">{watch.data?.notice ?? "Watches the official Tamil Nadu rule pages and tells you when something new appears."}</p>
        </div>
        {canCheck && <button type="button" className={primaryButtonClass} disabled={busy} onClick={() => actions.check.mutate(null, { onSuccess: () => notifySuccess("Checked", "Pages looked at only if their waiting time is over."), onError: (error) => notifyError(error, "Could not check the pages") })}><RefreshCw size={15} aria-hidden="true" /> Check all</button>}
      </header>
      {watch.isError && <div role="alert" className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm text-red-900">{watch.error.message}</div>}
      {watch.isLoading && <p className="text-sm text-text-soft">Loading…</p>}
      {(watch.data?.sources ?? []).map((source) => (
        <SourceCard key={source.sourceId} source={source} canCheck={canCheck} busy={busy}
          onCheck={() => actions.check.mutate(source.sourceId, { onSuccess: () => notifySuccess("Checked", source.title), onError: (error) => notifyError(error, "Could not check the page") })}
          onReview={(changeId, note) => actions.review.mutate({ changeId, note }, { onSuccess: () => notifySuccess("Marked as read", "Saved with your name."), onError: (error) => notifyError(error, "Could not mark the change") })} />
      ))}
      <p className="text-[11px] text-text-soft">What a change means: the studio compares the list of links on the page with the last look. A new G.O. link is the earliest sign of an amendment. The licensed engineer reads it and decides whether the rule pack needs an update.</p>
    </div>
  );
};
