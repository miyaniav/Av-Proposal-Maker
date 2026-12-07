import React, { useState } from 'react';
import {
  History,
  Camera,
  ArrowRight,
  ArrowLeftRight,
  GitCompare,
  RotateCcw,
  Trash2,
  Copy,
  Check,
  Sparkles,
  Calendar,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Layers,
  Users,
  Truck,
  Building,
  AlertCircle,
  HelpCircle,
  FileText,
} from 'lucide-react';
import { EventProject, ProjectSnapshot, EquipmentItem, LaborItem } from '../types/project';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface VersionsTabProps {
  project: EventProject;
  onChange: (updated: EventProject) => void;
  onOpenAdvisor?: (query: string) => void;
  onOpenSaveModal: () => void;
}

export const VersionsTab: React.FC<VersionsTabProps> = ({
  project,
  onChange,
  onOpenAdvisor,
  onOpenSaveModal,
}) => {
  const versions = project.versions || [];
  const [subTab, setSubTab] = useState<'timeline' | 'compare'>('timeline');

  // Comparison selections: 'current' means the live working state
  const [versionAId, setVersionAId] = useState<string>('current');
  const [versionBId, setVersionBId] = useState<string>(
    versions[0]?.id || 'current'
  );

  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [restoreConfirmId, setRestoreConfirmId] = useState<string | null>(null);

  // Helper to extract data object for comparison
  const getDataForId = (id: string) => {
    if (id === 'current') {
      return {
        id: 'current',
        name: 'Active Working State (Current Draft)',
        createdAt: project.updatedAt,
        notes: 'Current in-progress edits and live calculations',
        equipment: project.equipment,
        labor: project.labor,
        travel: project.travel,
        commissions: project.commissions,
        taxes: project.taxes,
        financialSummary: project.financialSummary,
        showDays: project.showDays,
        loadInDays: project.loadInDays,
      };
    }
    const found = versions.find((v) => v.id === id);
    if (!found) {
      return getDataForId('current');
    }
    return found;
  };

  const dataA = getDataForId(versionAId);
  const dataB = getDataForId(versionBId);

  // Restore a snapshot into active project
  const handleRestoreSnapshot = (snapshot: ProjectSnapshot) => {
    const updated: EventProject = {
      ...project,
      equipment: JSON.parse(JSON.stringify(snapshot.equipment)),
      labor: JSON.parse(JSON.stringify(snapshot.labor)),
      travel: JSON.parse(JSON.stringify(snapshot.travel)),
      commissions: JSON.parse(JSON.stringify(snapshot.commissions)),
      taxes: JSON.parse(JSON.stringify(snapshot.taxes)),
      proposal: JSON.parse(JSON.stringify(snapshot.proposal)),
      financialSummary: JSON.parse(JSON.stringify(snapshot.financialSummary)),
      showDays: snapshot.showDays,
      loadInDays: snapshot.loadInDays,
      attendeeCount: snapshot.attendeeCount,
      targetMargin: snapshot.targetMargin,
      activeVersionId: snapshot.id,
      updatedAt: new Date().toISOString(),
    };
    onChange(updated);
    setRestoreConfirmId(null);
  };

  // Delete a snapshot
  const handleDeleteSnapshot = (id: string) => {
    const filtered = versions.filter((v) => v.id !== id);
    onChange({
      ...project,
      versions: filtered,
    });
    if (versionBId === id) {
      setVersionBId(filtered[0]?.id || 'current');
    }
  };

  // Duplicate a snapshot as a new iteration
  const handleDuplicateSnapshot = (snapshot: ProjectSnapshot) => {
    const nextNum = (versions.length || 0) + 1;
    const duplicated: ProjectSnapshot = {
      ...JSON.parse(JSON.stringify(snapshot)),
      id: `snap-${Date.now()}`,
      versionNumber: nextNum,
      name: `v${nextNum}.0 - Copy of ${snapshot.name}`,
      createdAt: new Date().toISOString(),
    };
    onChange({
      ...project,
      versions: [duplicated, ...versions],
    });
  };

  // AI Version Comparison Analysis
  const handleRunAiComparison = async () => {
    if (!onOpenAdvisor) return;
    const summaryPrompt = `Compare these two proposal budget iterations for "${project.name}":
Iteration A (${dataA.name}):
- Client Invoice: ${formatCurrency(dataA.financialSummary.totalClientInvoice)}
- Net Profit: ${formatCurrency(dataA.financialSummary.netProfit)} (${formatPercent(dataA.financialSummary.netMarginPercent)} margin)
- Direct Costs: ${formatCurrency(dataA.financialSummary.totalDirectCosts)}
- Equipment Sourcing: ${dataA.equipment.length} items (Rent: ${dataA.equipment.filter((e) => e.sourcing === 'rent').length}, Buy: ${dataA.equipment.filter((e) => e.sourcing === 'buy').length}, Inventory: ${dataA.equipment.filter((e) => e.sourcing === 'inventory').length})
- Labor Crew: ${dataA.labor.reduce((a, c) => a + c.crewCount, 0)} pax (W2: ${dataA.labor.filter((l) => l.type === 'w2').length}, 1099: ${dataA.labor.filter((l) => l.type === '1099').length})

Iteration B (${dataB.name}):
- Client Invoice: ${formatCurrency(dataB.financialSummary.totalClientInvoice)}
- Net Profit: ${formatCurrency(dataB.financialSummary.netProfit)} (${formatPercent(dataB.financialSummary.netMarginPercent)} margin)
- Direct Costs: ${formatCurrency(dataB.financialSummary.totalDirectCosts)}
- Equipment Sourcing: ${dataB.equipment.length} items (Rent: ${dataB.equipment.filter((e) => e.sourcing === 'rent').length}, Buy: ${dataB.equipment.filter((e) => e.sourcing === 'buy').length}, Inventory: ${dataB.equipment.filter((e) => e.sourcing === 'inventory').length})
- Labor Crew: ${dataB.labor.reduce((a, c) => a + c.crewCount, 0)} pax (W2: ${dataB.labor.filter((l) => l.type === 'w2').length}, 1099: ${dataB.labor.filter((l) => l.type === '1099').length})

Please provide an executive CTO & production accountant assessment:
1. Which iteration offers a healthier risk-adjusted margin and lower capital exposure?
2. How does the client's perceived value differ between the two options?
3. Recommended negotiation strategy if the meeting planner asks for a 10% discount on Iteration A.`;

    onOpenAdvisor(summaryPrompt);
  };

  // Compute Delta between Version A and Version B (Delta = B - A)
  const invoiceDelta =
    dataB.financialSummary.totalClientInvoice -
    dataA.financialSummary.totalClientInvoice;
  const costDelta =
    dataB.financialSummary.totalDirectCosts -
    dataA.financialSummary.totalDirectCosts;
  const profitDelta =
    dataB.financialSummary.netProfit - dataA.financialSummary.netProfit;
  const marginDelta =
    dataB.financialSummary.netMarginPercent -
    dataA.financialSummary.netMarginPercent;
  const commissionDelta =
    dataB.financialSummary.totalCommissionsCost -
    dataA.financialSummary.totalCommissionsCost;
  const taxDelta =
    dataB.financialSummary.totalStateAndLocalTaxes -
    dataA.financialSummary.totalStateAndLocalTaxes;

  return (
    <div className="container max-w-5xl mx-auto space-y-10">
      {/* Editorial Title & Actions */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 07 / Budget Iterations & Version Control
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
              Proposal Versions & Comparison
            </h1>
            <p className="sans text-xs text-[var(--ink-muted)] mt-1">
              Freeze immutable proposal snapshots and compare budget iterations side-by-side.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={onOpenSaveModal}
              className="accent-btn py-2 px-4 flex items-center gap-2"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Save Current Snapshot</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-mode Navigation Pills */}
      <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSubTab('timeline')}
            className={`mono text-xs px-4 py-1.5 rounded-full transition flex items-center gap-1.5 ${
              subTab === 'timeline'
                ? 'bg-[var(--ink)] text-white font-bold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)] bg-white border border-[var(--ink-faint)]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Timeline & Snapshots ({versions.length})</span>
          </button>

          <button
            onClick={() => setSubTab('compare')}
            className={`mono text-xs px-4 py-1.5 rounded-full transition flex items-center gap-1.5 ${
              subTab === 'compare'
                ? 'bg-[var(--accent)] text-white font-bold'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)] bg-white border border-[var(--ink-faint)]'
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            <span>Side-by-Side Comparator</span>
          </button>
        </div>

        {subTab === 'compare' && onOpenAdvisor && (
          <button
            onClick={handleRunAiComparison}
            className="accent-btn-dark py-1.5 px-3 text-xs flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>AI Tradeoff Analysis</span>
          </button>
        )}
      </div>

      {/* SUB-MODE 1: TIMELINE & SNAPSHOTS */}
      {subTab === 'timeline' && (
        <div className="space-y-6">
          {/* Active Live Draft Card */}
          <div className="luxury-card p-6 border-l-4 border-indigo-500 bg-white shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--ink-faint)] pb-3">
              <div>
                <span className="mono text-[10px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  ACTIVE WORKING DRAFT
                </span>
                <h3 className="serif text-xl font-semibold text-slate-950 mt-1">
                  Current Project State
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span className="mono text-[11px] text-[var(--ink-muted)]">
                  Last updated: {new Date(project.updatedAt).toLocaleTimeString()}
                </span>
                <button
                  onClick={onOpenSaveModal}
                  className="accent-btn-dark py-1 px-3 text-xs"
                >
                  <Camera className="w-3 h-3" />
                  <span>Snapshot This</span>
                </button>
              </div>
            </div>

            {/* Live Financial Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center p-3 bg-[var(--bg)] rounded border border-[var(--ink-faint)]">
              <div>
                <span className="mono text-[9px] text-[var(--ink-muted)] block">INVOICE</span>
                <span className="mono text-xs font-bold text-slate-900">
                  {formatCurrency(project.financialSummary.totalClientInvoice)}
                </span>
              </div>
              <div>
                <span className="mono text-[9px] text-[var(--ink-muted)] block">NET MARGIN</span>
                <span className="mono text-xs font-bold text-[var(--accent)]">
                  {formatPercent(project.financialSummary.netMarginPercent)}
                </span>
              </div>
              <div>
                <span className="mono text-[9px] text-[var(--ink-muted)] block">DIRECT COSTS</span>
                <span className="mono text-xs font-bold text-slate-700">
                  {formatCurrency(project.financialSummary.totalDirectCosts)}
                </span>
              </div>
              <div>
                <span className="mono text-[9px] text-[var(--ink-muted)] block">NET PROFIT</span>
                <span className="mono text-xs font-bold text-emerald-700">
                  {formatCurrency(project.financialSummary.netProfit)}
                </span>
              </div>
            </div>
          </div>

          {/* List of Saved Snapshots */}
          {versions.length === 0 ? (
            <div className="luxury-card p-12 text-center space-y-3">
              <Camera className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="serif text-2xl font-semibold text-[var(--ink)]">
                No Snapshots Captured Yet
              </h3>
              <p className="sans text-xs text-[var(--ink-muted)] max-w-md mx-auto">
                Snapshots allow you to freeze iterations of this proposal (e.g. "v1.0 Sub-rental Heavy", "v2.0 15% Budget Cut") and compare them side-by-side.
              </p>
              <button
                onClick={onOpenSaveModal}
                className="accent-btn py-2 px-5 text-xs mx-auto mt-2"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Save Your First Snapshot</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <span className="mono text-[10px] font-bold text-[var(--ink-muted)] tracking-wider block">
                SAVED PROPOSAL ITERATIONS ({versions.length})
              </span>

              {versions.map((snap) => {
                const rentCount = snap.equipment.filter((e) => e.sourcing === 'rent').length;
                const buyCount = snap.equipment.filter((e) => e.sourcing === 'buy').length;
                const invCount = snap.equipment.filter((e) => e.sourcing === 'inventory').length;
                const crewCount = snap.labor.reduce((a, c) => a + c.crewCount, 0);

                const isConfirmingRestore = restoreConfirmId === snap.id;

                return (
                  <div
                    key={snap.id}
                    className="luxury-card p-6 bg-white space-y-4 border border-[var(--ink-faint)] hover:border-slate-400 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[var(--ink-faint)] pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="mono text-[11px] font-bold bg-slate-900 text-white px-2.5 py-0.5 rounded">
                            {snap.name.split(' ')[0] || `v${snap.versionNumber}.0`}
                          </span>
                          <h4 className="serif text-xl font-semibold text-slate-950">
                            {snap.name}
                          </h4>
                        </div>
                        {snap.notes && (
                          <p className="sans text-xs text-[var(--ink-muted)] mt-1 italic">
                            "{snap.notes}"
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="mono text-[10px] text-[var(--ink-muted)] mr-2">
                          {new Date(snap.createdAt).toLocaleDateString()} at{' '}
                          {new Date(snap.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>

                        {isConfirmingRestore ? (
                          <div className="flex items-center gap-1.5 bg-amber-50 p-1 rounded border border-amber-200">
                            <span className="mono text-[10px] text-amber-900 font-bold px-1">
                              Restore this version?
                            </span>
                            <button
                              onClick={() => handleRestoreSnapshot(snap)}
                              className="mono text-[10px] font-bold bg-amber-600 text-white px-2 py-0.5 rounded hover:bg-amber-700"
                            >
                              Yes, Load
                            </button>
                            <button
                              onClick={() => setRestoreConfirmId(null)}
                              className="mono text-[10px] text-slate-600 px-1 hover:underline"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setRestoreConfirmId(snap.id)}
                            className="mono text-[10px] font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded transition flex items-center gap-1"
                            title="Load this snapshot into working project"
                          >
                            <RotateCcw className="w-3 h-3 text-slate-500" />
                            <span>Restore</span>
                          </button>
                        )}

                        <button
                          onClick={() => {
                            setVersionAId('current');
                            setVersionBId(snap.id);
                            setSubTab('compare');
                          }}
                          className="mono text-[10px] font-bold text-[var(--accent)] bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded transition flex items-center gap-1"
                          title="Compare against Current Working State"
                        >
                          <GitCompare className="w-3 h-3" />
                          <span>Compare</span>
                        </button>

                        <button
                          onClick={() => handleDuplicateSnapshot(snap)}
                          className="p-1.5 text-slate-400 hover:text-slate-800 rounded transition"
                          title="Duplicate as new snapshot"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDeleteSnapshot(snap.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded transition"
                          title="Delete snapshot"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Snapshot Metrics Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center p-3 bg-[var(--bg)] rounded border border-[var(--ink-faint)]">
                      <div>
                        <span className="mono text-[9px] text-[var(--ink-muted)] block">INVOICE</span>
                        <span className="mono text-xs font-bold text-slate-900">
                          {formatCurrency(snap.financialSummary.totalClientInvoice)}
                        </span>
                      </div>
                      <div>
                        <span className="mono text-[9px] text-[var(--ink-muted)] block">MARGIN</span>
                        <span className="mono text-xs font-bold text-[var(--accent)]">
                          {formatPercent(snap.financialSummary.netMarginPercent)}
                        </span>
                      </div>
                      <div>
                        <span className="mono text-[9px] text-[var(--ink-muted)] block">NET PROFIT</span>
                        <span className="mono text-xs font-bold text-emerald-700">
                          {formatCurrency(snap.financialSummary.netProfit)}
                        </span>
                      </div>
                      <div>
                        <span className="mono text-[9px] text-[var(--ink-muted)] block">GEAR SOURCING</span>
                        <span className="mono text-[10px] text-slate-700">
                          {rentCount} Rent • {buyCount} Buy • {invCount} Inv
                        </span>
                      </div>
                      <div>
                        <span className="mono text-[9px] text-[var(--ink-muted)] block">CREW</span>
                        <span className="mono text-xs font-bold text-slate-700">
                          {crewCount} Techs ({snap.showDays} days)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-MODE 2: SIDE-BY-SIDE BUDGET COMPARATOR */}
      {subTab === 'compare' && (
        <div className="space-y-8">
          {/* Comparison Selectors Bar */}
          <div className="luxury-card p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-white">
            {/* Version A Selector */}
            <div className="space-y-1.5">
              <span className="mono text-[10px] font-bold text-slate-500 uppercase">
                BASELINE (VERSION A)
              </span>
              <select
                value={versionAId}
                onChange={(e) => setVersionAId(e.target.value)}
                className="mono text-xs font-semibold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-2 focus:outline-none cursor-pointer"
              >
                <option value="current">Current Active Working State</option>
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({new Date(v.createdAt).toLocaleDateString()})
                  </option>
                ))}
              </select>
              <p className="sans text-[11px] text-[var(--ink-muted)]">
                {dataA.notes || 'Baseline proposal budget'}
              </p>
            </div>

            {/* Version B Selector */}
            <div className="space-y-1.5">
              <span className="mono text-[10px] font-bold text-[var(--accent)] uppercase">
                COMPARISON (VERSION B)
              </span>
              <select
                value={versionBId}
                onChange={(e) => setVersionBId(e.target.value)}
                className="mono text-xs font-semibold w-full bg-[var(--bg)] border border-[var(--accent)] rounded p-2 focus:outline-none cursor-pointer"
              >
                <option value="current">Current Active Working State</option>
                {versions.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({new Date(v.createdAt).toLocaleDateString()})
                  </option>
                ))}
              </select>
              <p className="sans text-[11px] text-[var(--ink-muted)]">
                {dataB.notes || 'Target proposal budget iteration'}
              </p>
            </div>
          </div>

          {/* Variance KPI Cards (Delta = B - A) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Invoice Variance */}
            <div className="luxury-card p-5 space-y-1">
              <span className="mono text-[10px] text-[var(--ink-muted)] block">
                CLIENT INVOICE DELTA
              </span>
              <div className="serif text-2xl font-semibold text-slate-950 flex items-center justify-between">
                <span>{formatCurrency(dataB.financialSummary.totalClientInvoice)}</span>
                <span
                  className={`mono text-xs font-bold px-2 py-0.5 rounded ${
                    invoiceDelta > 0
                      ? 'bg-indigo-50 text-indigo-700'
                      : invoiceDelta < 0
                      ? 'bg-amber-50 text-amber-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {invoiceDelta >= 0 ? `+${formatCurrency(invoiceDelta)}` : formatCurrency(invoiceDelta)}
                </span>
              </div>
              <p className="mono text-[10px] text-[var(--ink-muted)]">
                Base: {formatCurrency(dataA.financialSummary.totalClientInvoice)}
              </p>
            </div>

            {/* Net Margin Variance */}
            <div className="luxury-card p-5 space-y-1">
              <span className="mono text-[10px] text-[var(--ink-muted)] block">
                NET MARGIN DELTA
              </span>
              <div className="serif text-2xl font-semibold text-[var(--accent)] flex items-center justify-between">
                <span>{formatPercent(dataB.financialSummary.netMarginPercent)}</span>
                <span
                  className={`mono text-xs font-bold px-2 py-0.5 rounded ${
                    marginDelta > 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : marginDelta < 0
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {marginDelta >= 0 ? `+${marginDelta.toFixed(1)}%` : `${marginDelta.toFixed(1)}%`}
                </span>
              </div>
              <p className="mono text-[10px] text-[var(--ink-muted)]">
                Base: {formatPercent(dataA.financialSummary.netMarginPercent)}
              </p>
            </div>

            {/* Direct Costs Variance */}
            <div className="luxury-card p-5 space-y-1">
              <span className="mono text-[10px] text-[var(--ink-muted)] block">
                DIRECT COST DELTA
              </span>
              <div className="serif text-2xl font-semibold text-slate-800 flex items-center justify-between">
                <span>{formatCurrency(dataB.financialSummary.totalDirectCosts)}</span>
                <span
                  className={`mono text-xs font-bold px-2 py-0.5 rounded ${
                    costDelta < 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : costDelta > 0
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {costDelta >= 0 ? `+${formatCurrency(costDelta)}` : formatCurrency(costDelta)}
                </span>
              </div>
              <p className="mono text-[10px] text-[var(--ink-muted)]">
                Base: {formatCurrency(dataA.financialSummary.totalDirectCosts)}
              </p>
            </div>

            {/* Net Profit Variance */}
            <div className="luxury-card p-5 space-y-1">
              <span className="mono text-[10px] text-[var(--ink-muted)] block">
                NET PROFIT DELTA
              </span>
              <div className="serif text-2xl font-semibold text-emerald-700 flex items-center justify-between">
                <span>{formatCurrency(dataB.financialSummary.netProfit)}</span>
                <span
                  className={`mono text-xs font-bold px-2 py-0.5 rounded ${
                    profitDelta > 0
                      ? 'bg-emerald-50 text-emerald-700'
                      : profitDelta < 0
                      ? 'bg-rose-50 text-rose-700'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {profitDelta >= 0 ? `+${formatCurrency(profitDelta)}` : formatCurrency(profitDelta)}
                </span>
              </div>
              <p className="mono text-[10px] text-[var(--ink-muted)]">
                Base: {formatCurrency(dataA.financialSummary.netProfit)}
              </p>
            </div>
          </div>

          {/* Detailed Side-by-Side Financial Waterfall Diff Table */}
          <div className="luxury-card overflow-hidden">
            <div className="p-4 bg-[var(--bg)] border-b border-[var(--ink-faint)] flex items-center justify-between">
              <h4 className="serif text-xl font-semibold text-slate-950">
                P&L Financial Variance Matrix
              </h4>
              <span className="mono text-[10px] text-[var(--ink-muted)]">
                Comparing {dataA.name.split(' ')[0]} vs {dataB.name.split(' ')[0]}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-white mono text-[10px] text-[var(--ink-muted)] border-b border-[var(--ink-faint)]">
                    <th className="py-2.5 px-4">Line Item / Schedule</th>
                    <th className="py-2.5 px-4 text-right">Version A ({dataA.name.split(' ')[0]})</th>
                    <th className="py-2.5 px-4 text-right">Version B ({dataB.name.split(' ')[0]})</th>
                    <th className="py-2.5 px-4 text-right">Variance ($)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--ink-faint)] mono">
                  {/* Revenue */}
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      Equipment Billed
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.equipmentClientRevenue)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900 font-bold">
                      {formatCurrency(dataB.financialSummary.equipmentClientRevenue)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-indigo-700">
                      {dataB.financialSummary.equipmentClientRevenue - dataA.financialSummary.equipmentClientRevenue >= 0 ? '+' : ''}
                      {formatCurrency(dataB.financialSummary.equipmentClientRevenue - dataA.financialSummary.equipmentClientRevenue)}
                    </td>
                  </tr>

                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      Labor Billed
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.laborClientRevenue)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900 font-bold">
                      {formatCurrency(dataB.financialSummary.laborClientRevenue)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-indigo-700">
                      {dataB.financialSummary.laborClientRevenue - dataA.financialSummary.laborClientRevenue >= 0 ? '+' : ''}
                      {formatCurrency(dataB.financialSummary.laborClientRevenue - dataA.financialSummary.laborClientRevenue)}
                    </td>
                  </tr>

                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-900">
                      Travel & Trucking Billed
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.travelClientRevenue)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900 font-bold">
                      {formatCurrency(dataB.financialSummary.travelClientRevenue)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-indigo-700">
                      {dataB.financialSummary.travelClientRevenue - dataA.financialSummary.travelClientRevenue >= 0 ? '+' : ''}
                      {formatCurrency(dataB.financialSummary.travelClientRevenue - dataA.financialSummary.travelClientRevenue)}
                    </td>
                  </tr>

                  {/* Direct Costs */}
                  <tr className="bg-slate-50/50">
                    <td className="py-2.5 px-4 font-semibold text-slate-700">
                      Sub-Rental Vendor Cost
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.equipmentSubrentalCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatCurrency(dataB.financialSummary.equipmentSubrentalCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataB.financialSummary.equipmentSubrentalCost - dataA.financialSummary.equipmentSubrentalCost)}
                    </td>
                  </tr>

                  <tr className="bg-slate-50/50">
                    <td className="py-2.5 px-4 font-semibold text-slate-700">
                      Purchase CapEx Show Cost
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.equipmentPurchaseCapEx)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatCurrency(dataB.financialSummary.equipmentPurchaseCapEx)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataB.financialSummary.equipmentPurchaseCapEx - dataA.financialSummary.equipmentPurchaseCapEx)}
                    </td>
                  </tr>

                  <tr className="bg-slate-50/50">
                    <td className="py-2.5 px-4 font-semibold text-slate-700">
                      Owned Inventory Prep Fee
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.equipmentInventoryPrepCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatCurrency(dataB.financialSummary.equipmentInventoryPrepCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataB.financialSummary.equipmentInventoryPrepCost - dataA.financialSummary.equipmentInventoryPrepCost)}
                    </td>
                  </tr>

                  <tr className="bg-slate-50/50">
                    <td className="py-2.5 px-4 font-semibold text-slate-700">
                      Labor Wages + W2 Burden
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.laborTotalDirectCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900">
                      {formatCurrency(dataB.financialSummary.laborTotalDirectCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataB.financialSummary.laborTotalDirectCost - dataA.financialSummary.laborTotalDirectCost)}
                    </td>
                  </tr>

                  {/* Commissions & Tax */}
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-amber-900">
                      Total Commissions (Venue & Planner)
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.totalCommissionsCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-amber-800 font-bold">
                      {formatCurrency(dataB.financialSummary.totalCommissionsCost)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-amber-700">
                      {commissionDelta >= 0 ? `+${formatCurrency(commissionDelta)}` : formatCurrency(commissionDelta)}
                    </td>
                  </tr>

                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-indigo-900">
                      State & Local Sales Tax
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-600">
                      {formatCurrency(dataA.financialSummary.totalStateAndLocalTaxes)}
                    </td>
                    <td className="py-2.5 px-4 text-right text-slate-900 font-bold">
                      {formatCurrency(dataB.financialSummary.totalStateAndLocalTaxes)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-indigo-700">
                      {taxDelta >= 0 ? `+${formatCurrency(taxDelta)}` : formatCurrency(taxDelta)}
                    </td>
                  </tr>

                  {/* Final Net Totals */}
                  <tr className="bg-[var(--bg)] font-bold border-t-2 border-slate-900 text-sm">
                    <td className="py-3 px-4 text-slate-900">TOTAL CLIENT INVOICE</td>
                    <td className="py-3 px-4 text-right text-slate-700">
                      {formatCurrency(dataA.financialSummary.totalClientInvoice)}
                    </td>
                    <td className="py-3 px-4 text-right text-slate-950 font-black">
                      {formatCurrency(dataB.financialSummary.totalClientInvoice)}
                    </td>
                    <td className="py-3 px-4 text-right text-indigo-700 font-black">
                      {invoiceDelta >= 0 ? `+${formatCurrency(invoiceDelta)}` : formatCurrency(invoiceDelta)}
                    </td>
                  </tr>

                  <tr className="bg-emerald-50 text-emerald-950 font-bold text-sm">
                    <td className="py-3 px-4">NET OPERATING PROFIT</td>
                    <td className="py-3 px-4 text-right text-slate-700">
                      {formatCurrency(dataA.financialSummary.netProfit)} ({formatPercent(dataA.financialSummary.netMarginPercent)})
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-800 font-black">
                      {formatCurrency(dataB.financialSummary.netProfit)} ({formatPercent(dataB.financialSummary.netMarginPercent)})
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-700 font-black">
                      {profitDelta >= 0 ? `+${formatCurrency(profitDelta)}` : formatCurrency(profitDelta)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Sourcing Shifts Summary Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="luxury-card p-6 space-y-3">
              <span className="mono text-[10px] font-bold text-[var(--accent)] block">
                VERSION A SOURCING PROFILE
              </span>
              <h4 className="serif text-xl font-semibold text-slate-950">
                {dataA.name}
              </h4>
              <div className="space-y-1.5 mono text-xs text-slate-700">
                <div className="flex justify-between">
                  <span>Sub-Rented Gear:</span>
                  <span className="font-bold text-amber-700">
                    {dataA.equipment.filter((e) => e.sourcing === 'rent').length} items ({formatCurrency(dataA.financialSummary.equipmentSubrentalCost)})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Purchased Gear (CapEx):</span>
                  <span className="font-bold text-blue-700">
                    {dataA.equipment.filter((e) => e.sourcing === 'buy').length} items ({formatCurrency(dataA.financialSummary.equipmentPurchaseCapEx)})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Owned Warehouse Inventory:</span>
                  <span className="font-bold text-emerald-700">
                    {dataA.equipment.filter((e) => e.sourcing === 'inventory').length} items ({formatCurrency(dataA.financialSummary.equipmentInventoryPrepCost)})
                  </span>
                </div>
              </div>
            </div>

            <div className="luxury-card p-6 space-y-3">
              <span className="mono text-[10px] font-bold text-[var(--accent)] block">
                VERSION B SOURCING PROFILE
              </span>
              <h4 className="serif text-xl font-semibold text-slate-950">
                {dataB.name}
              </h4>
              <div className="space-y-1.5 mono text-xs text-slate-700">
                <div className="flex justify-between">
                  <span>Sub-Rented Gear:</span>
                  <span className="font-bold text-amber-700">
                    {dataB.equipment.filter((e) => e.sourcing === 'rent').length} items ({formatCurrency(dataB.financialSummary.equipmentSubrentalCost)})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Purchased Gear (CapEx):</span>
                  <span className="font-bold text-blue-700">
                    {dataB.equipment.filter((e) => e.sourcing === 'buy').length} items ({formatCurrency(dataB.financialSummary.equipmentPurchaseCapEx)})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Owned Warehouse Inventory:</span>
                  <span className="font-bold text-emerald-700">
                    {dataB.equipment.filter((e) => e.sourcing === 'inventory').length} items ({formatCurrency(dataB.financialSummary.equipmentInventoryPrepCost)})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
