import React, { useMemo, useState } from 'react';
import { Anchor, Copy, Check, AlertTriangle, RotateCcw } from 'lucide-react';
import { EquipmentItem } from '../types/project';
import {
  calculateFlownWeightSummary,
  LBS_TO_KG,
  RiggingSafetyMode,
  VENUE_POINT_RATING_OPTIONS,
  VenuePointRating,
} from '../utils/weightCalculator';

interface FlownWeightPlannerProps {
  projectName: string;
  venueName?: string;
  equipment: EquipmentItem[];
  onUpdateItem: (updated: EquipmentItem) => void;
  onClose?: () => void;
  isReadOnly?: boolean;
}

const SAFETY_MODE_OPTIONS: Array<{ id: RiggingSafetyMode; label: string; hint: string }> = [
  {
    id: 'bridle_allowance',
    label: 'Cabling & Bridle (+20%)',
    hint: 'Includes feeder cable looms, shackles, spansets & chain bags',
  },
  {
    id: 'dead_hang',
    label: 'Static Dead-Hang (100%)',
    hint: 'Exact equipment nameplate weights only',
  },
];

export const FlownWeightPlanner: React.FC<FlownWeightPlannerProps> = ({
  projectName,
  venueName,
  equipment,
  onUpdateItem,
  onClose,
  isReadOnly = false,
}) => {
  const [safetyMode, setSafetyMode] = useState<RiggingSafetyMode>('bridle_allowance');
  const [hangPoints, setHangPoints] = useState<number>(4);
  const [pointRatingLbs, setPointRatingLbs] = useState<VenuePointRating>(1000);
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'flown'>('all');
  const [copiedPlot, setCopiedPlot] = useState(false);

  const summary = useMemo(
    () => calculateFlownWeightSummary(equipment, hangPoints, pointRatingLbs, safetyMode),
    [equipment, hangPoints, pointRatingLbs, safetyMode]
  );

  const pointUtilizationPct =
    pointRatingLbs > 0 ? (summary.avgLbsPerPoint / pointRatingLbs) * 100 : 0;

  const isOverPointLimit = summary.avgLbsPerPoint > pointRatingLbs;
  const isAboveWorkingThreshold =
    !isOverPointLimit && summary.avgLbsPerPoint > pointRatingLbs * 0.8;

  const displayedRows =
    scheduleFilter === 'flown'
      ? summary.items.filter((row) => row.isFlown)
      : summary.items;

  const handleCopyRiggingSpec = async () => {
    const flownRows = summary.items.filter((r) => r.isFlown);
    const lines = [
      `INVENTORY & OVERHEAD RIGGING WEIGHT ADVANCE — ${projectName || 'Event Production'}`,
      venueName ? `Venue: ${venueName}` : null,
      `Calculation Basis: ${
        SAFETY_MODE_OPTIONS.find((m) => m.id === safetyMode)?.label
      }`,
      '',
      `Total Inventory Weight (All Gear): ${Math.round(summary.totalInventoryLbs).toLocaleString()} lbs (${Math.round(summary.totalInventoryKg).toLocaleString()} kg)`,
      `Recommended Truck Class (w/ ~25% Roadcase Allowance): ${summary.recommendedTruckClass}`,
      `Total Flown Equipment Weight (Static): ${Math.round(summary.rawFlownLbs).toLocaleString()} lbs (${Math.round(summary.rawFlownLbs * LBS_TO_KG).toLocaleString()} kg)`,
      `Effective Overhead Load: ${Math.round(summary.effectiveFlownLbs).toLocaleString()} lbs (${Math.round(summary.effectiveFlownKg).toLocaleString()} kg / ${summary.effectiveFlownShortTons.toFixed(2)} short tons)`,
      `Planned Hang Points: ${hangPoints} points @ ${pointRatingLbs.toLocaleString()} lbs/pt max`,
      `Average Point Load: ${Math.round(summary.avgLbsPerPoint).toLocaleString()} lbs/pt (${Math.round(summary.avgKgPerPoint).toLocaleString()} kg/pt)`,
      `Recommended Hoists: ${summary.recommendedHoistLabel} (min ${summary.recommendedMinPoints} points)`,
      '',
      'FLOWN EQUIPMENT ITEMS:',
      ...(flownRows.length > 0
        ? flownRows.map(
            (r) =>
              `- ${r.item.quantity}x ${r.item.name}: ${r.weightLbsPerUnit.toLocaleString()} lbs/unit (${Math.round(r.totalLbs).toLocaleString()} lbs / ${Math.round(r.totalKg).toLocaleString()} kg total)`
          )
        : ['- No equipment items currently marked as flown.']),
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedPlot(true);
      window.setTimeout(() => setCopiedPlot(false), 2500);
    } catch {
      // Clipboard blocked in restricted context; ignore safely
    }
  };

  return (
    <section
      className="luxury-card p-6 space-y-6"
      aria-label="Inventory and Flown Rigging Weight Calculator"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--ink-faint)] pb-4">
        <div>
          <p className="mono text-[10px] font-bold text-[var(--accent)] tracking-widest mb-1">
            INVENTORY WEIGHT & OVERHEAD RIGGING PLANNER
          </p>
          <h2 className="serif text-2xl sm:text-3xl font-medium text-[var(--ink)] flex items-center gap-2">
            <Anchor className="w-5 h-5 text-[var(--accent)] shrink-0" />
            <span>Inventory & Flown Weight Calculator</span>
          </h2>
          <p className="sans text-xs text-[var(--ink-muted)] mt-1">
            Totals full inventory tonnage for trucking and calculates overhead flown loads in lbs and kg with point-load safety checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyRiggingSpec}
            disabled={equipment.length === 0}
            className="mono text-[10px] font-bold px-3.5 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--accent)] transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {copiedPlot ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Copied Weight Spec</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Rigging Spec</span>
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

      {/* Rigging Controls Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5 space-y-1">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            OVERHEAD RIGGING ALLOWANCE
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[var(--bg)] border border-[var(--ink-faint)] rounded-lg">
            {SAFETY_MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                title={opt.hint}
                onClick={() => setSafetyMode(opt.id)}
                className={`mono text-[10px] px-3 py-1.5 rounded-md transition cursor-pointer ${
                  safetyMode === opt.id
                    ? 'bg-white text-[var(--ink)] font-bold shadow-xs border border-[var(--ink-faint)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-3 space-y-1">
          <label
            htmlFor="rigging-hang-points"
            className="mono text-[10px] text-[var(--ink-muted)] block"
          >
            PLANNED HANG POINTS
          </label>
          <div className="flex items-center gap-1.5">
            <input
              id="rigging-hang-points"
              type="number"
              min={1}
              max={64}
              value={hangPoints}
              onChange={(e) =>
                setHangPoints(Math.max(1, Math.min(64, parseInt(e.target.value, 10) || 1)))
              }
              className="mono tabular-nums w-16 px-2.5 py-1.5 text-xs font-bold bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)]"
            />
            {[2, 4, 6, 8].map((pt) => (
              <button
                key={pt}
                type="button"
                onClick={() => setHangPoints(pt)}
                className={`mono text-[10px] px-2 py-1.5 rounded border transition cursor-pointer ${
                  hangPoints === pt
                    ? 'bg-[var(--ink)] text-white border-[var(--ink)] font-bold'
                    : 'bg-white text-[var(--ink-muted)] border-[var(--ink-faint)] hover:text-[var(--ink)]'
                }`}
              >
                {pt}pt
              </button>
            ))}
          </div>
        </div>

        <div className="md:col-span-4 space-y-1">
          <label
            htmlFor="venue-point-rating"
            className="mono text-[10px] text-[var(--ink-muted)] block"
          >
            VENUE CEILING POINT RATING
          </label>
          <select
            id="venue-point-rating"
            value={pointRatingLbs}
            onChange={(e) => setPointRatingLbs(Number(e.target.value) as VenuePointRating)}
            className="w-full px-3 py-1.5 text-xs bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)]"
          >
            {VENUE_POINT_RATING_OPTIONS.map((opt) => (
              <option key={opt.lbs} value={opt.lbs}>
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
            TOTAL INVENTORY WEIGHT
          </span>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {Math.round(summary.totalInventoryLbs).toLocaleString()}{' '}
            <span className="text-base text-[var(--ink-muted)]">lbs</span>
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {Math.round(summary.totalInventoryKg).toLocaleString()} kg · {summary.recommendedTruckClass}
          </p>
        </div>

        <div className="space-y-1 sm:border-l sm:border-[var(--ink-faint)] sm:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            TOTAL FLOWN OVERHEAD
          </span>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {Math.round(summary.effectiveFlownLbs).toLocaleString()}{' '}
            <span className="text-base text-[var(--ink-muted)]">lbs</span>
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {summary.flownItemCount} flown items ({summary.flownUnitCount}u) ·{' '}
            {Math.round(summary.groundLbs).toLocaleString()} lbs floor
          </p>
        </div>

        <div className="space-y-1 lg:border-l lg:border-[var(--ink-faint)] lg:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            AVG LOAD PER POINT
          </span>
          <div className="serif text-3xl font-medium text-[var(--accent)]">
            {Math.round(summary.avgLbsPerPoint).toLocaleString()}{' '}
            <span className="text-base opacity-75">lbs/pt</span>
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {Math.round(summary.avgKgPerPoint).toLocaleString()} kg/pt across {hangPoints} points
          </p>
        </div>

        <div className="space-y-1 sm:border-l sm:border-[var(--ink-faint)] sm:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            POINT SAFETY MARGIN
          </span>
          <div
            className={`serif text-3xl font-medium ${
              isOverPointLimit
                ? 'text-rose-600'
                : isAboveWorkingThreshold
                ? 'text-amber-600'
                : 'text-emerald-700'
            }`}
          >
            {Math.min(999, pointUtilizationPct).toFixed(0)}%
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {summary.effectiveFlownLbs === 0
              ? 'No overhead items marked flown'
              : `${summary.recommendedHoistLabel} · min ${summary.recommendedMinPoints} pts`}
          </p>
        </div>
      </div>

      {/* Overhead Point Warning */}
      {(isOverPointLimit || isAboveWorkingThreshold) && summary.effectiveFlownLbs > 0 && (
        <div
          className={`p-3.5 rounded-md border text-xs flex items-start gap-2.5 ${
            isOverPointLimit
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <AlertTriangle
            className={`w-4 h-4 shrink-0 mt-0.5 ${
              isOverPointLimit ? 'text-rose-600' : 'text-amber-600'
            }`}
          />
          <div>
            {isOverPointLimit ? (
              <span>
                Average point load ({Math.round(summary.avgLbsPerPoint).toLocaleString()} lbs/pt) exceeds the selected{' '}
                <strong>{pointRatingLbs.toLocaleString()} lbs/pt</strong> ceiling rating. Increase hang points to at least{' '}
                <strong>{summary.recommendedMinPoints} points</strong>, bridle across multiple beams, or ground-stack heavy gear.
              </span>
            ) : (
              <span>
                Average point load is above 80% of the{' '}
                <strong>{pointRatingLbs.toLocaleString()} lbs/pt</strong> ceiling rating. Consider adding{' '}
                {Math.max(1, summary.recommendedMinPoints - hangPoints)} extra hang point(s) for uneven center-of-gravity spans.
              </span>
            )}
          </div>
        </div>
      )}

      {/* Weight Share by Department */}
      {summary.byCategory.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="mono text-[11px] font-bold text-[var(--ink)]">
            Weight Distribution by Department
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 tabular-nums">
            {summary.byCategory.map((cat) => {
              const flownSharePct =
                cat.totalLbs > 0 ? (cat.flownLbs / cat.totalLbs) * 100 : 0;
              return (
                <div
                  key={cat.category}
                  className="py-2.5 px-3 rounded border border-[var(--ink-faint)] bg-[var(--bg)]/50 space-y-1.5"
                >
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="sans font-semibold text-[var(--ink)] capitalize">
                      {cat.category}
                    </span>
                    <span className="mono text-[10px] text-[var(--ink-muted)]">
                      {Math.round(cat.totalLbs).toLocaleString()} lbs
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white overflow-hidden border border-[var(--ink-faint)]">
                    <div
                      className="h-full bg-[var(--accent)]"
                      style={{ width: `${Math.min(100, flownSharePct)}%` }}
                    />
                  </div>
                  <div className="mono text-[10px] text-[var(--ink-muted)]">
                    {Math.round(cat.flownLbs).toLocaleString()} lbs flown ·{' '}
                    {Math.round(cat.groundLbs).toLocaleString()} lbs floor
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Per-Item Weight Schedule Table */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="mono text-[11px] font-bold text-[var(--ink)]">
              Inventory & Flown Weight Schedule
            </h3>
            <p className="sans text-[11px] text-[var(--ink-muted)]">
              Toggle items between Flown and Ground-Stacked and edit per-unit weights in lbs.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-[var(--bg)] border border-[var(--ink-faint)] rounded-lg">
            <button
              type="button"
              onClick={() => setScheduleFilter('all')}
              className={`mono text-[10px] px-3 py-1 rounded-md transition cursor-pointer ${
                scheduleFilter === 'all'
                  ? 'bg-white text-[var(--ink)] font-bold shadow-xs border border-[var(--ink-faint)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              All Inventory ({summary.items.length})
            </button>
            <button
              type="button"
              onClick={() => setScheduleFilter('flown')}
              className={`mono text-[10px] px-3 py-1 rounded-md transition cursor-pointer ${
                scheduleFilter === 'flown'
                  ? 'bg-white text-[var(--ink)] font-bold shadow-xs border border-[var(--ink-faint)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              Flown Only ({summary.flownItemCount})
            </button>
          </div>
        </div>

        {displayedRows.length === 0 ? (
          <div className="py-8 text-center border border-dashed border-[var(--ink-faint)] rounded-md">
            <p className="sans text-xs text-[var(--ink-muted)]">
              {equipment.length === 0
                ? 'Add equipment items or apply an AV bundle to calculate inventory and flown weights.'
                : 'No items are currently marked as flown. Switch to "All Inventory" and mark overhead items as Flown.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--ink-faint)] rounded-md bg-white">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[var(--bg)] mono text-[10px] font-bold text-[var(--ink-muted)] border-b border-[var(--ink-faint)]">
                  <th className="py-2.5 px-3">Equipment Item</th>
                  <th className="py-2.5 px-2 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-center">Mounting</th>
                  <th className="py-2.5 px-3 text-right">Weight / Unit (lbs)</th>
                  <th className="py-2.5 px-3 text-right">Line Weight</th>
                  <th className="py-2.5 px-2 text-center">Spec</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ink-faint)] text-xs tabular-nums">
                {displayedRows.map((row) => {
                  const hasCustomSpec =
                    row.item.isFlown !== undefined || row.item.weightLbsPerUnit !== undefined;

                  return (
                    <tr
                      key={row.item.id}
                      className={row.isFlown ? 'bg-white hover:bg-slate-50/80' : 'bg-slate-50/40'}
                    >
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-[var(--ink)]">{row.item.name}</div>
                        <div className="mono text-[10px] text-[var(--ink-muted)]">
                          {row.item.category} · {row.isEstimated ? 'Category Est.' : 'Verified Spec'}
                        </div>
                      </td>

                      <td className="py-2.5 px-2 text-center mono font-semibold text-[var(--ink)]">
                        {row.item.quantity || 1}
                      </td>

                      <td className="py-2.5 px-3 text-center">
                        <div className="inline-flex rounded-full bg-[var(--bg)] p-0.5 border border-[var(--ink-faint)]">
                          <button
                            type="button"
                            disabled={isReadOnly}
                            onClick={() =>
                              onUpdateItem({
                                ...row.item,
                                isFlown: true,
                                weightLbsPerUnit:
                                  row.item.weightLbsPerUnit !== undefined
                                    ? row.item.weightLbsPerUnit
                                    : row.weightLbsPerUnit,
                              })
                            }
                            className={`mono text-[9px] px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                              row.isFlown
                                ? 'bg-[var(--accent)] text-white font-bold'
                                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                            }`}
                          >
                            Flown
                          </button>
                          <button
                            type="button"
                            disabled={isReadOnly}
                            onClick={() =>
                              onUpdateItem({
                                ...row.item,
                                isFlown: false,
                                weightLbsPerUnit:
                                  row.item.weightLbsPerUnit !== undefined
                                    ? row.item.weightLbsPerUnit
                                    : row.weightLbsPerUnit,
                              })
                            }
                            className={`mono text-[9px] px-2.5 py-0.5 rounded-full transition cursor-pointer ${
                              !row.isFlown
                                ? 'bg-[var(--ink)] text-white font-bold'
                                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                            }`}
                          >
                            Ground
                          </button>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <input
                            type="number"
                            min="0"
                            step="5"
                            disabled={isReadOnly}
                            value={row.weightLbsPerUnit}
                            onChange={(e) =>
                              onUpdateItem({
                                ...row.item,
                                isFlown:
                                  row.item.isFlown !== undefined ? row.item.isFlown : row.isFlown,
                                weightLbsPerUnit: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="mono text-xs font-bold text-right w-20 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
                          />
                          <span className="mono text-[10px] text-[var(--ink-muted)]">lbs</span>
                        </div>
                      </td>

                      <td className="py-2.5 px-3 text-right">
                        <div>
                          <span
                            className={`mono font-bold ${
                              row.isFlown ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'
                            }`}
                          >
                            {Math.round(row.totalLbs).toLocaleString()} lbs
                          </span>
                          <span className="mono text-[10px] text-[var(--ink-muted)] block">
                            {Math.round(row.totalKg).toLocaleString()} kg ·{' '}
                            {row.isFlown ? 'Flown' : 'Floor'}
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-2 text-center">
                        {hasCustomSpec && !isReadOnly ? (
                          <button
                            type="button"
                            title="Reset to category estimate"
                            onClick={() => {
                              const {
                                isFlown: _fl,
                                weightLbsPerUnit: _wt,
                                ...rest
                              } = row.item;
                              onUpdateItem(rest);
                            }}
                            className="p-1 text-[var(--ink-muted)] hover:text-[var(--accent)] transition cursor-pointer"
                            aria-label={`Reset weight spec for ${row.item.name}`}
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
