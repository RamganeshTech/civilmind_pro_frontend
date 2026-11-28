import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { inputClass } from "./constructionControls";

export interface SearchableOption { value: string; label: string; detail?: string }
interface SearchableSelectProps {
  options: SearchableOption[];
  /** null = nothing chosen, or the "new" choice when `newChoiceLabel` is given. */
  value: string | null;
  onChange: (value: string | null) => void;
  placeholder: string;
  /** Adds a first choice that sets the value to null, for example "Create as a new project". */
  newChoiceLabel?: string;
  emptyMessage?: string;
  ariaLabel: string;
}

/** A drop-down you pick from (nothing is typed into the data), with a search box that narrows the list by label or detail (Q2). */
export const SearchableSelect = ({ options, value, onChange, placeholder, newChoiceLabel, emptyMessage = "Nothing matches", ariaLabel }: SearchableSelectProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [highlighted, setHighlighted] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const matching = needle ? options.filter((option) => `${option.label} ${option.detail ?? ""}`.toLowerCase().includes(needle)) : options;
    return newChoiceLabel && !needle ? [{ value: "__new__", label: newChoiceLabel, detail: undefined }, ...matching] : matching;
  }, [options, query, newChoiceLabel]);

  useEffect(() => { setHighlighted(0); }, [query, isOpen]);
  useEffect(() => {
    if (!isOpen) return undefined;
    const close = (event: MouseEvent) => { if (containerRef.current && !containerRef.current.contains(event.target as Node)) setIsOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [isOpen]);

  const chosen = options.find((option) => option.value === value) ?? null;
  const shownLabel = chosen ? `${chosen.label}${chosen.detail ? ` · ${chosen.detail}` : ""}` : (newChoiceLabel && value === null ? newChoiceLabel : placeholder);
  const pick = (optionValue: string) => { onChange(optionValue === "__new__" ? null : optionValue); setIsOpen(false); setQuery(""); };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowDown") { event.preventDefault(); setHighlighted((index) => Math.min(index + 1, Math.max(visible.length - 1, 0))); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setHighlighted((index) => Math.max(index - 1, 0)); }
    else if (event.key === "Enter" && visible[highlighted]) { event.preventDefault(); pick(visible[highlighted].value); }
    else if (event.key === "Escape") setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative min-w-0 max-w-full">
      <button type="button" aria-label={ariaLabel} aria-haspopup="listbox" aria-expanded={isOpen} aria-controls={listId} onClick={() => setIsOpen((open) => !open)} className={`${inputClass} flex min-w-0 max-w-full items-center justify-between gap-2 text-left`}>
        <span className={`min-w-0 flex-1 truncate ${chosen || (newChoiceLabel && value === null) ? "" : "text-text-soft"}`}>{shownLabel}</span>
        <ChevronDown size={14} className="shrink-0" aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="absolute z-20 mt-1 w-full rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
          <div className="relative mb-2">
            <Search size={14} className="pointer-events-none absolute left-2 top-2.5 text-text-soft" aria-hidden="true" />
            <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={onKeyDown} placeholder="Search" aria-label="Search the list" className={`${inputClass} pl-7`} />
          </div>
          <ul id={listId} role="listbox" className="max-h-56 overflow-auto">
            {visible.length === 0 && <li className="px-2 py-1.5 text-xs text-text-soft">{emptyMessage}</li>}
            {visible.map((option, index) => (
              <li key={option.value} role="option" aria-selected={option.value === value || (option.value === "__new__" && value === null)} onMouseEnter={() => setHighlighted(index)} onMouseDown={(event) => { event.preventDefault(); pick(option.value); }}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm ${index === highlighted ? "bg-[#E1F5EE]" : ""}`}>
                <span className="min-w-0"><span className="block truncate font-semibold">{option.label}</span>{option.detail && <span className="block truncate text-[11px] text-text-soft">{option.detail}</span>}</span>
                {option.value === value && <Check size={14} aria-hidden="true" />}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
