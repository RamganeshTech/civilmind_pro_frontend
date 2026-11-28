import type { ReactNode } from "react";

export const inputClass = "w-full rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-sm text-text-main outline-none focus:ring-2 focus:ring-action-primary disabled:bg-gray-50 disabled:text-gray-500";
export const primaryButtonClass = "inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F6E56] px-3.5 py-2 text-sm font-bold text-white shadow-sm hover:bg-[#0B5A47] disabled:opacity-60";
export const secondaryButtonClass = "inline-flex items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-text-main hover:bg-gray-50 disabled:opacity-60";

export const Field = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <label className="block min-w-0">
    <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-text-soft">{label}</span>
    {children}
    {hint && <span className="mt-0.5 block text-[11px] leading-snug text-text-soft">{hint}</span>}
  </label>
);

export const SectionCard = ({ title, subtitle, action, children }: { title: string; subtitle?: string; action?: ReactNode; children: ReactNode }) => (
  <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-base font-extrabold text-text-strong">{title}</h2>
        {subtitle && <p className="text-xs text-text-soft">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

export const DraftBadge = ({ children = "DRAFT" }: { children?: ReactNode }) => <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black tracking-wide text-amber-800">{children}</span>;

/** A number box that lets the person type freely and only commits valid numbers. */
export const NumberInput = ({ value, onChange, min, max, step = 1, disabled }: { value: number; onChange: (next: number) => void; min?: number; max?: number; step?: number; disabled?: boolean }) => (
  <input type="number" className={inputClass} value={Number.isFinite(value) ? value : ""} min={min} max={max} step={step} disabled={disabled} onChange={(event) => { const next = Number(event.target.value); if (event.target.value !== "" && Number.isFinite(next)) onChange(next); }} />
);

export const SelectInput = <Value extends string,>({ value, options, onChange, disabled }: { value: Value; options: readonly (readonly [Value, string])[]; onChange: (next: Value) => void; disabled?: boolean }) => (
  <select className={inputClass} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value as Value)}>
    {options.map(([optionValue, label]) => <option key={optionValue} value={optionValue}>{label}</option>)}
  </select>
);
