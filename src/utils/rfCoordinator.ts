import {
  EquipmentItem,
  RfAntennaType,
  RfAntennaZone,
  RfBandId,
  RfChannelAssignment,
  RfCoordinationPlan,
  RfDeviceType,
} from '../types/project';

export interface RfBandSpec {
  id: RfBandId;
  label: string;
  shortLabel: string;
  minMhz: number;
  maxMhz: number;
  supportsTvChannels: boolean;
  description: string;
}

export const RF_BAND_PRESETS: RfBandSpec[] = [
  {
    id: 'uhf_full',
    label: '470–608 MHz (Full US UHF TV Ch 14–36)',
    shortLabel: '470–608 MHz',
    minMhz: 470.0,
    maxMhz: 608.0,
    supportsTvChannels: true,
    description: 'Post-repack FCC Part 74 UHF wireless microphone & IEM spectrum',
  },
  {
    id: 'uhf_low',
    label: '470–536 MHz (UHF Low · TV Ch 14–24)',
    shortLabel: '470–536 MHz',
    minMhz: 470.0,
    maxMhz: 536.0,
    supportsTvChannels: true,
    description: 'Lower UHF sub-band (Shure G50 / Sennheiser A1 range)',
  },
  {
    id: 'uhf_high',
    label: '536–608 MHz (UHF High · TV Ch 25–36)',
    shortLabel: '536–608 MHz',
    minMhz: 536.0,
    maxMhz: 608.0,
    supportsTvChannels: true,
    description: 'Upper UHF sub-band (Shure H50 / J50 / Sennheiser A–G range)',
  },
  {
    id: 'duplex_gap',
    label: '653–663 MHz (600 MHz Duplex Gap)',
    shortLabel: '653–663 MHz',
    minMhz: 653.0,
    maxMhz: 663.0,
    supportsTvChannels: false,
    description: 'Emergency / auxiliary overflow spectrum (20mW max licensed / 2mW unlicensed)',
  },
  {
    id: 'stl_900',
    label: '941.5–960 MHz (941 MHz Studio-Transmitter Band)',
    shortLabel: '941–960 MHz',
    minMhz: 941.5,
    maxMhz: 960.0,
    supportsTvChannels: false,
    description: 'Part 74 licensed broadcast auxiliary / point-to-point wireless IFB & mics',
  },
];

export const RF_ANTENNA_LABELS: Record<RfAntennaType, string> = {
  lpda_directional: 'Dual LPDA Sharkfins + Active Combiner',
  helical_diversity: 'Circular Helical + Diversity Distro',
  omni_whip: 'Local Omni ½-Wave Whips',
  rf_over_fiber: 'RF-over-Fiber Remote Zone',
};

export const RF_DEVICE_LABELS: Record<RfDeviceType, string> = {
  mic_handheld: 'Handheld Mic',
  mic_bodypack: 'Lav / Headset Pack',
  iem: 'In-Ear Monitor (IEM)',
  comms: 'Wireless Intercom',
  instrument: 'Instrument TX',
};

export interface UhfTvChannel {
  channel: number;
  startMhz: number;
  endMhz: number;
}

// FCC UHF TV Channels 14 through 36 (each 6 MHz wide starting at 470 MHz)
export const UHF_TV_CHANNELS: UhfTvChannel[] = Array.from({ length: 23 }, (_, idx) => {
  const channel = 14 + idx;
  const startMhz = 470 + idx * 6;
  return {
    channel,
    startMhz,
    endMhz: startMhz + 6,
  };
});

export function getTvChannelForFreq(freqMhz: number): number | null {
  if (freqMhz < 470 || freqMhz >= 608) return null;
  const offset = Math.floor((freqMhz - 470) / 6);
  const ch = 14 + offset;
  return ch >= 14 && ch <= 36 ? ch : null;
}

export interface RfConflict {
  type: 'dtv' | 'out_of_band' | 'fundamental' | 'imd_2tx' | 'imd_3tx';
  severity: 'critical' | 'warning';
  message: string;
  relatedChannelIds: string[];
}

export interface RfChannelAnalysis {
  channel: RfChannelAssignment;
  tvChannel: number | null;
  conflicts: RfConflict[];
  isClean: boolean;
}

export interface RfZoneSummary {
  zone: RfAntennaZone;
  channelCount: number;
  conflictCount: number;
}

export interface RfAnalysisResult {
  band: RfBandSpec;
  channels: RfChannelAnalysis[];
  zoneSummaries: RfZoneSummary[];
  cleanCount: number;
  conflictCount: number;
  dtvConflictCount: number;
  fundamentalConflictCount: number;
  imd2TxCount: number;
  imd3TxCount: number;
  usableSpectrumMhz: number;
  totalTvChannelsInBand: number;
  clearTvChannelsInBand: number;
}

function areZonesCoupled(zA?: RfAntennaZone, zB?: RfAntennaZone): boolean {
  if (!zA || !zB) return true;
  if (zA.id === zB.id) return true;
  // Isolated zones (>150ft or shielded walls) do not trigger cross-zone IMD
  return !(zA.isIsolated && zB.isIsolated);
}

export function analyzeRfPlan(plan: RfCoordinationPlan): RfAnalysisResult {
  const band = RF_BAND_PRESETS.find((b) => b.id === plan.bandId) || RF_BAND_PRESETS[0];
  const excludedSet = new Set(plan.excludedTvChannels || []);
  const zoneById = new Map(plan.zones.map((z) => [z.id, z]));

  const minSpacingMhz = (plan.minChannelSpacingKhz || 350) / 1000;
  const imd2GuardMhz = (plan.imd2TxGuardKhz || 150) / 1000;
  const imd3GuardMhz = (plan.imd3TxGuardKhz || 100) / 1000;

  const conflictMap = new Map<string, RfConflict[]>();
  for (const ch of plan.channels) {
    conflictMap.set(ch.id, []);
  }

  let dtvConflictCount = 0;
  let fundamentalConflictCount = 0;
  let imd2TxCount = 0;
  let imd3TxCount = 0;

  // 1. Out-of-band & DTV channel exclusions
  for (const ch of plan.channels) {
    const f = Number(ch.frequencyMhz) || 0;
    const list = conflictMap.get(ch.id)!;

    if (f < band.minMhz || f > band.maxMhz) {
      list.push({
        type: 'out_of_band',
        severity: 'critical',
        message: `${f.toFixed(3)} MHz is outside ${band.shortLabel}.`,
        relatedChannelIds: [ch.id],
      });
    }

    const tvCh = getTvChannelForFreq(f);
    if (tvCh !== null && excludedSet.has(tvCh)) {
      dtvConflictCount += 1;
      list.push({
        type: 'dtv',
        severity: 'critical',
        message: `Lands inside excluded DTV Channel ${tvCh} (${470 + (tvCh - 14) * 6}–${
          476 + (tvCh - 14) * 6
        } MHz).`,
        relatedChannelIds: [ch.id],
      });
    }
  }

  // 2. Pairwise Fundamental Spacing & 2-Transmitter 3rd-Order IMD (2*f_a - f_b)
  const channels = plan.channels;
  for (let i = 0; i < channels.length; i++) {
    for (let j = i + 1; j < channels.length; j++) {
      const a = channels[i];
      const b = channels[j];
      if (!areZonesCoupled(zoneById.get(a.zoneId), zoneById.get(b.zoneId))) continue;

      const diff = Math.abs(a.frequencyMhz - b.frequencyMhz);
      if (diff < minSpacingMhz - 1e-6) {
        fundamentalConflictCount += 1;
        const msg = `Too close to ${b.label} (${b.frequencyMhz.toFixed(3)} MHz, Δ=${Math.round(
          diff * 1000
        )} kHz < ${plan.minChannelSpacingKhz} kHz).`;
        const msgB = `Too close to ${a.label} (${a.frequencyMhz.toFixed(3)} MHz, Δ=${Math.round(
          diff * 1000
        )} kHz < ${plan.minChannelSpacingKhz} kHz).`;
        conflictMap.get(a.id)!.push({
          type: 'fundamental',
          severity: 'critical',
          message: msg,
          relatedChannelIds: [b.id],
        });
        conflictMap.get(b.id)!.push({
          type: 'fundamental',
          severity: 'critical',
          message: msgB,
          relatedChannelIds: [a.id],
        });
      }

      // Check 2-Tx 3rd-order IMD products against all coupled carriers k
      const imdLow = 2 * a.frequencyMhz - b.frequencyMhz;
      const imdHigh = 2 * b.frequencyMhz - a.frequencyMhz;

      for (let k = 0; k < channels.length; k++) {
        if (k === i || k === j) continue;
        const c = channels[k];
        if (
          !areZonesCoupled(zoneById.get(c.zoneId), zoneById.get(a.zoneId)) &&
          !areZonesCoupled(zoneById.get(c.zoneId), zoneById.get(b.zoneId))
        ) {
          continue;
        }

        if (Math.abs(c.frequencyMhz - imdLow) < imd2GuardMhz - 1e-6) {
          imd2TxCount += 1;
          conflictMap.get(c.id)!.push({
            type: 'imd_2tx',
            severity: 'critical',
            message: `Hit by 2-Tx 3rd-order IMD: 2×${a.frequencyMhz.toFixed(
              3
            )} − ${b.frequencyMhz.toFixed(3)} = ${imdLow.toFixed(3)} MHz.`,
            relatedChannelIds: [a.id, b.id],
          });
        }
        if (Math.abs(c.frequencyMhz - imdHigh) < imd2GuardMhz - 1e-6) {
          imd2TxCount += 1;
          conflictMap.get(c.id)!.push({
            type: 'imd_2tx',
            severity: 'critical',
            message: `Hit by 2-Tx 3rd-order IMD: 2×${b.frequencyMhz.toFixed(
              3
            )} − ${a.frequencyMhz.toFixed(3)} = ${imdHigh.toFixed(3)} MHz.`,
            relatedChannelIds: [a.id, b.id],
          });
        }
      }
    }
  }

  // 3. Three-Transmitter 3rd-Order IMD (f_a + f_b - f_c), bounded to first 48 channels for O(N^3) responsiveness
  const limitN = Math.min(channels.length, 48);
  for (let i = 0; i < limitN; i++) {
    for (let j = i + 1; j < limitN; j++) {
      const a = channels[i];
      const b = channels[j];
      if (!areZonesCoupled(zoneById.get(a.zoneId), zoneById.get(b.zoneId))) continue;

      for (let cIdx = 0; cIdx < limitN; cIdx++) {
        if (cIdx === i || cIdx === j) continue;
        const c = channels[cIdx];
        if (!areZonesCoupled(zoneById.get(a.zoneId), zoneById.get(c.zoneId))) continue;

        const imd3 = a.frequencyMhz + b.frequencyMhz - c.frequencyMhz;
        if (imd3 < band.minMhz - 1 || imd3 > band.maxMhz + 1) continue;

        for (let k = 0; k < limitN; k++) {
          if (k === i || k === j || k === cIdx) continue;
          const victim = channels[k];
          if (!areZonesCoupled(zoneById.get(victim.zoneId), zoneById.get(a.zoneId))) continue;

          if (Math.abs(victim.frequencyMhz - imd3) < imd3GuardMhz - 1e-6) {
            const list = conflictMap.get(victim.id)!;
            // Avoid flooding duplicate 3-Tx entries for the same triple
            if (list.filter((cf) => cf.type === 'imd_3tx').length < 3) {
              imd3TxCount += 1;
              list.push({
                type: 'imd_3tx',
                severity: 'warning',
                message: `3-Tx 3rd-order IMD (${a.frequencyMhz.toFixed(
                  3
                )} + ${b.frequencyMhz.toFixed(3)} − ${c.frequencyMhz.toFixed(
                  3
                )} = ${imd3.toFixed(3)} MHz).`,
                relatedChannelIds: [a.id, b.id, c.id],
              });
            }
          }
        }
      }
    }
  }

  const channelAnalyses: RfChannelAnalysis[] = channels.map((ch) => {
    const conflicts = conflictMap.get(ch.id) || [];
    return {
      channel: ch,
      tvChannel: getTvChannelForFreq(ch.frequencyMhz),
      conflicts,
      isClean: conflicts.length === 0,
    };
  });

  const cleanCount = channelAnalyses.filter((c) => c.isClean).length;
  const conflictCount = channelAnalyses.length - cleanCount;

  const zoneSummaries: RfZoneSummary[] = plan.zones.map((zone) => {
    const zChs = channelAnalyses.filter((c) => c.channel.zoneId === zone.id);
    return {
      zone,
      channelCount: zChs.length,
      conflictCount: zChs.filter((c) => !c.isClean).length,
    };
  });

  // Compute usable spectrum width
  const tvInBand = band.supportsTvChannels
    ? UHF_TV_CHANNELS.filter(
        (tv) => tv.endMhz > band.minMhz && tv.startMhz < band.maxMhz
      )
    : [];
  const clearTvChannels = tvInBand.filter((tv) => !excludedSet.has(tv.channel));

  let usableSpectrumMhz = band.maxMhz - band.minMhz;
  if (band.supportsTvChannels) {
    usableSpectrumMhz = clearTvChannels.reduce((acc, tv) => {
      const lo = Math.max(tv.startMhz, band.minMhz);
      const hi = Math.min(tv.endMhz, band.maxMhz);
      return acc + Math.max(0, hi - lo);
    }, 0);
  }

  return {
    band,
    channels: channelAnalyses,
    zoneSummaries,
    cleanCount,
    conflictCount,
    dtvConflictCount,
    fundamentalConflictCount,
    imd2TxCount,
    imd3TxCount,
    usableSpectrumMhz,
    totalTvChannelsInBand: tvInBand.length,
    clearTvChannelsInBand: clearTvChannels.length,
  };
}

/**
 * Coordinates conflict-free UHF frequencies on a 25 kHz grid across clear TV channels,
 * keeping locked channels fixed and enforcing fundamental, 2-Tx IMD, and 3-Tx IMD guards.
 */
export function autoCoordinateRfPlan(plan: RfCoordinationPlan): {
  plan: RfCoordinationPlan;
  coordinatedCount: number;
  unplacedCount: number;
} {
  const band = RF_BAND_PRESETS.find((b) => b.id === plan.bandId) || RF_BAND_PRESETS[0];
  const excludedSet = new Set(plan.excludedTvChannels || []);
  const zoneById = new Map(plan.zones.map((z) => [z.id, z]));

  const minSpacingMhz = (plan.minChannelSpacingKhz || 350) / 1000;
  const imd2GuardMhz = (plan.imd2TxGuardKhz || 150) / 1000;
  const imd3GuardMhz = (plan.imd3TxGuardKhz || 100) / 1000;

  // Build candidate 25 kHz grid inside band and outside excluded DTV channels
  // Avoid 150 kHz guard right on TV channel edges to prevent adjacent DTV splatter
  const edgeGuardMhz = 0.15;
  const candidates: number[] = [];
  const stepMhz = 0.025;

  for (
    let f = Math.round((band.minMhz + edgeGuardMhz) * 1000) / 1000;
    f <= band.maxMhz - edgeGuardMhz;
    f = Math.round((f + stepMhz) * 1000) / 1000
  ) {
    const tvCh = getTvChannelForFreq(f);
    if (tvCh !== null && excludedSet.has(tvCh)) continue;
    candidates.push(f);
  }

  // Keep locked channels fixed first
  const lockedChannels = plan.channels.filter((c) => c.locked);
  const unlockedChannels = plan.channels.filter((c) => !c.locked);

  const placed: RfChannelAssignment[] = [...lockedChannels];
  let coordinatedCount = 0;
  let unplacedCount = 0;

  const isCandidateValid = (candFreq: number, zoneId: string): boolean => {
    const zNew = zoneById.get(zoneId);
    const coupled = placed.filter((p) => areZonesCoupled(zNew, zoneById.get(p.zoneId)));

    // 1. Fundamental spacing
    for (const p of coupled) {
      if (Math.abs(candFreq - p.frequencyMhz) < minSpacingMhz - 1e-6) {
        return false;
      }
    }

    // 2. 2-Tx 3rd-order IMD: check both directions (new carrier hits existing IMD, AND new carrier creates IMD hitting existing)
    for (let i = 0; i < coupled.length; i++) {
      const fA = coupled[i].frequencyMhz;
      // New + existing pairs creating IMD on another existing
      for (let j = 0; j < coupled.length; j++) {
        if (i === j) continue;
        const fB = coupled[j].frequencyMhz;
        // IMD from (candFreq, fA) hitting fB:
        if (Math.abs(2 * candFreq - fA - fB) < imd2GuardMhz - 1e-6) return false;
        if (Math.abs(2 * fA - candFreq - fB) < imd2GuardMhz - 1e-6) return false;
        // Existing IMD (2*fA - fB) hitting candFreq:
        if (Math.abs(2 * fA - fB - candFreq) < imd2GuardMhz - 1e-6) return false;
      }
    }

    // 3. 3-Tx 3rd-order IMD for reasonable channel counts (<= 36 coupled)
    const checkCount = Math.min(coupled.length, 32);
    for (let i = 0; i < checkCount; i++) {
      for (let j = i + 1; j < checkCount; j++) {
        const fA = coupled[i].frequencyMhz;
        const fB = coupled[j].frequencyMhz;
        for (let k = 0; k < checkCount; k++) {
          if (k === i || k === j) continue;
          const fC = coupled[k].frequencyMhz;
          // Existing triple hitting candidate
          if (Math.abs(fA + fB - fC - candFreq) < imd3GuardMhz - 1e-6) return false;
        }
      }
    }

    return true;
  };

  // Use deterministic prime stride through candidates so channels spread organically without falling on uniform harmonic intervals
  const totalCands = candidates.length;
  let searchOffset = 7;

  const coordinatedUnlocked: RfChannelAssignment[] = unlockedChannels.map((ch) => {
    let chosen: number | null = null;
    if (totalCands > 0) {
      for (let step = 0; step < totalCands; step++) {
        const idx = (searchOffset + step * 13) % totalCands;
        const cand = candidates[idx];
        if (isCandidateValid(cand, ch.zoneId)) {
          chosen = cand;
          searchOffset = (idx + 17) % totalCands;
          break;
        }
      }
    }

    if (chosen !== null) {
      coordinatedCount += 1;
      const updated: RfChannelAssignment = {
        ...ch,
        frequencyMhz: chosen,
        bandRangeLabel: band.shortLabel,
      };
      placed.push(updated);
      return updated;
    }

    unplacedCount += 1;
    placed.push(ch);
    return ch;
  });

  // Preserve original channel ordering
  const updatedById = new Map<string, RfChannelAssignment>(
    [...lockedChannels, ...coordinatedUnlocked].map((c) => [c.id, c])
  );

  return {
    plan: {
      ...plan,
      channels: plan.channels.map((c) => updatedById.get(c.id) || c),
    },
    coordinatedCount,
    unplacedCount,
  };
}

/**
 * Extracts wireless RF channels from a project's equipment list (mics, IEMs, wireless comms).
 */
export function extractRfChannelsFromEquipment(
  equipment: EquipmentItem[],
  defaultZoneId: string,
  bandLabel: string
): RfChannelAssignment[] {
  const extracted: RfChannelAssignment[] = [];

  equipment.forEach((item) => {
    const lower = `${item.name} ${item.description || ''}`.toLowerCase();
    const looksWireless =
      lower.includes('wireless') ||
      lower.includes('uhf') ||
      lower.includes('rf') ||
      lower.includes('mic') ||
      lower.includes('iem') ||
      lower.includes('in-ear') ||
      lower.includes('intercom') ||
      lower.includes('freespeak') ||
      lower.includes('bolero') ||
      item.category === 'comms';

    if (!looksWireless) return;

    // Infer channel count from name like "16-Channel", "4x Wireless", or fallback to quantity * 2
    let chCount = Math.max(1, item.quantity || 1);
    const chMatch = lower.match(/(\d+)\s*[-\s]?(ch|channel|channels|mic|mics)/i);
    if (chMatch) {
      const parsed = parseInt(chMatch[1], 10);
      if (parsed > 0 && parsed <= 32) {
        chCount = parsed * Math.max(1, item.quantity || 1);
      }
    }
    chCount = Math.min(chCount, 24);

    let deviceType: RfDeviceType = 'mic_handheld';
    if (lower.includes('iem') || lower.includes('in-ear')) {
      deviceType = 'iem';
    } else if (lower.includes('intercom') || item.category === 'comms') {
      deviceType = 'comms';
    } else if (lower.includes('lav') || lower.includes('headset') || lower.includes('bodypack')) {
      deviceType = 'mic_bodypack';
    }

    const shortBase = item.name.split('(')[0].trim().slice(0, 32);
    for (let i = 0; i < chCount; i++) {
      if (extracted.length >= 64) break;
      extracted.push({
        id: `rf_${Date.now().toString(36)}_${extracted.length}_${Math.random()
          .toString(36)
          .slice(2, 5)}`,
        label: chCount > 1 ? `${shortBase} #${i + 1}` : shortBase,
        zoneId: defaultZoneId,
        deviceType,
        bandRangeLabel: bandLabel,
        frequencyMhz: 470.5,
        locked: false,
        sourceEquipmentId: item.id,
      });
    }
  });

  return extracted;
}

export function createDefaultRfPlan(equipment: EquipmentItem[] = []): RfCoordinationPlan {
  const zones: RfAntennaZone[] = [
    {
      id: 'zone_main_stage',
      name: 'Main Stage / Keynote',
      antennaType: 'lpda_directional',
      isIsolated: false,
      stageNotes: 'Stage Left RF world with dual sharkfin LPDAs & UA844/UA845 distro',
    },
    {
      id: 'zone_stage_b',
      name: 'Stage B / Breakout Hall',
      antennaType: 'helical_diversity',
      isIsolated: true,
      stageNotes: 'RF-isolated adjacent hall or remote RF-over-fiber link',
    },
  ];

  const basePlan: RfCoordinationPlan = {
    bandId: 'uhf_full',
    excludedTvChannels: [16, 21, 28],
    minChannelSpacingKhz: 350,
    imd2TxGuardKhz: 150,
    imd3TxGuardKhz: 100,
    zones,
    channels: [],
  };

  const imported = extractRfChannelsFromEquipment(equipment, zones[0].id, '470–608 MHz');
  if (imported.length > 0) {
    basePlan.channels = imported;
    return autoCoordinateRfPlan(basePlan).plan;
  }

  // Clean starter multi-stage RF setup
  basePlan.channels = [
    {
      id: 'rf_init_1',
      label: 'Keynote HH #1 (Main)',
      zoneId: zones[0].id,
      deviceType: 'mic_handheld',
      bandRangeLabel: '470–608 MHz',
      frequencyMhz: 471.375,
      locked: false,
    },
    {
      id: 'rf_init_2',
      label: 'Keynote Lav #2 (Main)',
      zoneId: zones[0].id,
      deviceType: 'mic_bodypack',
      bandRangeLabel: '470–608 MHz',
      frequencyMhz: 473.125,
      locked: false,
    },
    {
      id: 'rf_init_3',
      label: 'Panelist HH #3 (Main)',
      zoneId: zones[0].id,
      deviceType: 'mic_handheld',
      bandRangeLabel: '470–608 MHz',
      frequencyMhz: 476.625,
      locked: false,
    },
    {
      id: 'rf_init_4',
      label: 'Stage Mgr IEM Mix',
      zoneId: zones[0].id,
      deviceType: 'iem',
      bandRangeLabel: '470–608 MHz',
      frequencyMhz: 482.250,
      locked: false,
    },
    {
      id: 'rf_init_5',
      label: 'Stage B Moderator HH',
      zoneId: zones[1].id,
      deviceType: 'mic_handheld',
      bandRangeLabel: '470–608 MHz',
      frequencyMhz: 494.450,
      locked: false,
    },
    {
      id: 'rf_init_6',
      label: 'Showcaller Wireless Comms',
      zoneId: zones[0].id,
      deviceType: 'comms',
      bandRangeLabel: '470–608 MHz',
      frequencyMhz: 501.825,
      locked: false,
    },
  ];

  return autoCoordinateRfPlan(basePlan).plan;
}
