import React, { useMemo, useState } from 'react';
import { X, Plus, Trash2, Layers, Check, AlertCircle, Download } from 'lucide-react';
import {
  EquipmentBundle,
  EquipmentBundleCategory,
  EquipmentCategory,
  EquipmentItem,
  SourcingType,
} from '../types/project';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface EquipmentBundleModalProps {
  initialBundle: EquipmentBundle;
  isNew: boolean;
  projectEquipment: EquipmentItem[];
  onClose: () => void;
  onSave: (bundle: EquipmentBundle, isNew: boolean) => Promise<void>;
}

const BUNDLE_CATEGORIES: Array<{ value: EquipmentBundleCategory; label: string }> = [
  { value: 'audio', label: 'Audio & Acoustics' },
  { value: 'video', label: 'Video & Projection' },
  { value: 'lighting', label: 'Lighting & Atmosphere' },
  { value: 'staging', label: 'Staging & Drapery' },
  { value: 'rigging', label: 'Rigging & Motors' },
  { value: 'power', label: 'Power Distribution' },
  { value: 'comms', label: 'Comms & Broadcast' },
  { value: 'misc', label: 'Production Consumables' },
  { value: 'mixed', label: 'Multi-Discipline Turnkey' },
];

const ITEM_CATEGORIES: Array<{ value: EquipmentCategory; label: string }> = [
  { value: 'audio', label: 'Audio' },
  { value: 'video', label: 'Video' },
  { value: 'lighting', label: 'Lighting' },
  { value: 'staging', label: 'Staging' },
  { value: 'rigging', label: 'Rigging' },
  { value: 'power', label: 'Power' },
  { value: 'comms', label: 'Comms' },
  { value: 'misc', label: 'Misc' },
];

type BundleLineItem = Omit<EquipmentItem, 'id'>;

function createBlankLineItem(defaultCategory: EquipmentBundleCategory): BundleLineItem {
  const cat: EquipmentCategory = defaultCategory === 'mixed' ? 'audio' : defaultCategory;
  return {
    name: 'New Equipment Package Item',
    category: cat,
    description: '',
    quantity: 1,
    showDays: 1,
    sourcing: 'inventory',
    subrentDailyCost: 350,
    subrentVendorDays: 1,
    subrentShippingPrep: 50,
    purchasePrice: 5000,
    estimatedUsefulLifeShows: 25,
    residualValuePercent: 30,
    allocatedShowCapEx: 140,
    inventoryPrepCost: 45,
    inventoryStandardBookRate: 450,
    clientDailyRate: 550,
    clientPackageDiscountPercent: 0,
  };
}

function getItemDirectUnitCost(item: BundleLineItem): number {
  if (item.sourcing === 'rent') {
    return item.subrentDailyCost || 0;
  }
  if (item.sourcing === 'buy') {
    return item.allocatedShowCapEx || 0;
  }
  return item.inventoryPrepCost || 0;
}

export const EquipmentBundleModal: React.FC<EquipmentBundleModalProps> = ({
  initialBundle,
  isNew,
  projectEquipment,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initialBundle.name);
  const [category, setCategory] = useState<EquipmentBundleCategory>(initialBundle.category);
  const [description, setDescription] = useState(initialBundle.description || '');
  const [discountPercent, setDiscountPercent] = useState<number>(
    initialBundle.packageDiscountPercent || 0
  );
  const [items, setItems] = useState<BundleLineItem[]>(
    initialBundle.items.length > 0
      ? initialBundle.items.map((item) => ({ ...item }))
      : [createBlankLineItem(initialBundle.category)]
  );
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const summary = useMemo(() => {
    const discountFactor = 1 - Math.max(0, Math.min(100, discountPercent)) / 100;
    let grossDailyClient = 0;
    let netDailyClient = 0;
    let estDailyDirectCost = 0;

    for (const item of items) {
      const qty = Math.max(1, item.quantity || 1);
      const lineClient = (item.clientDailyRate || 0) * qty;
      grossDailyClient += lineClient;
      netDailyClient += lineClient * discountFactor;

      if (item.sourcing === 'rent') {
        estDailyDirectCost += (item.subrentDailyCost || 0) * qty + (item.subrentShippingPrep || 0);
      } else if (item.sourcing === 'buy') {
        estDailyDirectCost += item.allocatedShowCapEx || 0;
      } else {
        estDailyDirectCost += (item.inventoryPrepCost || 0) * qty;
      }
    }

    const marginPercent =
      netDailyClient > 0 ? ((netDailyClient - estDailyDirectCost) / netDailyClient) * 100 : 0;

    return {
      grossDailyClient,
      netDailyClient,
      estDailyDirectCost,
      marginPercent,
    };
  }, [items, discountPercent]);

  const handleUpdateLine = (index: number, patch: Partial<BundleLineItem>) => {
    setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, ...patch } : it)));
  };

  const handleDirectCostChange = (index: number, sourcing: SourcingType, value: number) => {
    const safeVal = Math.max(0, Number.isFinite(value) ? value : 0);
    if (sourcing === 'rent') {
      handleUpdateLine(index, { subrentDailyCost: safeVal });
    } else if (sourcing === 'buy') {
      handleUpdateLine(index, { allocatedShowCapEx: safeVal });
    } else {
      handleUpdateLine(index, { inventoryPrepCost: safeVal });
    }
  };

  const handleAddLine = () => {
    if (items.length >= 60) {
      setErrorMsg('Bundles are limited to a maximum of 60 line items.');
      return;
    }
    setErrorMsg(null);
    setItems((prev) => [...prev, createBlankLineItem(category)]);
  };

  const handleRemoveLine = (index: number) => {
    if (items.length <= 1) {
      setErrorMsg('A bundle must contain at least 1 equipment line item.');
      return;
    }
    setErrorMsg(null);
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleImportProjectGear = () => {
    if (projectEquipment.length === 0) return;
    setErrorMsg(null);
    const imported: BundleLineItem[] = projectEquipment.slice(0, 60).map(({ id: _id, ...rest }) => ({
      ...rest,
      showDays: 1,
      subrentVendorDays: 1,
    }));
    setItems(imported);
    const categories = new Set(imported.map((i) => i.category));
    if (categories.size === 1) {
      setCategory(imported[0].category);
    } else if (categories.size > 1) {
      setCategory('mixed');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMsg('Please enter a bundle name.');
      return;
    }
    if (trimmedName.length > 140) {
      setErrorMsg('Bundle name must be 140 characters or fewer.');
      return;
    }
    if (items.length === 0) {
      setErrorMsg('Add at least one equipment item to save this bundle.');
      return;
    }
    for (let i = 0; i < items.length; i++) {
      if (!items[i].name.trim()) {
        setErrorMsg(`Line item #${i + 1} needs a name.`);
        return;
      }
    }

    const cleanDiscount = Math.max(0, Math.min(100, Number(discountPercent) || 0));
    const bundlePayload: EquipmentBundle = {
      ...initialBundle,
      name: trimmedName,
      category,
      description: description.trim().slice(0, 400),
      packageDiscountPercent: cleanDiscount,
      items: items.slice(0, 60).map((it) => ({
        ...it,
        name: it.name.trim().slice(0, 140),
        description: (it.description || '').trim().slice(0, 250),
        quantity: Math.max(1, Math.round(Number(it.quantity) || 1)),
        showDays: 1,
        subrentVendorDays: 1,
        clientDailyRate: Math.max(0, Number(it.clientDailyRate) || 0),
        clientPackageDiscountPercent: cleanDiscount,
      })),
      isBuiltIn: false,
    };

    setIsSaving(true);
    setErrorMsg(null);
    try {
      await onSave(bundlePayload, isNew);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to save equipment bundle. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bundle-modal-title"
    >
      <div className="bg-[var(--bg)] border border-[var(--ink-faint)] rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-white border-b border-[var(--ink-faint)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-md bg-[var(--accent)]/10 text-[var(--accent)] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <p className="mono text-[10px] font-bold text-[var(--accent)] tracking-widest">
                {isNew ? 'Create Studio Package' : 'Edit Equipment Package'}
              </p>
              <h2 id="bundle-modal-title" className="serif text-2xl font-medium text-[var(--ink)]">
                {isNew ? 'New Equipment Bundle' : initialBundle.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[var(--ink-muted)] hover:text-[var(--ink)] transition cursor-pointer"
            aria-label="Close bundle editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {errorMsg && (
            <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Bundle Metadata */}
          <div className="luxury-card p-5 grid grid-cols-1 sm:grid-cols-12 gap-4">
            <div className="sm:col-span-6">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)] block mb-1.5">
                Package Name *
              </label>
              <input
                type="text"
                value={name}
                maxLength={140}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Arena Concert Line Array Rig"
                className="w-full px-3 py-2 text-sm bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)]"
                required
              />
            </div>

            <div className="sm:col-span-4">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)] block mb-1.5">
                Primary Setup Type
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EquipmentBundleCategory)}
                className="w-full px-3 py-2 text-sm bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)]"
              >
                {BUNDLE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)] block mb-1.5">
                Pkg Discount %
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={0.5}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="sm:col-span-12">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)] block mb-1.5">
                Technical Scope & Usage Notes
              </label>
              <textarea
                rows={2}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Room capacity, signal flow, rigging/power prerequisites, or included accessories..."
                className="w-full px-3 py-2 text-xs bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {/* Line Items Section */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="mono text-xs font-bold text-[var(--ink)]">
                  Included Gear Line Items ({items.length}/60)
                </h3>
                <p className="sans text-[11px] text-[var(--ink-muted)]">
                  Applied bundles automatically scale to the active project show days.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {projectEquipment.length > 0 && (
                  <button
                    type="button"
                    onClick={handleImportProjectGear}
                    className="mono text-[10px] px-3 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--accent)] transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    <span>Load From Current Show ({projectEquipment.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="accent-btn py-1.5 px-3"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Gear Row</span>
                </button>
              </div>
            </div>

            <div className="luxury-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[var(--bg)] mono text-[10px] font-bold text-[var(--ink-muted)] border-b border-[var(--ink-faint)]">
                      <th className="py-2.5 px-3">Equipment Item & Notes</th>
                      <th className="py-2.5 px-2">Category</th>
                      <th className="py-2.5 px-2 text-center">Qty</th>
                      <th className="py-2.5 px-2">Sourcing</th>
                      <th className="py-2.5 px-2 text-right">Unit Cost</th>
                      <th className="py-2.5 px-2 text-right">Client / Day</th>
                      <th className="py-2.5 px-2 text-center">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ink-faint)] text-xs">
                    {items.map((item, idx) => (
                      <tr key={idx} className="bg-white">
                        <td className="py-2.5 px-3 min-w-[220px]">
                          <input
                            type="text"
                            maxLength={140}
                            value={item.name}
                            onChange={(e) => handleUpdateLine(idx, { name: e.target.value })}
                            placeholder="Gear name..."
                            className="w-full font-semibold text-slate-900 bg-transparent border-b border-transparent focus:border-[var(--accent)] focus:outline-none"
                          />
                          <input
                            type="text"
                            maxLength={250}
                            value={item.description || ''}
                            onChange={(e) => handleUpdateLine(idx, { description: e.target.value })}
                            placeholder="Specs or notes..."
                            className="w-full text-[11px] text-[var(--ink-muted)] bg-transparent mt-0.5 focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <select
                            value={item.category}
                            onChange={(e) =>
                              handleUpdateLine(idx, { category: e.target.value as EquipmentCategory })
                            }
                            className="text-xs bg-slate-50 border border-[var(--ink-faint)] rounded px-2 py-1 focus:outline-none"
                          >
                            {ITEM_CATEGORIES.map((c) => (
                              <option key={c.value} value={c.value}>
                                {c.label}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              handleUpdateLine(idx, {
                                quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                              })
                            }
                            className="mono tabular-nums text-xs text-center w-14 border-b border-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-2">
                          <select
                            value={item.sourcing}
                            onChange={(e) =>
                              handleUpdateLine(idx, { sourcing: e.target.value as SourcingType })
                            }
                            className="text-xs bg-slate-50 border border-[var(--ink-faint)] rounded px-2 py-1 focus:outline-none"
                          >
                            <option value="inventory">Owned</option>
                            <option value="rent">Sub-Rent</option>
                            <option value="buy">CapEx Buy</option>
                          </select>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <input
                            type="number"
                            min={0}
                            value={getItemDirectUnitCost(item)}
                            onChange={(e) =>
                              handleDirectCostChange(
                                idx,
                                item.sourcing,
                                parseFloat(e.target.value) || 0
                              )
                            }
                            className="mono tabular-nums text-xs text-right w-20 border-b border-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <input
                            type="number"
                            min={0}
                            value={item.clientDailyRate}
                            onChange={(e) =>
                              handleUpdateLine(idx, {
                                clientDailyRate: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="mono tabular-nums text-xs font-bold text-right w-20 border-b border-[var(--ink-faint)] focus:border-[var(--accent)] focus:outline-none"
                          />
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(idx)}
                            className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                            aria-label={`Remove line item ${idx + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Live Daily Summary Footer */}
          <div className="luxury-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white">
            <div className="flex flex-wrap items-center gap-6 mono text-[11px] tabular-nums">
              <div>
                <span className="text-[var(--ink-muted)] block text-[9px]">CLIENT RATE / DAY</span>
                <span className="font-bold text-[var(--ink)]">
                  {formatCurrency(summary.netDailyClient)}
                </span>
                {discountPercent > 0 && (
                  <span className="ml-1.5 text-[10px] text-[var(--ink-muted)] line-through">
                    {formatCurrency(summary.grossDailyClient)}
                  </span>
                )}
              </div>
              <div>
                <span className="text-[var(--ink-muted)] block text-[9px]">EST. DIRECT COST / DAY</span>
                <span className="font-bold text-[var(--ink)]">
                  {formatCurrency(summary.estDailyDirectCost)}
                </span>
              </div>
              <div>
                <span className="text-[var(--ink-muted)] block text-[9px]">EST. GEAR MARGIN</span>
                <span className="font-bold text-[var(--accent)]">
                  {formatPercent(summary.marginPercent)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="mono text-[11px] px-4 py-2 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:bg-slate-50 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="accent-btn py-2 px-5 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSaving ? 'Saving...' : isNew ? 'Save Bundle' : 'Update Bundle'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
