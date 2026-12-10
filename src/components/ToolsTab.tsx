import React, { useMemo, useState } from 'react';
import { Zap, Anchor, Radio, Layers, Wrench, ArrowUpRight } from 'lucide-react';
import { EquipmentItem, EventProject, RfCoordinationPlan } from '../types/project';
import { calculateEquipmentPowerSummary } from '../utils/powerCalculator';
import { calculateFlownWeightSummary } from '../utils/weightCalculator';
import { analyzeRfPlan, createDefaultRfPlan } from '../utils/rfCoordinator';
import { PowerDrawPlanner } from './PowerDrawPlanner';
import { FlownWeightPlanner } from './FlownWeightPlanner';
import { RfSpectrumPlanner } from './RfSpectrumPlanner';

interface ToolsTabProps {
  project: EventProject;
  onChange: (updated: EventProject) => void;
  isReadOnly?: boolean;
  onNavigateToInventory?: () => void;
}

type ToolViewFilter = 'all' | 'power' | 'weight' | 'rf';

export const ToolsTab: React.FC<ToolsTabProps> = ({
  project,
  onChange,
  isReadOnly = false,
  onNavigateToInventory,
}) => {
  const [activeTool, setActiveTool] = useState<ToolViewFilter>('all');
  const items = project.equipment;

  const powerSummary = useMemo(
    () => calculateEquipmentPowerSummary(items, 'nameplate'),
    [items]
  );

  const weightSummary = useMemo(
    () => calculateFlownWeightSummary(items, 4, 1000, 'bridle_allowance'),
    [items]
  );

  const rfAnalysis = useMemo(
    () => analyzeRfPlan(project.rfPlan || createDefaultRfPlan(items)),
    [project.rfPlan, items]
  );

  const handleUpdateItem = (updated: EquipmentItem) => {
    if (isReadOnly) return;
    onChange({
      ...project,
      equipment: items.map((item) => (item.id === updated.id ? updated : item)),
    });
  };

  const handleUpdateRfPlan = (rfPlan: RfCoordinationPlan) => {
    if (isReadOnly) return;
    onChange({
      ...project,
      rfPlan,
    });
  };

  return (
    <div className="container max-w-5xl mx-auto space-y-10">
      {/* Editorial Title & Actions */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 10 / Production Engineering Tools
        </p>
        <div className="flex flex-col lg:flex-row lg:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
              Power, Weight & RF Spectrum Tools
            </h1>
            <p className="sans text-xs text-[var(--ink-muted)] mt-2">
              {project.name || 'Active Production'}
              {project.venueName ? ` · ${project.venueName}` : ''}
              {` · ${items.length} inventory line(s) · ${project.showDays || 1} show day(s)`}
            </p>
          </div>

          {onNavigateToInventory && (
            <button
              type="button"
              onClick={onNavigateToInventory}
              className="mono text-[11px] font-bold px-3.5 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Edit Inventory Gear</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {isReadOnly && (
          <p className="sans text-xs text-[var(--ink-muted)] mt-2">
            View-only studio role: you can inspect power, rigging, and RF plots, while editing is disabled.
          </p>
        )}
      </div>

      {/* Live Production Summary Bar */}
      <div className="luxury-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--ink-faint)] tabular-nums">
        <div className="pt-1 sm:pt-0 sm:pr-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            TOTAL ELECTRICAL DRAW
          </span>
          <div className="serif text-2xl font-medium text-[var(--ink)] mt-0.5">
            {powerSummary.balancedThreePhaseAmpsPerLeg.toFixed(1)} A / leg 3Φ
          </div>
          <span className="mono text-[10px] text-[var(--ink-muted)]">
            {powerSummary.total120v1pAmps.toFixed(1)} A @ 120V · {powerSummary.totalKVA.toFixed(2)} kVA
          </span>
        </div>

        <div className="pt-3 sm:pt-0 sm:px-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            INVENTORY & FLOWN WEIGHT
          </span>
          <div className="serif text-2xl font-medium text-[var(--ink)] mt-0.5">
            {Math.round(weightSummary.totalInventoryLbs).toLocaleString()} lbs total
          </div>
          <span className="mono text-[10px] text-[var(--ink-muted)]">
            {Math.round(weightSummary.effectiveFlownLbs).toLocaleString()} lbs flown ·{' '}
            {weightSummary.recommendedTruckClass}
          </span>
        </div>

        <div className="pt-3 sm:pt-0 sm:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            UHF RF COORDINATION
          </span>
          <div className="serif text-2xl font-medium text-[var(--ink)] mt-0.5">
            {rfAnalysis.cleanCount}/{rfAnalysis.channels.length} clean ch
          </div>
          <span
            className={`mono text-[10px] ${
              rfAnalysis.conflictCount > 0 ? 'text-rose-600 font-bold' : 'text-emerald-700'
            }`}
          >
            {rfAnalysis.conflictCount > 0
              ? `${rfAnalysis.conflictCount} IMD / DTV conflict(s)`
              : `${rfAnalysis.usableSpectrumMhz.toFixed(0)} MHz clear spectrum`}
          </span>
        </div>
      </div>

      {/* Tool Filter Switcher */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[var(--ink-faint)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTool('all')}
          className={`mono text-[11px] px-3.5 py-1.5 rounded-full transition inline-flex items-center gap-1.5 cursor-pointer ${
            activeTool === 'all'
              ? 'bg-[var(--ink)] text-white font-bold'
              : 'bg-white text-[var(--ink-muted)] border border-[var(--ink-faint)] hover:text-[var(--ink)]'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>All Engineering Tools</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTool('power')}
          className={`mono text-[11px] px-3.5 py-1.5 rounded-full transition inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
            activeTool === 'power'
              ? 'bg-[var(--accent)] text-white font-bold'
              : 'bg-white text-[var(--ink-muted)] border border-[var(--ink-faint)] hover:text-[var(--ink)]'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Power Calculator ({powerSummary.balancedThreePhaseAmpsPerLeg.toFixed(1)}A)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTool('weight')}
          className={`mono text-[11px] px-3.5 py-1.5 rounded-full transition inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
            activeTool === 'weight'
              ? 'bg-[var(--accent)] text-white font-bold'
              : 'bg-white text-[var(--ink-muted)] border border-[var(--ink-faint)] hover:text-[var(--ink)]'
          }`}
        >
          <Anchor className="w-3.5 h-3.5" />
          <span>
            Weight Calculator ({Math.round(weightSummary.totalInventoryLbs).toLocaleString()} lbs)
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTool('rf')}
          className={`mono text-[11px] px-3.5 py-1.5 rounded-full transition inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
            activeTool === 'rf'
              ? 'bg-[var(--accent)] text-white font-bold'
              : 'bg-white text-[var(--ink-muted)] border border-[var(--ink-faint)] hover:text-[var(--ink)]'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>
            RF Spectrum ({rfAnalysis.cleanCount}/{rfAnalysis.channels.length})
          </span>
        </button>
      </div>

      {/* Synchronized Engineering Calculators */}
      <div className="space-y-8">
        {(activeTool === 'all' || activeTool === 'power') && (
          <PowerDrawPlanner
            projectName={project.name}
            venueName={project.venueName}
            equipment={items}
            onUpdateItem={handleUpdateItem}
            isReadOnly={isReadOnly}
          />
        )}

        {(activeTool === 'all' || activeTool === 'weight') && (
          <FlownWeightPlanner
            projectName={project.name}
            venueName={project.venueName}
            equipment={items}
            onUpdateItem={handleUpdateItem}
            isReadOnly={isReadOnly}
          />
        )}

        {(activeTool === 'all' || activeTool === 'rf') && (
          <RfSpectrumPlanner
            projectName={project.name}
            venueName={project.venueName}
            city={project.city}
            equipment={items}
            rfPlan={project.rfPlan}
            onUpdateRfPlan={handleUpdateRfPlan}
            isReadOnly={isReadOnly}
          />
        )}
      </div>
    </div>
  );
};
