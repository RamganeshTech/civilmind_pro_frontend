import { Link } from "react-router-dom";
import { Building, BadgeCheck, Plus, Puzzle, Radar, Trash2 } from "lucide-react";
import { useDeleteDesign, useDesigns } from "../hooks/useConstruction";
import { OVERALL_LABELS } from "../types/constructionLabels";
import { formatDate, formatNumber, formatRupees, notifyError, notifySuccess } from "../utils/format";
import { SectionCard, secondaryButtonClass } from "../components/constructionControls";
import { useAuthData } from "../../../hooks/useAuthData";

export const DesignsPage = () => {
  // const { organizationId = "" } = useParams();
    const { organizationId } = useAuthData() as { organizationId: string };
  
  const designs = useDesigns(organizationId);
  const remove = useDeleteDesign(organizationId);
  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-center gap-3 rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#134E4A] to-[#0E7490] p-5 text-white shadow">
        <span className="rounded-xl bg-white/15 p-2.5"><Building size={26} aria-hidden="true" /></span>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-black">Building Studio · Tamil Nadu</h1>
          <p className="text-sm text-white/75">Plan, elevation, 3D, rule checks, structural pre-design and estimate for a building. Compliance-checked, engineer-approved.</p>
        </div>
        <Link to={`/${organizationId}/construction/rule-watch`} className="inline-flex items-center gap-1.5 rounded-lg border border-white/40 px-3 py-2 text-sm font-bold text-white hover:bg-white/10"><Radar size={16} aria-hidden="true" /> Rule watch</Link>
        <Link to={`/${organizationId}/construction/extensions`} className="inline-flex items-center gap-1.5 rounded-lg border border-white/40 px-3 py-2 text-sm font-bold text-white hover:bg-white/10"><Puzzle size={16} aria-hidden="true" /> Extension bay</Link>
        <Link to="new" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-bold text-teal-900 shadow hover:bg-teal-50"><Plus size={16} aria-hidden="true" /> New design</Link>
      </header>
      <SectionCard title="Designs" subtitle="Saved designs. A sign-off belongs to one version; editing the design makes it show as out of date.">
        {designs.isLoading ? <p className="text-sm text-text-soft">Loading…</p> : (designs.data ?? []).length === 0 ? <p className="text-sm text-text-soft">No designs yet. Start with “New design”.</p> : (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {(designs.data ?? []).map((design) => (
              <div key={design._id} className="rounded-xl border border-gray-200 bg-gradient-to-br from-white to-teal-50/50 p-3">
                <Link to={design._id} className="block">
                  <p className="font-extrabold text-text-strong">{design.name}</p>
                  <p className="text-xs text-text-soft">{design.input.location.city} · {design.input.plot.widthMetres} × {design.input.plot.depthMetres} m · {design.snapshot?.floorsLabel}</p>
                  {design.snapshot && <p className="mt-1 text-xs">{formatNumber(design.snapshot.builtUpAreaSquareFeet, 0)} sq ft · {formatRupees(design.snapshot.totalCost)} · {OVERALL_LABELS[design.snapshot.overall]}</p>}
                  {design.signOff && <p className={`mt-1 inline-flex items-center gap-1 text-xs font-bold ${design.isSignOffCurrent ? "text-emerald-700" : "text-red-700"}`}><BadgeCheck size={13} aria-hidden="true" /> {design.isSignOffCurrent ? "Engineer sign-off recorded" : "Sign-off out of date"}</p>}
                </Link>
                <div className="mt-2 flex items-center justify-between text-[11px] text-text-soft">
                  <span>Updated {formatDate(design.updatedAt)}</span>
                  <button type="button" className={`${secondaryButtonClass} !px-2 !py-1 text-xs`} aria-label={`Delete ${design.name}`} disabled={remove.isPending} onClick={() => remove.mutate(design._id, { onSuccess: () => notifySuccess("Removed", design.name), onError: (error) => notifyError(error, "Could not remove the design") })}><Trash2 size={13} aria-hidden="true" /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
};
