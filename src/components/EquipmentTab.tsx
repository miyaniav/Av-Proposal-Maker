import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  ShoppingCart,
  Boxes,
  TrendingUp,
  Sparkles,
} from 'lucide-react';
import { EquipmentItem, EquipmentCategory, SourcingType, EventProject } from '../types/project';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface EquipmentTabProps {
  project: EventProject;
  onChange: (updated: EventProject) => void;
  onOpenAdvisor?: (query: string) => void;
}

const CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  audio: 'Audio & Acoustics',
  video: 'Video & LED Walls',
  lighting: 'Lighting & Atmosphere',
  staging: 'Staging & Drapery',
  rigging: 'Rigging & Motors',
  power: 'Power Distribution',
  comms: 'Wireless Intercom',
  misc: 'Production Consumables',
};

export const EquipmentTab: React.FC<EquipmentTabProps> = ({
  project,
  onChange,
  onOpenAdvisor,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const items = project.equipment;
  const filteredItems =
    selectedCategory === 'all'
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const handleUpdateItem = (updated: EquipmentItem) => {
    const updatedList = items.map((i) => (i.id === updated.id ? updated : i));
    onChange({
      ...project,
      equipment: updatedList,
    });
  };

  const handleDeleteItem = (id: string) => {
    const updatedList = items.filter((i) => i.id !== id);
    onChange({
      ...project,
      equipment: updatedList,
    });
  };

  const handleAddItem = (category: EquipmentCategory = 'video') => {
    const newItem: EquipmentItem = {
      id: `eq-${Date.now()}`,
      name: 'Custom Equipment Package',
      category,
      description: 'Technical production hardware',
      quantity: 1,
      showDays: project.showDays,
      sourcing: 'inventory',
      subrentDailyCost: 450,
      subrentVendorDays: project.showDays,
      subrentShippingPrep: 75,
      purchasePrice: 8500,
      estimatedUsefulLifeShows: 20,
      residualValuePercent: 30,
      allocatedShowCapEx: 300,
      inventoryPrepCost: 50,
      inventoryStandardBookRate: 500,
      clientDailyRate: 650,
      clientPackageDiscountPercent: 0,
    };

    onChange({
      ...project,
      equipment: [...items, newItem],
    });
  };

  const handleToggleSourcing = (item: EquipmentItem, newSource: SourcingType) => {
    handleUpdateItem({
      ...item,
      sourcing: newSource,
    });
  };

  const rentCount = items.filter((i) => i.sourcing === 'rent').length;
  const buyCount = items.filter((i) => i.sourcing === 'buy').length;
  const inventoryCount = items.filter((i) => i.sourcing === 'inventory').length;

  return (
    <div className="container max-w-5xl mx-auto space-y-10">
      {/* Editorial Title & Actions */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 02 / Gear Sourcing & Inventory
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
            Rent vs. Buy vs. Owned Inventory
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenAdvisor && (
              <button
                onClick={() =>
                  onOpenAdvisor('Analyze our Rent vs Buy vs Inventory sourcing mix for gear ROI.')
                }
                className="accent-btn-dark py-1.5 px-3"
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>AI Sourcing Audit</span>
              </button>
            )}

            <button
              onClick={() => handleAddItem()}
              className="accent-btn py-1.5 px-3"
            >
              <Plus className="w-3 h-3" />
              <span>Add Equipment</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3 Strategy Pillar Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sub-Rent Card */}
        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-amber-600 flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5" /> SUB-RENTAL (VENDOR)
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
              {rentCount} Items
            </span>
          </div>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {formatCurrency(project.financialSummary.equipmentSubrentalCost)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            External sub-rentals, vendor freight, and prep fees. Zero CapEx lockup.
          </p>
        </div>

        {/* Purchase Card */}
        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-blue-600 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> PURCHASE (CAPEX)
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              {buyCount} Items
            </span>
          </div>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {formatCurrency(project.financialSummary.equipmentPurchaseCapEx)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            Direct CapEx charged to this show amortized over useful show life.
          </p>
        </div>

        {/* Owned Inventory Card */}
        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-emerald-600 flex items-center gap-1.5">
              <Boxes className="w-3.5 h-3.5" /> OWNED INVENTORY
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              {inventoryCount} Items
            </span>
          </div>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {formatCurrency(project.financialSummary.equipmentInventoryPrepCost)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            Warehouse QC, testing, prep and wear fee. Maximum profit capture.
          </p>
        </div>
      </div>

      {/* Equipment Financial Bar */}
      <div className="luxury-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center divide-x divide-[var(--ink-faint)]">
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">TOTAL BILLED</span>
          <span className="mono text-sm font-bold text-[var(--ink)]">
            {formatCurrency(project.financialSummary.equipmentClientRevenue)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">DIRECT GEAR COST</span>
          <span className="mono text-sm font-bold text-[var(--ink)]">
            {formatCurrency(project.financialSummary.equipmentDirectCost)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">GROSS GEAR PROFIT</span>
          <span className="mono text-sm font-bold text-emerald-700">
            {formatCurrency(project.financialSummary.equipmentGrossProfit)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">EQUIPMENT MARGIN</span>
          <span className="mono text-sm font-bold text-[var(--accent)]">
            {formatPercent(project.financialSummary.equipmentMarginPercent)}
          </span>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--ink-faint)] pb-3">
        <button
          onClick={() => setSelectedCategory('all')}
          className={`mono text-[11px] px-3 py-1 rounded-full transition ${
            selectedCategory === 'all'
              ? 'bg-[var(--ink)] text-white font-bold'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink)] bg-white border border-[var(--ink-faint)]'
          }`}
        >
          All Items ({items.length})
        </button>
        {Object.entries(CATEGORY_LABELS).map(([catKey, label]) => {
          const count = items.filter((i) => i.category === catKey).length;
          if (count === 0 && selectedCategory !== catKey) return null;
          return (
            <button
              key={catKey}
              onClick={() => setSelectedCategory(catKey)}
              className={`mono text-[11px] px-3 py-1 rounded-full transition ${
                selectedCategory === catKey
                  ? 'bg-[var(--accent)] text-white font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] bg-white border border-[var(--ink-faint)]'
              }`}
            >
              {label.split(' ')[0]} ({count})
            </button>
          );
        })}
      </div>

      {/* Equipment Table */}
      <div className="luxury-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--bg)] text-[10px] font-bold text-[var(--ink-muted)] mono border-b border-[var(--ink-faint)]">
                <th className="py-3 px-4">Item & Specifications</th>
                <th className="py-3 px-2 text-center">Qty</th>
                <th className="py-3 px-2 text-center">Days</th>
                <th className="py-3 px-3 text-center">Sourcing Strategy</th>
                <th className="py-3 px-3 text-right">Direct Cost</th>
                <th className="py-3 px-3 text-right">Client Rate/Day</th>
                <th className="py-3 px-3 text-right">Total Invoiced</th>
                <th className="py-3 px-3 text-right">Margin</th>
                <th className="py-3 px-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ink-faint)] text-xs">
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 px-6 text-center">
                    <p className="serif text-2xl text-slate-900 mb-1">No equipment items added yet</p>
                    <p className="sans text-xs text-slate-500 mb-4">
                      Add audio, video, lighting, or staging gear to model Rent vs. Buy vs. Owned margins.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAddItem()}
                      className="accent-btn py-2 px-4 inline-flex"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add First Equipment Item</span>
                    </button>
                  </td>
                </tr>
              )}
              {filteredItems.map((item) => {
                const days = item.showDays || project.showDays || 1;
                const qty = item.quantity || 1;

                let itemCost = 0;
                if (item.sourcing === 'rent') {
                  itemCost =
                    item.subrentDailyCost * (item.subrentVendorDays || days) * qty +
                    (item.subrentShippingPrep || 0);
                } else if (item.sourcing === 'buy') {
                  itemCost = item.allocatedShowCapEx || 0;
                  if (!itemCost && item.purchasePrice > 0) {
                    const useful = item.estimatedUsefulLifeShows || 10;
                    itemCost = ((item.purchasePrice * (1 - (item.residualValuePercent || 0) / 100)) / useful) * qty;
                  }
                } else {
                  itemCost = (item.inventoryPrepCost || 25) * qty;
                }

                const discount = (item.clientPackageDiscountPercent || 0) / 100;
                const itemRev = item.clientDailyRate * qty * days * (1 - discount);
                const itemProfit = itemRev - itemCost;
                const itemMargin = itemRev > 0 ? (itemProfit / itemRev) * 100 : 0;

                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={item.name}
                        onChange={(e) => handleUpdateItem({ ...item, name: e.target.value })}
                        className="font-semibold text-slate-900 bg-transparent w-full border-b border-transparent hover:border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="mono text-[9px] px-1 py-0.2 rounded bg-slate-100 text-slate-600">
                          {item.category}
                        </span>
                        <input
                          type="text"
                          value={item.description || ''}
                          onChange={(e) => handleUpdateItem({ ...item, description: e.target.value })}
                          className="sans text-[11px] text-[var(--ink-muted)] bg-transparent w-full border-b border-transparent hover:border-[var(--ink-faint)] focus:outline-none"
                          placeholder="Technical notes..."
                        />
                      </div>
                    </td>

                    <td className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) =>
                          handleUpdateItem({ ...item, quantity: parseInt(e.target.value, 10) || 1 })
                        }
                        className="mono text-xs font-bold text-center w-12 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min="1"
                        value={item.showDays}
                        onChange={(e) =>
                          handleUpdateItem({ ...item, showDays: parseInt(e.target.value, 10) || 1 })
                        }
                        className="mono text-xs text-center w-10 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    {/* Sourcing Strategy Pills */}
                    <td className="py-3 px-3 text-center">
                      <div className="inline-flex rounded-full bg-[var(--bg)] p-0.5 border border-[var(--ink-faint)]">
                        <button
                          type="button"
                          onClick={() => handleToggleSourcing(item, 'rent')}
                          className={`mono text-[9px] px-2 py-0.5 rounded-full transition ${
                            item.sourcing === 'rent'
                              ? 'bg-amber-600 text-white font-bold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          Rent
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSourcing(item, 'buy')}
                          className={`mono text-[9px] px-2 py-0.5 rounded-full transition ${
                            item.sourcing === 'buy'
                              ? 'bg-blue-600 text-white font-bold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          Buy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSourcing(item, 'inventory')}
                          className={`mono text-[9px] px-2 py-0.5 rounded-full transition ${
                            item.sourcing === 'inventory'
                              ? 'bg-emerald-600 text-white font-bold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          Owned
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right mono font-semibold text-slate-800">
                      {formatCurrency(itemCost)}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min="0"
                        value={item.clientDailyRate}
                        onChange={(e) =>
                          handleUpdateItem({
                            ...item,
                            clientDailyRate: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="mono text-xs font-bold text-right w-16 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-3 text-right mono font-bold text-slate-900">
                      {formatCurrency(itemRev)}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <span className="mono text-[10px] font-bold text-[var(--accent)]">
                        {formatPercent(itemMargin)}
                      </span>
                    </td>

                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
