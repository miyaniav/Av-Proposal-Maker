import React, { useMemo, useState } from 'react';
import { Zap, Copy, Check, AlertTriangle, RotateCcw } from 'lucide-react';
import { EquipmentItem, PowerFeedType } from '../types/project';
import {
  calculateEquipmentPowerSummary,
  POWER_FEED_LABELS,
  PowerLoadMode,
  VENUE_SERVICE_OPTIONS,
  VenueServiceTier,
} from '../utils/powerCalculator';

interface PowerDrawPlannerProps {
  projectName: string;
  venueName?: string;
  equipment: EquipmentItem[];
  onUpdateItem: (updated: EquipmentItem) => void;
  onClose?: () => void;
  isReadOnly?: boolean;
}

const LOAD_MODE_OPTIONS: Array<{ id: PowerLoadMode; label: string; hint: string }> = [
  { id: 'nameplate', label: 'Nameplate (100%)', hint: 'Rated equipment draw' },
  { id: 'nec_continuous', label: 'NEC Continuous (125%)', hint: '80% breaker safety sizing' },
  { id: 'show_diversity', label: 'Show Diversity (75%)', hint: 'Typical real-world dynamic load' },
];

export const PowerDrawPlanner: React.FC<PowerDrawPlannerProps> = ({
  projectName,
  venueName,
  equipment,
  onUpdateItem,
  onClose,
  isReadOnly = false,
}) => {
  const [loadMode, setLoadMode] = useState<PowerLoadMode>('nameplate');
  const [selectedServiceOverride, setSelectedServiceOverride] = useState<VenueServiceTier | 'auto'>(
    'auto'
  );
  const [copiedSpec, setCopiedSpec] = useState(false);

  const summary = useMemo(
    () => calculateEquipmentPowerSummary(equipment, loadMode),
    [equipment, loadMode]
  );

  const effectiveServiceTier: VenueServiceTier =
    selectedServiceOverride === 'auto'
      ? summary.recommendedThreePhaseService
      : selectedServiceOverride;

  const selectedService =
    VENUE_SERVICE_OPTIONS.find((opt) => opt.id === effectiveServiceTier) ||
    VENUE_SERVICE_OPTIONS[2];

  // Calculate utilization against the selected venue service
  const maxDemandPerLeg = selectedService.isThreePhase
    ? summary.phaseBalance.maxLegAmps
    : summary.total120v1pAmps;

  const capacityAmps = selectedService.isThreePhase
    ? selectedService.ampsPerLeg
    : Math.max(20, summary.recommended20ACircuits * 20);

  const utilizationPercent =
    capacityAmps > 0 ? (maxDemandPerLeg / capacityAmps) * 100 : 0;

  const isExceedingThreePhaseWarning =
    !selectedService.isThreePhase &&
    (summary.total208v3pAmpsPerLeg > 0 || summary.total208v1pAmps > 0);

  const isOverloaded =
    isExceedingThreePhaseWarning ||
    (selectedService.isThreePhase && summary.phaseBalance.maxLegAmps > selectedService.ampsPerLeg);

  const isAboveContinuousLimit =
    !isOverloaded &&
    selectedService.isThreePhase &&
    loadMode !== 'nec_continuous' &&
    summary.phaseBalance.maxLegAmps > selectedService.ampsPerLeg * 0.8;

  const handleCopyVenueSpec = async () => {
    const lines = [
      `ELECTRICAL POWER ADVANCE — ${projectName || 'Event Production'}`,
      venueName ? `Venue: ${venueName}` : null,
      `Load Sizing Mode: ${LOAD_MODE_OPTIONS.find((m) => m.id === loadMode)?.label}`,
      '',
      `120V 1-Phase Total Draw: ${summary.total120v1pAmps.toFixed(1)} A (${summary.recommended20ACircuits}x dedicated 20A Edison circuits @ 80% NEC)`,
      summary.total208v1pAmps > 0
        ? `208V 1-Phase Draw: ${summary.total208v1pAmps.toFixed(1)} A`
        : null,
      `208V 3-Phase Direct Loads: ${summary.total208v3pAmpsPerLeg.toFixed(1)} A / leg`,
      `Balanced 120/208V 3-Phase Main Tie-In Equivalent: ${summary.balancedThreePhaseAmpsPerLeg.toFixed(1)} A / leg`,
      `Phase Distribution (A / B / C): ${summary.phaseBalance.phaseA.toFixed(1)} A / ${summary.phaseBalance.phaseB.toFixed(1)} A / ${summary.phaseBalance.phaseC.toFixed(1)} A`,
      `Total Apparent / Real Load: ${summary.totalKVA.toFixed(2)} kVA (${summary.totalKW.toFixed(2)} kW)`,
      `Recommended Venue Feed: ${
        VENUE_SERVICE_OPTIONS.find((v) => v.id === summary.recommendedThreePhaseService)?.label
      }`,
      '',
      'EQUIPMENT POWER SCHEDULE:',
      ...summary.items.map(
        (entry) =>
          `- ${entry.item.quantity}x ${entry.item.name}: ${POWER_FEED_LABELS[entry.feed]} · ${entry.ampsPerUnit.toFixed(1)} A/unit (${entry.totalFeedAmps.toFixed(1)} A total)`
      ),
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedSpec(true);
      window.setTimeout(() => setCopiedSpec(false), 2500);
    } catch {
      // Clipboard blocked in restricted context; fail quietly without blocking UI
    }
  };

  return (
    <section className="luxury-card p-6 space-y-6" aria-label="Venue Electrical Power Draw Calculator">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--ink-faint)] pb-4">
        <div>
          <p className="mono text-[10px] font-bold text-[var(--accent)] tracking-widest mb-1">
            VENUE DISTRO & TIE-IN PLANNER
          </p>
          <h2 className="serif text-2xl sm:text-3xl font-medium text-[var(--ink)] flex items-center gap-2">
            <Zap className="w-5 h-5 text-[var(--accent)] shrink-0" />
            <span>Electrical Power Draw Calculator</span>
          </h2>
          <p className="sans text-xs text-[var(--ink-muted)] mt-1">
            Sums 120V single-phase Edison circuits and 208V 3-phase feeder loads for venue power orders and phase balancing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyVenueSpec}
            disabled={equipment.length === 0}
            className="mono text-[10px] font-bold px-3.5 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--accent)] transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {copiedSpec ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Copied Venue Spec</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Venue Power Spec</span>
              </>
            )}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="mono text-[10px] px-3 py-1.5 rounded-full border border-[var(--ink-faint)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition cursor-pointer"
            >
              Hide Calculator
            </button>
          )}
        </div>
      </div>

      {/* Sizing Controls Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Load Mode Segmented Buttons */}
        <div className="space-y-1">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            CALCULATION BASIS
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[var(--bg)] border border-[var(--ink-faint)] rounded-lg">
            {LOAD_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                title={opt.hint}
                onClick={() => setLoadMode(opt.id)}
                className={`mono text-[10px] px-3 py-1.5 rounded-md transition cursor-pointer ${
                  loadMode === opt.id
                    ? 'bg-white text-[var(--ink)] font-bold shadow-xs border border-[var(--ink-faint)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Target Venue Feed Selector */}
        <div className="space-y-1 min-w-[260px]">
          <label
            htmlFor="venue-service-tier-select"
            className="mono text-[10px] text-[var(--ink-muted)] block"
          >
            TARGET VENUE FEED / DISTRO SERVICE
          </label>
          <select
            id="venue-service-tier-select"
            value={selectedServiceOverride}
            onChange={(e) =>
              setSelectedServiceOverride(e.target.value as VenueServiceTier | 'auto')
            }
            className="w-full px-3 py-2 text-xs bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)]"
          >
            <option value="auto">
              Auto-Recommended ({
                VENUE_SERVICE_OPTIONS.find((v) => v.id === summary.recommendedThreePhaseService)
                  ?.shortLabel
              })
            </option>
            {VENUE_SERVICE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-y border-[var(--ink-faint)] py-5 tabular-nums">
        <div className="space-y-1">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            120V 1Φ TOTAL DRAW
          </span>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {summary.total120v1pAmps.toFixed(1)} A
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {summary.recommended20ACircuits} × 20A Edison circuits (80% NEC)
          </p>
        </div>

        <div className="space-y-1 sm:border-l sm:border-[var(--ink-faint)] sm:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            208V 3Φ DIRECT DRAW
          </span>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {summary.total208v3pAmpsPerLeg.toFixed(1)} A<span className="text-base text-[var(--ink-muted)]">/leg</span>
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {summary.total208v1pAmps > 0
              ? `+ ${summary.total208v1pAmps.toFixed(1)} A on 208V 1Φ feeds`
              : 'Direct 3-phase amps per leg'}
          </p>
        </div>

        <div className="space-y-1 lg:border-l lg:border-[var(--ink-faint)] lg:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            COMBINED 3Φ TIE-IN EQUIV.
          </span>
          <div className="serif text-3xl font-medium text-[var(--accent)]">
            {summary.balancedThreePhaseAmpsPerLeg.toFixed(1)} A<span className="text-base opacity-75">/leg</span>
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {summary.totalKVA.toFixed(2)} kVA · {summary.totalKW.toFixed(2)} kW total
          </p>
        </div>

        <div className="space-y-1 sm:border-l sm:border-[var(--ink-faint)] sm:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            VENUE FEED HEADROOM
          </span>
          <div
            className={`serif text-3xl font-medium ${
              isOverloaded
                ? 'text-rose-600'
                : isAboveContinuousLimit
                ? 'text-amber-600'
                : 'text-emerald-700'
            }`}
          >
            {selectedService.isThreePhase
              ? `${Math.min(999, utilizationPercent).toFixed(0)}%`
              : `${summary.recommended20ACircuits} Cir`}
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {selectedService.shortLabel}
            {' · '}
            {isExceedingThreePhaseWarning
              ? 'Requires 208V 3Φ feed'
              : isOverloaded
              ? 'Exceeds rated leg amps'
              : isAboveContinuousLimit
              ? 'Above 80% continuous rating'
              : 'Safe operating margin'}
          </p>
        </div>
      </div>

      {/* Warning Notice if Overloaded or 3-Phase Required on Edison-Only */}
      {(isExceedingThreePhaseWarning || isOverloaded) && (
        <div className="p-3.5 rounded-md bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div>
            {isExceedingThreePhaseWarning ? (
              <span>
                This gear list includes 208V equipment ({summary.total208v3pAmpsPerLeg.toFixed(1)}A 3Φ /{' '}
                {summary.total208v1pAmps.toFixed(1)}A 208V 1Φ) that cannot run on 120V Edison circuits alone. Advance at least a{' '}
                <strong>
                  {
                    VENUE_SERVICE_OPTIONS.find(
                      (v) => v.id === summary.recommendedThreePhaseService
                    )?.label
                  }
                </strong>{' '}
                with the venue.
              </span>
            ) : (
              <span>
                Peak leg demand ({summary.phaseBalance.maxLegAmps.toFixed(1)} A on highest phase) exceeds the{' '}
                <strong>{selectedService.label}</strong> limit ({selectedService.ampsPerLeg} A/leg). Upgrade the venue tie-in or split loads across separate feeds.
              </span>
            )}
          </div>
        </div>
      )}

      {/* 3-Phase Leg Balance & Department Breakdown */}
      {equipment.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-1">
          {/* 3-Phase Leg Balance (Phase A / B / C) */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="mono text-[11px] font-bold text-[var(--ink)]">
                3-Phase Wye Leg Balance (120/208V)
              </h3>
              <span className="mono text-[10px] text-[var(--ink-muted)] tabular-nums">
                Phase imbalance: {summary.phaseBalance.imbalancePercent.toFixed(1)}%
              </span>
            </div>

            <div className="space-y-3">
              {(
                [
                  {
                    label: 'Phase A (Black)',
                    amps: summary.phaseBalance.phaseA,
                    assigned: summary.phaseBalance.phaseAssignments.A,
                    barColor: 'bg-[var(--ink)]',
                  },
                  {
                    label: 'Phase B (Red)',
                    amps: summary.phaseBalance.phaseB,
                    assigned: summary.phaseBalance.phaseAssignments.B,
                    barColor: 'bg-rose-600',
                  },
                  {
                    label: 'Phase C (Blue)',
                    amps: summary.phaseBalance.phaseC,
                    assigned: summary.phaseBalance.phaseAssignments.C,
                    barColor: 'bg-[var(--accent)]',
                  },
                ] as const
              ).map((leg) => {
                const denom = selectedService.isThreePhase
                  ? selectedService.ampsPerLeg
                  : Math.max(20, summary.phaseBalance.maxLegAmps * 1.25);
                const pct = denom > 0 ? Math.min(100, (leg.amps / denom) * 100) : 0;

                return (
                  <div key={leg.label} className="space-y-1">
                    <div className="flex items-baseline justify-between text-xs tabular-nums">
                      <span className="sans font-medium text-[var(--ink)]">{leg.label}</span>
                      <span className="mono text-[11px] font-bold text-[var(--ink)]">
                        {leg.amps.toFixed(1)} A
                        {selectedService.isThreePhase && (
                          <span className="text-[var(--ink-muted)] font-normal">
                            {' '}
                            / {selectedService.ampsPerLeg} A
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[var(--bg)] overflow-hidden border border-[var(--ink-faint)]">
                      <div
                        className={`h-full transition-all duration-300 ${
                          selectedService.isThreePhase && leg.amps > selectedService.ampsPerLeg
                            ? 'bg-rose-600'
                            : leg.barColor
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {leg.assigned.length > 0 && (
                      <p className="sans text-[11px] text-[var(--ink-muted)] truncate">
                        120V loads: {leg.assigned.join(' · ')}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Department Power Breakdown */}
          <div className="lg:col-span-5 lg:border-l lg:border-[var(--ink-faint)] lg:pl-6 space-y-3">
            <h3 className="mono text-[11px] font-bold text-[var(--ink)]">
              Load by Production Department
            </h3>
            <div className="divide-y divide-[var(--ink-faint)]">
              {summary.byCategoryKVA.map((cat) => (
                <div
                  key={cat.category}
                  className="py-2 flex items-baseline justify-between gap-2 text-xs tabular-nums"
                >
                  <div>
                    <span className="sans font-medium text-[var(--ink)] capitalize">
                      {cat.category}
                    </span>
                    <span className="mono text-[10px] text-[var(--ink-muted)] block">
                      {cat.amps120 > 0 ? `${cat.amps120.toFixed(1)}A @ 120V` : ''}
                      {cat.amps120 > 0 && cat.amps208_3p > 0 ? ' · ' : ''}
                      {cat.amps208_3p > 0 ? `${cat.amps208_3p.toFixed(1)}A @ 208V 3Φ` : ''}
                      {cat.amps120 === 0 && cat.amps208_3p === 0 ? 'Passive / 0A' : ''}
                    </span>
                  </div>
                  <span className="mono text-xs font-bold text-[var(--ink)]">
                    {cat.kva.toFixed(2)} kVA
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Per-Item Power Schedule Table */}
      <div className="space-y-2 pt-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="mono text-[11px] font-bold text-[var(--ink)]">
            Per-Item Electrical Draw Schedule ({equipment.length})
          </h3>
          <span className="sans text-[11px] text-[var(--ink-muted)]">
            Adjust voltage feed or per-unit amperage below to match nameplate specs; edits save automatically.
          </span>
        </div>

        {equipment.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-[var(--ink-faint)] rounded-md">
            <p className="sans text-xs text-[var(--ink-muted)]">
              Add equipment items or apply an AV bundle to calculate 120V and 208V 3-phase venue power requirements.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--ink-faint)] rounded-md bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg)] mono text-[10px] font-bold text-[var(--ink-muted)] border-b border-[var(--ink-faint)]">
                  <th className="py-2.5 px-3">Equipment Item</th>
                  <th className="py-2.5 px-2 text-center">Qty</th>
                  <th className="py-2.5 px-3">Feed Type</th>
                  <th className="py-2.5 px-3 text-right">Amps / Unit</th>
                  <th className="py-2.5 px-3 text-right">Total Draw</th>
                  <th className="py-2.5 px-3 text-right">Load (kVA)</th>
                  <th className="py-2.5 px-2 text-center">Spec</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ink-faint)] text-xs tabular-nums">
                {summary.items.map((row) => {
                  const hasCustomSpec =
                    row.item.powerFeed !== undefined || row.item.powerAmpsPerUnit !== undefined;

                  return (
                    <tr key={row.item.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[var(--ink)]">{row.item.name}</div>
                        <div className="mono text-[10px] text-[var(--ink-muted)]">
                          {row.item.category}
                          {row.isEstimated ? ' · Category Est.' : ' · Verified Spec'}
                        </div>
                      </td>

                      <td className="py-2.5 px-2 text-center mono font-semibold text-[var(--ink)]">
                        {row.item.quantity || 1}
                      </td>

                      <td className="py-2.5 px-3">
                        <select
                          disabled={isReadOnly}
                          value={row.feed}
                          onChange={(e) =>
                            onUpdateItem({
                              ...row.item,
                              powerFeed: e.target.value as PowerFeedType,
                              powerAmpsPerUnit:
                                row.item.powerAmpsPerUnit !== undefined
                                  ? row.item.powerAmpsPerUnit
                                  : row.ampsPerUnit,
                            })
                          }
                          className="text-xs bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-2 py-1 focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
                        >
                          <option value="120v_1p">120V 1Φ (Edison)</option>
                          <option value="208v_1p">208V 1Φ (L6-20/30)</option>
                          <option value="208v_3p">208V 3Φ (Distro)</option>
                        </select>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            disabled={isReadOnly}
                            value={row.ampsPerUnit}
                            onChange={(e) =>
                              onUpdateItem({
                                ...row.item,
                                powerFeed: row.item.powerFeed || row.feed,
                                powerAmpsPerUnit: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="mono text-xs font-bold text-right w-16 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
                          />
                          <span className="mono text-[10px] text-[var(--ink-muted)]">A</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-right mono font-bold text-[var(--ink)]">
                        {row.totalFeedAmps.toFixed(1)} A
                        {row.feed === '208v_3p' && (
                          <span className="text-[10px] font-normal text-[var(--ink-muted)]">
                            /leg
                          </span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-right mono text-[var(--ink)]">
                        {(row.apparentVA / 1000).toFixed(2)}
                      </td>

                      <td className="py-2.5 px-2 text-center">
                        {hasCustomSpec && !isReadOnly ? (
                          <button
                            type="button"
                            title="Reset to category estimate"
                            onClick={() => {
                              const {
                                powerFeed: _pf,
                                powerAmpsPerUnit: _pa,
                                powerFactor: _pft,
                                ...rest
                              } = row.item;
                              onUpdateItem(rest);
                            }}
                            className="p-1 text-[var(--ink-muted)] hover:text-[var(--accent)] transition cursor-pointer"
                            aria-label={`Reset power spec for ${row.item.name}`}
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="mono text-[10px] text-[var(--ink-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};
