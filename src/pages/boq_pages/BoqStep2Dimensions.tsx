
// components/boq/BoqStep2Dimensions.tsx
import React, { useState, useEffect } from 'react';
import { Ruler, PlayCircle, ArrowRight, ArrowLeft, Loader2, Package, HardHat, ChevronDown } from 'lucide-react';
import {
  useGetBOQById,
  useSaveSectionInputs,
  useRunFormulaEngine,
  useAssignMaterialToLineItem,
  useAssignLabourToLabourItem,
} from '../../api_service/boq_api/boqApi';
// import { useGetMaterialCategoriesDropdown, useGetMaterialItemsDropdown } from '../material_api/materialItemApi';
// import { useGetLabourCategoriesDropdown, useGetLabourItemsDropdown } from '../labour_api/labourItemApi';
import { SearchSelect, type SelectOption } from '../../components/ui/SearchSelect';
import type { IBOQLabourItem } from '../../api_service/boq_api/boqApi';
import type { IBOQLineItem } from '../../api_service/boq_api/boqApi';


import { toast } from '../../components/ui/toast/Toast';
import { Button } from '../../components/ui/Button';
import { useGetMaterialCategoriesDropdown } from '../../api_service/material_api/materialCategoryApi';
import { useGetMaterialItemsDropdown } from '../../api_service/material_api/materialItemApi';
import { useGetLabourCategoriesDropdown } from '../../api_service/labour_api/labourCategoryApi';
import { useGetLabourItemsDropdown } from '../../api_service/labour_api/labourItemsApi';
import { BOQ_INPUT_FORMS } from './config/boqInputForms';

// // NOTE: assumes categoryId is present on the dropdown API response —
// // verify your MaterialItem/LabourItem dropdown endpoints actually return it
// interface MaterialItemDropdownWithCategory {
//   _id: string;
//   productName: string;
//   brand?: string;
//   unit: string;
//   currentRate: number;
//   categoryId: string;
// }
// interface LabourItemDropdownWithCategory {
//   _id: string;
//   role: string;
//   skillLevel: string;
//   rate: number;
//   categoryId: string;
// }

interface BoqStep2Props {
  boqId: string;
  onNextStep: () => void;
  onBack: () => void;
}

export const BoqStep2Dimensions: React.FC<BoqStep2Props> = ({ boqId, onNextStep, onBack }) => {
  const { data: boq, isLoading } = useGetBOQById(boqId);
  const { data: materialCategories } = useGetMaterialCategoriesDropdown();
  const { data: labourCategories } = useGetLabourCategoriesDropdown();

  const { mutateAsync: saveInputs } = useSaveSectionInputs();
  const { mutateAsync: runEngine, isPending: isRunning } = useRunFormulaEngine();
  const { mutateAsync: assignMaterial } = useAssignMaterialToLineItem();
  const { mutateAsync: assignLabour } = useAssignLabourToLabourItem();

  const [localInputs, setLocalInputs] = useState<Record<string, Record<string, string | number>>>({});
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  // tracks which material/labour category is currently selected per row, before an item is picked

  useEffect(() => {
    if (!boq) return;
    const seeded: Record<string, Record<string, string | number>> = {};
    boq.sections.forEach((s) => { seeded[s.sectionId] = s.inputs || {}; });
    setLocalInputs(seeded);
  }, [boq]);

  const handleFieldChange = (sectionId: string, fieldId: string, value: string) => {
    setLocalInputs((prev) => ({ ...prev, [sectionId]: { ...prev[sectionId], [fieldId]: value } }));
  };

  const handleSaveSectionInputs = async (sectionId: string) => {
    try {
      await saveInputs({ boqId, sectionId, inputs: localInputs[sectionId] || {} });
    } catch (error: any) {
      toast.error(error.message || 'Failed to save inputs');
    }
  };

  const handleRunEngine = async () => {
    const hasExistingAssignments = boq?.sections.some(
      (s) => s.lineItems.some((li) => li.materialItemId) || s.labours.some((la) => la.labourItemId)
    );
    if (hasExistingAssignments) {
      toast.error('Re-running will clear any materials/labour already assigned. Re-assign after this completes.');
    }
    try {
      for (const sectionId of Object.keys(localInputs)) {
        await saveInputs({ boqId, sectionId, inputs: localInputs[sectionId] });
      }
      await runEngine(boqId);
      toast.success('Quantities calculated. Assign materials and labour below.');
    } catch (error: any) {
      toast.error(error.message || 'Failed to run formula engine');
    }
  };

  const toggleSectionCollapse = (sectionId: string) => {
    setCollapsedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  };

  const handleAssignMaterial = async (sectionId: string, lineItemId: string, materialItemId: string) => {
    try {
      await assignMaterial({ boqId, sectionId, lineItemId, materialItemId });
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign material');
    }
  };

  const handleAssignLabour = async (sectionId: string, labourRowId: string, labourItemId: string) => {
    try {
      await assignLabour({ boqId, sectionId, labourRowId, labourItemId });
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign labour');
    }
  };

  if (isLoading || !boq) {
    return (
      <div className="flex justify-center items-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  const materialCategoryOptions = (materialCategories || []).map((c: any) => ({ label: c.categoryName, value: c._id }));
  const labourCategoryOptions = (labourCategories || []).map((c: any) => ({ label: c.categoryName, value: c._id }));

  return (
    <div className="flex flex-col gap-6 animate-in fade-in duration-300">
      {boq.sections.map((section) => {
        const form = BOQ_INPUT_FORMS[section.sectionId];
        const isCollapsed = collapsedSections.has(section.sectionId);
        const hasQuantities = section.lineItems.length > 0 || section.labours.length > 0;

        return (
          <div key={section.sectionId} className="bg-surface border border-border rounded-xl overflow-hidden">
            {/* ── DIMENSION INPUTS (always present, collapsible) ── */}
            <button
              type="button"
              onClick={() => toggleSectionCollapse(section.sectionId)}
              className="w-full flex items-center gap-2.5 p-4 border-b border-border bg-primary/5 text-left"
            >
              <Ruler className="w-4 h-4 text-primary shrink-0" />
              <h3 className="text-sm font-semibold text-heading flex-1">{section.sectionName}</h3>
              {hasQuantities && (
                <span className="text-sm font-mono font-semibold text-primary mr-2">
                  ₹{section.subtotal.toLocaleString('en-IN')}
                </span>
              )}
              <span className="text-xs text-muted font-mono">{section.sectionCode}</span>
              <ChevronDown className={`w-4 h-4 text-muted transition-transform ${isCollapsed ? '' : 'rotate-180'}`} />
            </button>

            {!isCollapsed && form && (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 border-b border-border">
                {form.fields.map((field) => (
                  <div key={field.id} className="flex flex-col gap-1.5">
                    {field.type === 'select' ? (
                      <SearchSelect
                        label={field.label}
                        placeholder="Select…"
                        options={field.options?.map((o) => ({ label: o.l, value: o.v })) || []}
                        value={localInputs[section.sectionId]?.[field.id] ?? null}
                        onChange={(opt) => {
                          handleFieldChange(section.sectionId, field.id, String(opt.value));
                          handleSaveSectionInputs(section.sectionId);
                        }}
                        isClearable={false}
                      />
                    ) : (
                      <>
                        <label className="text-xs font-medium text-muted">{field.label}</label>
                        <input
                          type="number"
                          className="border border-border rounded-lg px-3 py-2 text-sm bg-surface"
                          placeholder={field.placeholder}
                          value={localInputs[section.sectionId]?.[field.id] ?? ''}
                          onChange={(e) => handleFieldChange(section.sectionId, field.id, e.target.value)}
                          onBlur={() => handleSaveSectionInputs(section.sectionId)}
                        />
                        {field.hint && <span className="text-[11px] text-muted">{field.hint}</span>}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* ── MATERIAL LINE ITEMS (category → item cascade) ── */}
            {section.lineItems.map((item) => (
              <MaterialLineItemRow
                key={item._id}
                item={item}
                materialCategoryOptions={materialCategoryOptions}
                onAssign={(materialItemId) => handleAssignMaterial(section.sectionId, item._id, materialItemId)}
              />
            ))}

            {/* ── LABOUR ROWS (category → item cascade) ── */}
            {section.labours.map((labour) => (
              <LabourLineItemRow
                key={labour._id}
                labour={labour}
                labourCategoryOptions={labourCategoryOptions}
                onAssign={(labourItemId) => handleAssignLabour(section.sectionId, labour._id, labourItemId)}
              />
            ))}

          </div>
        );
      })}

      <div className="bg-navy text-white rounded-xl p-5 flex items-center justify-between">
        <span className="text-sm text-white/60 uppercase tracking-wide">Total BOQ Value (so far)</span>
        <span className="text-2xl font-mono font-semibold">₹{boq.totalCost.toLocaleString('en-IN')}</span>
      </div>

      <div className="flex justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleRunEngine} disabled={isRunning}>
            {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
            Run / Recalculate
          </Button>
          <Button variant="primary" onClick={onNextStep}>
            Next <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};




interface MaterialLineItemRowProps {
  item: IBOQLineItem;
  materialCategoryOptions: SelectOption[];
  onAssign: (materialItemId: string) => void;
}

export const MaterialLineItemRow: React.FC<MaterialLineItemRowProps> = ({
  item,
  materialCategoryOptions,
  onAssign,
}) => {
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const itemsQuery = useGetMaterialItemsDropdown(categoryId || undefined);
  // const { data: materialItems = [] } = useGetMaterialItemsDropdown(categoryId || undefined);
  const materialItems = itemsQuery?.data || [];

  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-3 px-4 py-3 border-b border-border last:border-b-0">
      <Package className="w-4 h-4 text-muted shrink-0 mb-2.5 hidden sm:block" />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-heading truncate">{item.description}</p>
        <p className="text-xs text-muted mb-1.5">{item.quantity} {item.unit}</p>
      </div>
      <div className="w-full sm:w-48">
        <SearchSelect
          placeholder="Category…"
          options={materialCategoryOptions}
          value={categoryId}
          onChange={(opt) => setCategoryId(String(opt.value))}
        />
      </div>
      <div className="w-full sm:w-56">
        <SearchSelect
          placeholder={categoryId ? 'Select product…' : 'Pick a category first'}
          options={materialItems?.map((m) => ({
            label: `${m.productName}${m.brand ? ` — ${m.brand}` : ''} (₹${m.currentRate}/${m.unit})`,
            value: m._id,
          }))}
          value={item.materialItemId ?? null}
          onChange={(opt) => onAssign(String(opt.value))}
          disabled={!categoryId}
        />
      </div>
      <span className="text-sm font-mono font-medium text-heading w-24 text-right shrink-0">
        {item.amount ? `₹${item.amount.toLocaleString('en-IN')}` : '—'}
      </span>
    </div>
  );
};




interface LabourLineItemRowProps {
  labour: IBOQLabourItem;
  labourCategoryOptions: SelectOption[];
  onAssign: (labourItemId: string) => void;
}

export const LabourLineItemRow: React.FC<LabourLineItemRowProps> = ({
  labour,
  labourCategoryOptions,
  onAssign,
}) => {
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const itemsQuery = useGetLabourItemsDropdown(categoryId || undefined);
  const labourItems = itemsQuery?.data || [];

  return (
    <div className="flex flex-col sm:flex-row sm:items-end gap-3 px-4 py-3 border-b border-border last:border-b-0 bg-warning/5">
      <HardHat className="w-4 h-4 text-muted shrink-0 mb-2.5 hidden sm:block" />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-heading truncate">{labour.description}</p>
        <p className="text-xs text-muted mb-1.5">{labour.quantity} {labour.unit} · suggested: {labour.labourType}</p>
      </div>
      <div className="w-full sm:w-48">
        <SearchSelect
          placeholder="Category…"
          options={labourCategoryOptions}
          value={categoryId}
          onChange={(opt) => setCategoryId(String(opt.value))}
        />
      </div>
      <div className="w-full sm:w-56">
        <SearchSelect
          placeholder={categoryId ? 'Select worker role…' : 'Pick a category first'}
          options={labourItems.map((l) => ({ label: `${l.role} (${l.skillLevel}) — ₹${l.rate}`, value: l._id }))}
          value={labour.labourItemId ?? null}
          onChange={(opt) => onAssign(String(opt.value))}
          disabled={!categoryId}
        />
      </div>
      <span className="text-sm font-mono font-medium text-heading w-24 text-right shrink-0">
        {labour.amount ? `₹${labour.amount.toLocaleString('en-IN')}` : '—'}
      </span>
    </div>
  );
};