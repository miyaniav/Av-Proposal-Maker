import React, { useMemo, useState } from 'react';
import {
  Radio,
  Plus,
  Trash2,
  Wand2,
  Lock,
  Unlock,
  Copy,
  Check,
  AlertTriangle,
  Download,
} from 'lucide-react';
import {
  EquipmentItem,
  RfAntennaType,
  RfAntennaZone,
  RfBandId,
  RfChannelAssignment,
  RfCoordinationPlan,
  RfDeviceType,
} from '../types/project';
import {
  analyzeRfPlan,
  autoCoordinateRfPlan,
  createDefaultRfPlan,
  extractRfChannelsFromEquipment,
  RF_ANTENNA_LABELS,
  RF_BAND_PRESETS,
  RF_DEVICE_LABELS,
  UHF_TV_CHANNELS,
} from '../utils/rfCoordinator';

interface RfSpectrumPlannerProps {
  projectName: string;
  venueName?: string;
  city?: string;
  equipment: EquipmentItem[];
  rfPlan?: RfCoordinationPlan;
  onUpdateRfPlan: (updated: RfCoordinationPlan) => void;
  onClose?: () => void;
  isReadOnly?: boolean;
}

const ZONE_COLORS = [
  '#5e43f3',
  '#0f766e',
  '#b45309',
  '#be123c',
  '#1d4ed8',
  '#047857',
];

export const RfSpectrumPlanner: React.FC<RfSpectrumPlannerProps> = ({
  projectName,
  venueName,
  city,
  equipment,
  rfPlan,
  onUpdateRfPlan,
  onClose,
  isReadOnly = false,
}) => {
  const activePlan = useMemo(
    () => rfPlan || createDefaultRfPlan(equipment),
    [rfPlan, equipment]
  );

  const [selectedZoneFilter, setSelectedZoneFilter] = useState<string>('all');
  const [copiedRfPlot, setCopiedRfPlot] = useState(false);
  const [coordinationFeedback, setCoordinationFeedback] = useState<string | null>(null);

  const analysis = useMemo(() => analyzeRfPlan(activePlan), [activePlan]);

  const updatePlan = (next: RfCoordinationPlan) => {
    if (isReadOnly) return;
    onUpdateRfPlan(next);
  };

  const handleToggleTvChannel = (tvChannel: number) => {
    if (isReadOnly) return;
    const set = new Set(activePlan.excludedTvChannels || []);
    if (set.has(tvChannel)) {
      set.delete(tvChannel);
    } else {
      set.add(tvChannel);
    }
    updatePlan({
      ...activePlan,
      excludedTvChannels: Array.from(set).sort((a, b) => a - b),
    });
  };

  const handleAutoCoordinate = () => {
    if (isReadOnly) return;
    const res = autoCoordinateRfPlan(activePlan);
    updatePlan(res.plan);
    if (res.unplacedCount > 0) {
      setCoordinationFeedback(
        `Coordinated ${res.coordinatedCount} channels; ${res.unplacedCount} channel(s) lacked clean spectrum — open more TV channels or isolate zones.`
      );
    } else {
      setCoordinationFeedback(
        `Coordinated ${res.coordinatedCount} clean UHF channels with zero 2-Tx / 3-Tx intermodulation or DTV conflicts.`
      );
    }
  };

  const handleImportFromInventory = () => {
    if (isReadOnly) return;
    const defaultZoneId = activePlan.zones[0]?.id || 'zone_main_stage';
    const imported = extractRfChannelsFromEquipment(
      equipment,
      defaultZoneId,
      analysis.band.shortLabel
    );
    if (imported.length === 0) {
      setCoordinationFeedback(
        'No wireless mic, IEM, or intercom items found in Inventory. Add channels manually below.'
      );
      return;
    }
    const existingIds = new Set(activePlan.channels.map((c) => c.sourceEquipmentId).filter(Boolean));
    const fresh = imported.filter((c) => !existingIds.has(c.sourceEquipmentId));
    if (fresh.length === 0) {
      setCoordinationFeedback('All inventory wireless gear is already mapped in the RF plan.');
      return;
    }
    const combined: RfCoordinationPlan = {
      ...activePlan,
      channels: [...activePlan.channels, ...fresh].slice(0, 120),
    };
    const coordinated = autoCoordinateRfPlan(combined);
    updatePlan(coordinated.plan);
    setCoordinationFeedback(
      `Imported and coordinated ${fresh.length} wireless channel(s) from project inventory.`
    );
  };

  const handleAddZone = () => {
    if (isReadOnly || activePlan.zones.length >= 16) return;
    const nextIdx = activePlan.zones.length + 1;
    const newZone: RfAntennaZone = {
      id: `zone_${Date.now().toString(36)}_${nextIdx}`,
      name: `Stage Zone ${nextIdx}`,
      antennaType: 'lpda_directional',
      isIsolated: false,
      stageNotes: 'Multi-stage RF distribution zone',
    };
    updatePlan({
      ...activePlan,
      zones: [...activePlan.zones, newZone],
    });
  };

  const handleUpdateZone = (zoneId: string, patch: Partial<RfAntennaZone>) => {
    if (isReadOnly) return;
    updatePlan({
      ...activePlan,
      zones: activePlan.zones.map((z) => (z.id === zoneId ? { ...z, ...patch } : z)),
    });
  };

  const handleRemoveZone = (zoneId: string) => {
    if (isReadOnly || activePlan.zones.length <= 1) return;
    const remainingZones = activePlan.zones.filter((z) => z.id !== zoneId);
    const fallbackZoneId = remainingZones[0].id;
    updatePlan({
      ...activePlan,
      zones: remainingZones,
      channels: activePlan.channels.map((ch) =>
        ch.zoneId === zoneId ? { ...ch, zoneId: fallbackZoneId } : ch
      ),
    });
    if (selectedZoneFilter === zoneId) {
      setSelectedZoneFilter('all');
    }
  };

  const handleAddChannel = () => {
    if (isReadOnly || activePlan.channels.length >= 120) return;
    const targetZone =
      selectedZoneFilter !== 'all'
        ? selectedZoneFilter
        : activePlan.zones[0]?.id || 'zone_main_stage';
    const nextNum = activePlan.channels.length + 1;
    const newChannel: RfChannelAssignment = {
      id: `rf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      label: `Wireless Ch #${nextNum}`,
      zoneId: targetZone,
      deviceType: 'mic_handheld',
      bandRangeLabel: analysis.band.shortLabel,
      frequencyMhz: Number((analysis.band.minMhz + 0.5).toFixed(3)),
      locked: false,
    };
    const nextPlan: RfCoordinationPlan = {
      ...activePlan,
      channels: [...activePlan.channels, newChannel],
    };
    const coordinated = autoCoordinateRfPlan(nextPlan);
    updatePlan(coordinated.plan);
  };

  const handleUpdateChannel = (chId: string, patch: Partial<RfChannelAssignment>) => {
    if (isReadOnly) return;
    updatePlan({
      ...activePlan,
      channels: activePlan.channels.map((ch) => (ch.id === chId ? { ...ch, ...patch } : ch)),
    });
  };

  const handleRemoveChannel = (chId: string) => {
    if (isReadOnly) return;
    updatePlan({
      ...activePlan,
      channels: activePlan.channels.filter((ch) => ch.id !== chId),
    });
  };

  const handleCopyRfPlot = async () => {
    const zoneById = new Map(activePlan.zones.map((z) => [z.id, z]));
    const lines = [
      `RF SPECTRUM & FREQUENCY COORDINATION SHEET — ${projectName || 'Event Production'}`,
      venueName || city ? `Location: ${[venueName, city].filter(Boolean).join(' · ')}` : null,
      `Band: ${analysis.band.label}`,
      `Excluded DTV Channels: ${
        activePlan.excludedTvChannels.length > 0
          ? activePlan.excludedTvChannels.map((c) => `Ch ${c}`).join(', ')
          : 'None'
      }`,
      `Guards: Min Spacing ${activePlan.minChannelSpacingKhz} kHz | 2-Tx IMD ±${activePlan.imd2TxGuardKhz} kHz | 3-Tx IMD ±${activePlan.imd3TxGuardKhz} kHz`,
      '',
      'ANTENNA DISTRIBUTION ZONES:',
      ...activePlan.zones.map(
        (z) =>
          `- ${z.name}: ${RF_ANTENNA_LABELS[z.antennaType]} (${z.isIsolated ? 'RF Isolated' : 'Coupled Open-Air'})`
      ),
      '',
      'ASSIGNED FREQUENCIES:',
      ...analysis.channels.map((entry) => {
        const zName = zoneById.get(entry.channel.zoneId)?.name || 'Unassigned';
        const status = entry.isClean
          ? 'CLEAN'
          : `CONFLICT (${entry.conflicts[0]?.type.toUpperCase()})`;
        return `- ${entry.channel.frequencyMhz.toFixed(3)} MHz | ${entry.channel.label} | ${RF_DEVICE_LABELS[entry.channel.deviceType]} | ${zName} | ${status}`;
      }),
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedRfPlot(true);
      window.setTimeout(() => setCopiedRfPlot(false), 2500);
    } catch {
      // Ignore clipboard permission failures cleanly
    }
  };

  const filteredChannels =
    selectedZoneFilter === 'all'
      ? analysis.channels
      : analysis.channels.filter((c) => c.channel.zoneId === selectedZoneFilter);

  const zoneColorById = new Map(
    activePlan.zones.map((z, idx) => [z.id, ZONE_COLORS[idx % ZONE_COLORS.length]])
  );

  return (
    <section
      className="luxury-card p-6 space-y-6"
      aria-label="Wireless Microphone and RF Spectrum Coordination Calculator"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--ink-faint)] pb-4">
        <div>
          <p className="mono text-[10px] font-bold text-[var(--accent)] tracking-widest mb-1">
            MULTI-STAGE RF SPECTRUM & INTERMODULATION PLANNER
          </p>
          <h2 className="serif text-2xl sm:text-3xl font-medium text-[var(--ink)] flex items-center gap-2">
            <Radio className="w-5 h-5 text-[var(--accent)] shrink-0" />
            <span>Wireless RF Spectrum Coordinator</span>
          </h2>
          <p className="sans text-xs text-[var(--ink-muted)] mt-1">
            Manages UHF frequencies, DTV TV channel exclusions, multi-stage antenna zones, and 2-Tx / 3-Tx intermodulation math.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isReadOnly && (
            <>
              <button
                type="button"
                onClick={handleImportFromInventory}
                className="mono text-[10px] font-bold px-3 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--accent)] transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Sync From Gear</span>
              </button>

              <button
                type="button"
                onClick={handleAutoCoordinate}
                className="accent-btn py-1.5 px-3.5"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Coordinate UHF</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleCopyRfPlot}
            disabled={activePlan.channels.length === 0}
            className="mono text-[10px] font-bold px-3 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--accent)] transition inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {copiedRfPlot ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Copied RF Sheet</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy RF Sheet</span>
              </>
            )}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="mono text-[10px] px-3 py-1.5 rounded-full border border-[var(--ink-faint)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition cursor-pointer"
            >
              Hide Coordinator
            </button>
          )}
        </div>
      </div>

      {coordinationFeedback && (
        <div className="px-4 py-2.5 rounded-md border border-[var(--ink-faint)] bg-[var(--bg)] flex items-center justify-between gap-2 text-xs text-[var(--ink)]">
          <span>{coordinationFeedback}</span>
          <button
            type="button"
            onClick={() => setCoordinationFeedback(null)}
            className="mono text-[10px] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 border-y border-[var(--ink-faint)] py-5 tabular-nums">
        <div className="space-y-1">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            COORDINATED CARRIERS
          </span>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {activePlan.channels.length}{' '}
            <span className="text-base text-[var(--ink-muted)]">channels</span>
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {analysis.cleanCount} clean ·{' '}
            <span className={analysis.conflictCount > 0 ? 'text-rose-600 font-semibold' : ''}>
              {analysis.conflictCount} conflicts
            </span>
          </p>
        </div>

        <div className="space-y-1 sm:border-l sm:border-[var(--ink-faint)] sm:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            INTERMODULATION & SPACING
          </span>
          <div
            className={`serif text-3xl font-medium ${
              analysis.conflictCount > 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {analysis.imd2TxCount + analysis.imd3TxCount + analysis.fundamentalConflictCount}
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {analysis.imd2TxCount} 2-Tx IMD · {analysis.imd3TxCount} 3-Tx IMD ·{' '}
            {analysis.fundamentalConflictCount} Δf
          </p>
        </div>

        <div className="space-y-1 lg:border-l lg:border-[var(--ink-faint)] lg:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            CLEAR SPECTRUM BUDGET
          </span>
          <div className="serif text-3xl font-medium text-[var(--accent)]">
            {analysis.usableSpectrumMhz.toFixed(0)}{' '}
            <span className="text-base opacity-75">MHz</span>
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {analysis.band.supportsTvChannels
              ? `${analysis.clearTvChannelsInBand}/${analysis.totalTvChannelsInBand} TV channels clear`
              : analysis.band.shortLabel}
          </p>
        </div>

        <div className="space-y-1 sm:border-l sm:border-[var(--ink-faint)] sm:pl-4">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">
            ANTENNA DISTRO ZONES
          </span>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {activePlan.zones.length}{' '}
            <span className="text-base text-[var(--ink-muted)]">zones</span>
          </div>
          <p className="sans text-[11px] text-[var(--ink-muted)]">
            {activePlan.zones.filter((z) => z.isIsolated).length} isolated ·{' '}
            {activePlan.zones.filter((z) => !z.isIsolated).length} open-air coupled
          </p>
        </div>
      </div>

      {/* Band & Guard Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-2 space-y-1">
          <label
            htmlFor="rf-band-select"
            className="mono text-[10px] text-[var(--ink-muted)] block"
          >
            TUNING SPECTRUM BAND
          </label>
          <select
            id="rf-band-select"
            disabled={isReadOnly}
            value={activePlan.bandId}
            onChange={(e) =>
              updatePlan({
                ...activePlan,
                bandId: e.target.value as RfBandId,
              })
            }
            className="w-full px-3 py-1.5 text-xs bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
          >
            {RF_BAND_PRESETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="rf-spacing-select"
            className="mono text-[10px] text-[var(--ink-muted)] block"
          >
            MIN CHANNEL SPACING
          </label>
          <select
            id="rf-spacing-select"
            disabled={isReadOnly}
            value={activePlan.minChannelSpacingKhz}
            onChange={(e) =>
              updatePlan({
                ...activePlan,
                minChannelSpacingKhz: Number(e.target.value) || 350,
              })
            }
            className="w-full px-3 py-1.5 text-xs bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
          >
            <option value={250}>250 kHz (High Density)</option>
            <option value={350}>350 kHz (Standard Digital/Analog)</option>
            <option value={400}>400 kHz (Robust Touring Margin)</option>
            <option value={500}>500 kHz (Wide Guard)</option>
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="rf-imd-guard-select"
            className="mono text-[10px] text-[var(--ink-muted)] block"
          >
            2-TX / 3-TX IMD GUARD
          </label>
          <select
            id="rf-imd-guard-select"
            disabled={isReadOnly}
            value={`${activePlan.imd2TxGuardKhz}-${activePlan.imd3TxGuardKhz}`}
            onChange={(e) => {
              const [g2, g3] = e.target.value.split('-').map(Number);
              updatePlan({
                ...activePlan,
                imd2TxGuardKhz: g2 || 150,
                imd3TxGuardKhz: g3 || 100,
              });
            }}
            className="w-full px-3 py-1.5 text-xs bg-white border border-[var(--ink-faint)] rounded focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
          >
            <option value="100-75">±100 kHz / ±75 kHz (Tight)</option>
            <option value="150-100">±150 kHz / ±100 kHz (Standard)</option>
            <option value="200-150">±200 kHz / ±150 kHz (Conservative)</option>
          </select>
        </div>
      </div>

      {/* Spectrum Visualizer & UHF TV Channel Exclusions */}
      {analysis.band.supportsTvChannels && (
        <div className="space-y-3 pt-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 className="mono text-[11px] font-bold text-[var(--ink)]">
                UHF TV Channel Map (470–608 MHz · Click to Toggle DTV Interference Exclusion)
              </h3>
              <p className="sans text-[11px] text-[var(--ink-muted)]">
                Shaded blocks are occupied by local DTV broadcast stations; vertical pins show assigned RF transmitters.
              </p>
            </div>
            <span className="mono text-[10px] text-[var(--ink-muted)] tabular-nums">
              {activePlan.excludedTvChannels.length} DTV channel(s) excluded
            </span>
          </div>

          {/* Interactive 23-Channel UHF TV Strip */}
          <div className="grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-[repeat(23,minmax(0,1fr))] gap-1">
            {UHF_TV_CHANNELS.map((tv) => {
              const isInSelectedBand =
                tv.endMhz > analysis.band.minMhz && tv.startMhz < analysis.band.maxMhz;
              const isExcluded = (activePlan.excludedTvChannels || []).includes(tv.channel);
              const carriersInChannel = analysis.channels.filter((c) => c.tvChannel === tv.channel);

              return (
                <button
                  key={tv.channel}
                  type="button"
                  disabled={isReadOnly || !isInSelectedBand}
                  onClick={() => handleToggleTvChannel(tv.channel)}
                  title={`TV Ch ${tv.channel} (${tv.startMhz}–${tv.endMhz} MHz)${
                    isExcluded ? ' — Excluded (Occupied DTV)' : ' — Clear'
                  }`}
                  className={`p-1.5 rounded border text-center transition cursor-pointer disabled:opacity-35 relative ${
                    isExcluded
                      ? 'bg-rose-50 border-rose-300 text-rose-800'
                      : carriersInChannel.length > 0
                      ? 'bg-white border-[var(--accent)] text-[var(--ink)]'
                      : 'bg-[var(--bg)] border-[var(--ink-faint)] text-[var(--ink-muted)] hover:border-[var(--ink)]'
                  }`}
                >
                  <span className="mono text-[9px] font-bold block leading-none tabular-nums">
                    {tv.channel}
                  </span>
                  <span className="mono text-[8px] opacity-70 block mt-0.5 tabular-nums">
                    {tv.startMhz}
                  </span>
                  {carriersInChannel.length > 0 && (
                    <span className="mono text-[8px] font-bold text-[var(--accent)] block mt-0.5 tabular-nums">
                      {carriersInChannel.length}tx
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Continuous Spectrum Carrier Plot */}
          <div className="relative h-9 bg-white border border-[var(--ink-faint)] rounded overflow-hidden">
            {UHF_TV_CHANNELS.map((tv) => {
              const span = analysis.band.maxMhz - analysis.band.minMhz;
              if (tv.endMhz <= analysis.band.minMhz || tv.startMhz >= analysis.band.maxMhz) {
                return null;
              }
              const lo = Math.max(tv.startMhz, analysis.band.minMhz);
              const hi = Math.min(tv.endMhz, analysis.band.maxMhz);
              const leftPct = ((lo - analysis.band.minMhz) / span) * 100;
              const widthPct = ((hi - lo) / span) * 100;
              const isExcluded = (activePlan.excludedTvChannels || []).includes(tv.channel);

              return (
                <div
                  key={tv.channel}
                  style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                  className={`absolute inset-y-0 border-r border-[var(--ink-faint)] ${
                    isExcluded ? 'bg-rose-100/80' : 'bg-transparent'
                  }`}
                />
              );
            })}

            {analysis.channels.map((entry) => {
              const span = analysis.band.maxMhz - analysis.band.minMhz;
              if (
                entry.channel.frequencyMhz < analysis.band.minMhz ||
                entry.channel.frequencyMhz > analysis.band.maxMhz
              ) {
                return null;
              }
              const leftPct =
                ((entry.channel.frequencyMhz - analysis.band.minMhz) / span) * 100;
              const color = entry.isClean
                ? zoneColorById.get(entry.channel.zoneId) || '#5e43f3'
                : '#dc2626';

              return (
                <div
                  key={entry.channel.id}
                  title={`${entry.channel.label}: ${entry.channel.frequencyMhz.toFixed(3)} MHz (${
                    entry.isClean ? 'Clean' : entry.conflicts[0]?.message
                  })`}
                  style={{ left: `${leftPct}%`, backgroundColor: color }}
                  className="absolute top-1 bottom-1 w-1 -translate-x-1/2 rounded-xs opacity-90"
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Multi-Stage Antenna Distribution Zones */}
      <div className="space-y-3 pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="mono text-[11px] font-bold text-[var(--ink)]">
              Antenna Distribution Zones ({activePlan.zones.length}/16)
            </h3>
            <p className="sans text-[11px] text-[var(--ink-muted)]">
              Group receivers by stage RF world; mark isolated halls to allow safe frequency reuse without cross-zone IMD.
            </p>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={handleAddZone}
              className="mono text-[10px] font-bold px-3 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--accent)] transition inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>Add Antenna Zone</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {analysis.zoneSummaries.map(({ zone, channelCount, conflictCount }) => (
            <div
              key={zone.id}
              className="p-3.5 rounded-md border border-[var(--ink-faint)] bg-[var(--bg)]/45 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  disabled={isReadOnly}
                  maxLength={80}
                  value={zone.name}
                  onChange={(e) => handleUpdateZone(zone.id, { name: e.target.value })}
                  className="font-semibold text-sm text-[var(--ink)] bg-transparent border-b border-transparent focus:border-[var(--accent)] focus:outline-none w-full"
                />
                <div className="flex items-center gap-2 shrink-0 mono text-[10px] tabular-nums">
                  <span className="text-[var(--ink-muted)]">
                    {channelCount}ch{conflictCount > 0 ? ` · ${conflictCount}!` : ''}
                  </span>
                  {!isReadOnly && activePlan.zones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveZone(zone.id)}
                      className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label={`Delete zone ${zone.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <select
                  disabled={isReadOnly}
                  value={zone.antennaType}
                  onChange={(e) =>
                    handleUpdateZone(zone.id, { antennaType: e.target.value as RfAntennaType })
                  }
                  className="flex-1 text-xs bg-white border border-[var(--ink-faint)] rounded px-2 py-1 focus:outline-none disabled:opacity-60"
                >
                  {Object.entries(RF_ANTENNA_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={isReadOnly}
                  onClick={() => handleUpdateZone(zone.id, { isIsolated: !zone.isIsolated })}
                  className={`mono text-[10px] px-2.5 py-1 rounded border transition cursor-pointer shrink-0 ${
                    zone.isIsolated
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-bold'
                      : 'bg-white border-[var(--ink-faint)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {zone.isIsolated ? 'RF Isolated' : 'Coupled Open-Air'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Coordinated Channels Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedZoneFilter('all')}
              className={`mono text-[10px] px-3 py-1 rounded-full transition cursor-pointer ${
                selectedZoneFilter === 'all'
                  ? 'bg-[var(--ink)] text-white font-bold'
                  : 'bg-[var(--bg)] text-[var(--ink-muted)] border border-[var(--ink-faint)] hover:text-[var(--ink)]'
              }`}
            >
              All Zones ({activePlan.channels.length})
            </button>
            {activePlan.zones.map((z) => {
              const count = activePlan.channels.filter((c) => c.zoneId === z.id).length;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setSelectedZoneFilter(z.id)}
                  className={`mono text-[10px] px-3 py-1 rounded-full transition cursor-pointer ${
                    selectedZoneFilter === z.id
                      ? 'bg-[var(--accent)] text-white font-bold'
                      : 'bg-[var(--bg)] text-[var(--ink-muted)] border border-[var(--ink-faint)] hover:text-[var(--ink)]'
                  }`}
                >
                  {z.name} ({count})
                </button>
              );
            })}
          </div>

          {!isReadOnly && (
            <button
              type="button"
              onClick={handleAddChannel}
              className="accent-btn py-1.5 px-3"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add RF Channel</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto border border-[var(--ink-faint)] rounded-md bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--bg)] mono text-[10px] font-bold text-[var(--ink-muted)] border-b border-[var(--ink-faint)]">
                <th className="py-2.5 px-3">Channel / Talent</th>
                <th className="py-2.5 px-3">Antenna Zone</th>
                <th className="py-2.5 px-3">Device Type</th>
                <th className="py-2.5 px-3 text-right">Frequency (MHz)</th>
                <th className="py-2.5 px-2 text-center">TV Ch</th>
                <th className="py-2.5 px-3">Coordination & IMD Status</th>
                <th className="py-2.5 px-2 text-center">Lock</th>
                <th className="py-2.5 px-2 text-center">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ink-faint)] text-xs tabular-nums">
              {filteredChannels.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-[var(--ink-muted)]">
                    No RF channels in this zone yet. Click "Add RF Channel" or "Sync From Gear".
                  </td>
                </tr>
              )}
              {filteredChannels.map(({ channel, tvChannel, conflicts, isClean }) => (
                <tr
                  key={channel.id}
                  className={isClean ? 'hover:bg-slate-50/70' : 'bg-rose-50/40'}
                >
                  <td className="py-2.5 px-3 min-w-[170px]">
                    <input
                      type="text"
                      maxLength={80}
                      disabled={isReadOnly}
                      value={channel.label}
                      onChange={(e) => handleUpdateChannel(channel.id, { label: e.target.value })}
                      className="w-full font-semibold text-[var(--ink)] bg-transparent border-b border-transparent focus:border-[var(--accent)] focus:outline-none"
                    />
                  </td>

                  <td className="py-2.5 px-3">
                    <select
                      disabled={isReadOnly}
                      value={channel.zoneId}
                      onChange={(e) => handleUpdateChannel(channel.id, { zoneId: e.target.value })}
                      className="text-xs bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-2 py-1 focus:outline-none disabled:opacity-60"
                    >
                      {activePlan.zones.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.name}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="py-2.5 px-3">
                    <select
                      disabled={isReadOnly}
                      value={channel.deviceType}
                      onChange={(e) =>
                        handleUpdateChannel(channel.id, {
                          deviceType: e.target.value as RfDeviceType,
                        })
                      }
                      className="text-xs bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-2 py-1 focus:outline-none disabled:opacity-60"
                    >
                      {Object.entries(RF_DEVICE_LABELS).map(([k, label]) => (
                        <option key={k} value={k}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </td>

                  <td className="py-2.5 px-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <input
                        type="number"
                        step="0.025"
                        min="174"
                        max="960"
                        disabled={isReadOnly}
                        value={channel.frequencyMhz}
                        onChange={(e) =>
                          handleUpdateChannel(channel.id, {
                            frequencyMhz:
                              Math.round((parseFloat(e.target.value) || 470) * 1000) / 1000,
                          })
                        }
                        className="mono text-xs font-bold text-right w-20 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-60"
                      />
                    </div>
                  </td>

                  <td className="py-2.5 px-2 text-center mono text-[11px] text-[var(--ink-muted)]">
                    {tvChannel !== null ? `Ch ${tvChannel}` : '—'}
                  </td>

                  <td className="py-2.5 px-3 max-w-[260px]">
                    {isClean ? (
                      <span className="mono text-[10px] font-bold text-emerald-700 inline-flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        <span>Clean · Zero IMD</span>
                      </span>
                    ) : (
                      <div className="text-[11px] text-rose-700 flex items-start gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{conflicts[0]?.message}</span>
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-2 text-center">
                    <button
                      type="button"
                      disabled={isReadOnly}
                      title={channel.locked ? 'Unlock frequency' : 'Lock frequency during auto-coordinate'}
                      onClick={() =>
                        handleUpdateChannel(channel.id, { locked: !channel.locked })
                      }
                      className={`p-1 transition cursor-pointer ${
                        channel.locked
                          ? 'text-[var(--accent)]'
                          : 'text-slate-400 hover:text-[var(--ink)]'
                      }`}
                    >
                      {channel.locked ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </td>

                  <td className="py-2.5 px-2 text-center">
                    <button
                      type="button"
                      disabled={isReadOnly}
                      onClick={() => handleRemoveChannel(channel.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer disabled:opacity-40"
                      aria-label={`Remove RF channel ${channel.label}`}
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
    </section>
  );
};
