import { EXTENSION_ADMIN_ROLES } from "../types/constructionEnums";
import { useState } from "react";
import { Sparkles, Trash2 } from "lucide-react";
// import { useGetRole } from "../integration/crmAdapters";
import { useAiRenderActions, useAiRenderStatus, useAiRenders } from "../hooks/useConstruction";
import { formatDate, formatRupees, notifyError, notifySuccess } from "../utils/format";
import { BeforeAfterCompare } from "./BeforeAfterCompare";
import { primaryButtonClass, secondaryButtonClass } from "./constructionControls";
import { useAuthData } from "../../../hooks/useAuthData";

const readAsDataUrl = (blob: Blob): Promise<string> => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => { if (typeof reader.result === "string") resolve(reader.result); else reject(new Error("Could not read the picture")); };
  reader.onerror = () => reject(new Error("Could not read the picture"));
  reader.readAsDataURL(blob);
});

const download = (dataUrl: string, fileName: string) => { const link = document.createElement("a"); link.href = dataUrl; link.download = fileName; link.click(); };

/**
 * Makes a photo-style picture of the current studio view through a paid AI image service connected on the server.
 * The studio view is sent as the guide; the answer is shown on a before/after slider and saved against the design.
 */
export const AiRenderSection = ({ organizationId, designId, designName, viewLabel, prompt, capture }: {
  organizationId: string; designId: string | null; designName: string; viewLabel: string; prompt: string; capture: () => Promise<Blob | null>;
}) => {
  // const { role } = useGetRole();
  const { currentRole:role } = useAuthData();
  const canRemove = role !== null && (EXTENSION_ADMIN_ROLES as readonly string[]).includes(role);
  const status = useAiRenderStatus(organizationId);
  const history = useAiRenders(organizationId, designId);
  const actions = useAiRenderActions(organizationId, designId);
  const [wishes, setWishes] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [shown, setShown] = useState<{ before: string; after: string; label: string } | null>(null);
  const [message, setMessage] = useState("");
  const info = status.data;
  const cost = info ? formatRupees(info.estimatedCostPerImageInr) : "";
  const busy = actions.create.isPending || actions.open.isPending || actions.remove.isPending;
  const canMake = Boolean(info?.isReady && designId && !busy);

  const make = async () => {
    setConfirming(false);
    setMessage("");
    try {
      const blob = await capture();
      if (!blob) { setMessage("The studio picture could not be captured. Try again."); return; }
      const guideImage = await readAsDataUrl(blob);
      const fullPrompt = wishes.trim() ? `${prompt}\nExtra wishes from the designer: ${wishes.trim().slice(0, 300)}` : prompt;
      actions.create.mutate({ guideImage, prompt: fullPrompt, view: viewLabel }, {
        onSuccess: ({ render }) => { setShown({ before: render.guideImage ?? guideImage, after: render.resultImage ?? "", label: `${viewLabel}, ${formatDate(render.createdAt)}` }); notifySuccess("AI render ready", "Check it against the plan before showing anyone."); },
        onError: (error) => notifyError(error, "Could not make the AI render"),
      });
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not prepare the studio picture.");
    }
  };
  const open = (renderId: string) => actions.open.mutate(renderId, {
    onSuccess: (render) => { if (render.guideImage && render.resultImage) setShown({ before: render.guideImage, after: render.resultImage, label: `${render.view}, ${formatDate(render.createdAt)}` }); },
    onError: (error) => notifyError(error, "Could not open the AI render"),
  });
  const fileBase = designName.replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "building";

  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50 p-3">
      <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-violet-950"><Sparkles size={15} aria-hidden="true" /> Photo-style AI render</h3>
      {status.isLoading && <p className="mt-1 text-xs text-gray-600">Checking the AI service…</p>}
      {info && !info.isReady && <p className="mt-1 text-xs text-violet-950">{info.notReadyReason} Until then, use the manual steps below.</p>}
      {info?.isReady && (
        <p className="mt-1 text-xs text-violet-950">About <b>{cost}</b> per image (estimate). This month: <b>{formatRupees(info.spentThisMonthInr)}</b> of {formatRupees(info.monthlyCapInr)} · today {info.rendersToday} of {info.dailyLimit}.</p>
      )}
      {!designId && <p className="mt-1 text-xs text-amber-900">Save the design first. Each AI render is kept with its design.</p>}
      {info?.isReady && (
        <div className="mt-2 space-y-2">
          <label className="block text-xs font-bold text-gray-700">Extra wishes (optional)
            <input className="mt-1 w-full rounded-lg border border-gray-300 bg-white px-2 py-1.5 text-sm font-normal" maxLength={300} value={wishes} onChange={(event) => setWishes(event.target.value)} placeholder="For example: evening light, lit windows, wet road" />
          </label>
          {confirming ? (
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-white p-2 text-sm">
              <span>This will cost about <b>{cost}</b>. Make the render from the <b>{viewLabel}</b> view?</span>
              <button type="button" className={primaryButtonClass} disabled={!canMake} onClick={() => { void make(); }}>Yes, make it</button>
              <button type="button" className={secondaryButtonClass} onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          ) : (
            <button type="button" className={primaryButtonClass} disabled={!canMake} onClick={() => setConfirming(true)}><Sparkles size={15} aria-hidden="true" /> {actions.create.isPending ? "Making the picture… this can take a minute" : "Make AI render from this view"}</button>
          )}
        </div>
      )}
      {message && <p role="alert" className="mt-1 text-xs text-red-700">{message}</p>}
      {actions.create.isError && <p role="alert" className="mt-1 text-xs text-red-700">{actions.create.error.message}</p>}

      {shown && shown.after && (
        <div className="mt-3 rounded-lg bg-white p-2">
          <BeforeAfterCompare beforeUrl={shown.before} afterUrl={shown.after} beforeLabel="Studio render" afterLabel="AI photo" />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button type="button" className={secondaryButtonClass} onClick={() => download(shown.after, `${fileBase}-ai-render.png`)}>Download AI picture</button>
            <span className="text-[11px] text-gray-600">{shown.label}</span>
          </div>
          <p className="mt-1 text-[11px] text-red-800">An AI picture is an impression, not a drawing. It can move windows, change floor heights or add details. Show it only with the plan and elevations, and say so.</p>
        </div>
      )}

      {designId && (history.data ?? []).length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-bold text-gray-700">Earlier AI renders of this design</p>
          <ul className="mt-1 space-y-1">
            {(history.data ?? []).map((render) => (
              <li key={render.renderId} className="flex flex-wrap items-center gap-2 rounded-lg bg-white px-2 py-1 text-xs">
                <span className="tabular-nums">{formatDate(render.createdAt)}</span>
                <span>{render.view}</span>
                {render.status === "done" ? <span className="text-gray-600">{formatRupees(render.estimatedCostInr)}</span> : <span className="text-red-700">Failed: {render.errorMessage}</span>}
                <span className="ml-auto flex gap-1">
                  {render.status === "done" && <button type="button" className={secondaryButtonClass} disabled={busy} onClick={() => open(render.renderId)}>Open</button>}
                  {canRemove && <button type="button" className={secondaryButtonClass} disabled={busy} aria-label="Remove this AI render" onClick={() => actions.remove.mutate(render.renderId, { onError: (error) => notifyError(error, "Could not remove it") })}><Trash2 size={14} aria-hidden="true" /></button>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {info && <p className="mt-2 text-[11px] text-gray-600">{info.notice}</p>}
    </div>
  );
};
