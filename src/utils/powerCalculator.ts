import { EquipmentCategory, EquipmentItem, PowerFeedType } from '../types/project';

export type PowerLoadMode = 'nameplate' | 'nec_continuous' | 'show_diversity';

export type VenueServiceTier =
  | 'edison_only'
  | 'l21_30_3p'
  | 'distro_60a_3p'
  | 'camlock_100a_3p'
  | 'camlock_200a_3p'
  | 'camlock_400a_3p';

export interface VenueServiceOption {
  id: VenueServiceTier;
  label: string;
  shortLabel: string;
  ampsPerLeg: number;
  isThreePhase: boolean;
  description: string;
}

export const VENUE_SERVICE_OPTIONS: VenueServiceOption[] = [
  {
    id: 'edison_only',
    label: 'Dedicated 120V 20A Circuits Only',
    shortLabel: '120V 20A Circuits',
    ampsPerLeg: 20,
    isThreePhase: false,
    description: 'Standard room wall outlets (16A continuous per 20A breaker)',
  },
  {
    id: 'l21_30_3p',
    label: '30A 120/208V 3Φ (L21-30R)',
    shortLabel: '30A 3Φ L21-30',
    ampsPerLeg: 30,
    isThreePhase: true,
    description: '30A per leg (24A continuous NEC limit · 10.8 kVA peak)',
  },
  {
    id: 'distro_60a_3p',
    label: '60A 120/208V 3Φ Distro',
    shortLabel: '60A 3Φ Distro',
    ampsPerLeg: 60,
    isThreePhase: true,
    description: '60A per leg (48A continuous NEC limit · 21.6 kVA peak)',
  },
  {
    id: 'camlock_100a_3p',
    label: '100A 120/208V 3Φ Camlock Tie-In',
    shortLabel: '100A 3Φ Camlock',
    ampsPerLeg: 100,
    isThreePhase: true,
    description: '100A per leg (80A continuous NEC limit · 36.0 kVA peak)',
  },
  {
    id: 'camlock_200a_3p',
    label: '200A 120/208V 3Φ Camlock Tie-In',
    shortLabel: '200A 3Φ Camlock',
    ampsPerLeg: 200,
    isThreePhase: true,
    description: '200A per leg (160A continuous NEC limit · 72.1 kVA peak)',
  },
  {
    id: 'camlock_400a_3p',
    label: '400A 120/208V 3Φ Camlock Tie-In',
    shortLabel: '400A 3Φ Camlock',
    ampsPerLeg: 400,
    isThreePhase: true,
    description: '400A per leg (320A continuous NEC limit · 144.1 kVA peak)',
  },
];

export const POWER_FEED_LABELS: Record<PowerFeedType, string> = {
  '120v_1p': '120V 1Φ (Edison)',
  '208v_1p': '208V 1Φ (L6-20/30)',
  '208v_3p': '208V 3Φ (Distro)',
};

export interface CategoryPowerDefault {
  feed: PowerFeedType;
  ampsPerUnit: number;
  powerFactor: number;
}

const CATEGORY_POWER_DEFAULTS: Record<EquipmentCategory, CategoryPowerDefault> = {
  audio: { feed: '120v_1p', ampsPerUnit: 8, powerFactor: 0.9 },
  video: { feed: '120v_1p', ampsPerUnit: 10, powerFactor: 0.92 },
  lighting: { feed: '208v_3p', ampsPerUnit: 12, powerFactor: 0.92 },
  staging: { feed: '120v_1p', ampsPerUnit: 0, powerFactor: 0.9 },
  rigging: { feed: '208v_3p', ampsPerUnit: 8, powerFactor: 0.85 },
  power: { feed: '120v_1p', ampsPerUnit: 0, powerFactor: 0.95 },
  comms: { feed: '120v_1p', ampsPerUnit: 3, powerFactor: 0.9 },
  misc: { feed: '120v_1p', ampsPerUnit: 2, powerFactor: 0.9 },
};

/**
 * Infers sensible baseline electrical specs from an item's name/category
 * when explicit powerFeed or powerAmpsPerUnit are not yet stored.
 */
export function resolveItemPowerSpec(item: EquipmentItem): {
  feed: PowerFeedType;
  ampsPerUnit: number;
  powerFactor: number;
  isEstimated: boolean;
} {
  const hasExplicitFeed =
    item.powerFeed === '120v_1p' ||
    item.powerFeed === '208v_1p' ||
    item.powerFeed === '208v_3p';
  const hasExplicitAmps =
    typeof item.powerAmpsPerUnit === 'number' && Number.isFinite(item.powerAmpsPerUnit);

  if (hasExplicitFeed && hasExplicitAmps) {
    return {
      feed: item.powerFeed!,
      ampsPerUnit: Math.max(0, item.powerAmpsPerUnit!),
      powerFactor:
        typeof item.powerFactor === 'number' && item.powerFactor > 0 && item.powerFactor <= 1
          ? item.powerFactor
          : 0.9,
      isEstimated: false,
    };
  }

  const lower = `${item.name} ${item.description || ''}`.toLowerCase();
  const base = CATEGORY_POWER_DEFAULTS[item.category] || CATEGORY_POWER_DEFAULTS.misc;

  let inferredFeed: PowerFeedType = base.feed;
  let inferredAmps = base.ampsPerUnit;

  if (lower.includes('led wall') || lower.includes('led panel')) {
    inferredFeed = '208v_3p';
    inferredAmps = 28;
  } else if (lower.includes('line array') || lower.includes('subwoofer')) {
    inferredFeed = '208v_3p';
    inferredAmps = 14;
  } else if (lower.includes('20,000') || lower.includes('20k') || lower.includes('4k laser projector')) {
    inferredFeed = '208v_1p';
    inferredAmps = 11;
  } else if (lower.includes('hoist') || lower.includes('chain') || lower.includes('motor')) {
    inferredFeed = '208v_3p';
    inferredAmps = 10;
  } else if (lower.includes('distro') || lower.includes('power distribution')) {
    inferredFeed = '208v_3p';
    inferredAmps = 2; // Console/control overhead only; distro distributes downstream loads
  } else if (lower.includes('screen') && !lower.includes('led')) {
    inferredFeed = '120v_1p';
    inferredAmps = 0;
  }

  return {
    feed: hasExplicitFeed ? item.powerFeed! : inferredFeed,
    ampsPerUnit: hasExplicitAmps ? Math.max(0, item.powerAmpsPerUnit!) : inferredAmps,
    powerFactor:
      typeof item.powerFactor === 'number' && item.powerFactor > 0 && item.powerFactor <= 1
        ? item.powerFactor
        : base.powerFactor,
    isEstimated: !(hasExplicitFeed && hasExplicitAmps),
  };
}

export interface ItemPowerBreakdown {
  item: EquipmentItem;
  feed: PowerFeedType;
  ampsPerUnit: number;
  totalFeedAmps: number;
  apparentVA: number;
  realWatts: number;
  isEstimated: boolean;
}

export interface PhaseLoadDistribution {
  phaseA: number;
  phaseB: number;
  phaseC: number;
  maxLegAmps: number;
  minLegAmps: number;
  imbalancePercent: number;
  phaseAssignments: {
    A: string[];
    B: string[];
    C: string[];
  };
}

export interface PowerSummaryResult {
  items: ItemPowerBreakdown[];
  loadMultiplier: number;

  // Separate feed totals (raw / adjusted by loadMultiplier)
  total120v1pAmps: number;
  total208v1pAmps: number;
  total208v3pAmpsPerLeg: number;

  // Equivalent combined 120/208V 3-Phase Wye main feeder draw
  balancedThreePhaseAmpsPerLeg: number;

  // Apparent & real power
  totalKVA: number;
  totalKW: number;

  // Circuit & Distro sizing
  recommended20ACircuits: number;
  recommended15ACircuits: number;
  recommendedThreePhaseService: VenueServiceTier;
  phaseBalance: PhaseLoadDistribution;

  // Category kVA breakdown
  byCategoryKVA: Array<{ category: EquipmentCategory; kva: number; amps120: number; amps208_3p: number }>;
}

const SQRT_3 = Math.sqrt(3);

export function calculateEquipmentPowerSummary(
  equipment: EquipmentItem[],
  mode: PowerLoadMode = 'nameplate'
): PowerSummaryResult {
  const loadMultiplier =
    mode === 'nec_continuous' ? 1.25 : mode === 'show_diversity' ? 0.75 : 1.0;

  let total120v1pAmps = 0;
  let total208v1pAmps = 0;
  let total208v3pAmpsPerLeg = 0;
  let totalVA = 0;
  let totalWatts = 0;

  const categoryMap = new Map<
    EquipmentCategory,
    { kva: number; amps120: number; amps208_3p: number }
  >();

  // For greedy 3-phase balancing of 120V single-phase loads across Legs A, B, C
  const singlePhaseBlocks: Array<{ label: string; amps: number }> = [];

  const items: ItemPowerBreakdown[] = equipment.map((item) => {
    const spec = resolveItemPowerSpec(item);
    const qty = Math.max(1, item.quantity || 1);
    const baseAmps = spec.ampsPerUnit * qty * loadMultiplier;

    let itemVA = 0;
    if (spec.feed === '120v_1p') {
      total120v1pAmps += baseAmps;
      itemVA = 120 * baseAmps;
      if (baseAmps > 0) {
        // Split multi-unit 120V items per unit when qty > 1 so they distribute across phases cleanly
        if (qty > 1) {
          const perUnit = spec.ampsPerUnit * loadMultiplier;
          for (let q = 0; q < Math.min(qty, 24); q++) {
            singlePhaseBlocks.push({ label: `${item.name} (#${q + 1})`, amps: perUnit });
          }
          if (qty > 24) {
            singlePhaseBlocks.push({
              label: `${item.name} (×${qty - 24})`,
              amps: perUnit * (qty - 24),
            });
          }
        } else {
          singlePhaseBlocks.push({ label: item.name, amps: baseAmps });
        }
      }
    } else if (spec.feed === '208v_1p') {
      total208v1pAmps += baseAmps;
      itemVA = 208 * baseAmps;
    } else {
      total208v3pAmpsPerLeg += baseAmps;
      itemVA = SQRT_3 * 208 * baseAmps;
    }

    const itemWatts = itemVA * spec.powerFactor;
    totalVA += itemVA;
    totalWatts += itemWatts;

    const existingCat = categoryMap.get(item.category) || {
      kva: 0,
      amps120: 0,
      amps208_3p: 0,
    };
    existingCat.kva += itemVA / 1000;
    if (spec.feed === '120v_1p') {
      existingCat.amps120 += baseAmps;
    } else if (spec.feed === '208v_3p') {
      existingCat.amps208_3p += baseAmps;
    }
    categoryMap.set(item.category, existingCat);

    return {
      item,
      feed: spec.feed,
      ampsPerUnit: spec.ampsPerUnit,
      totalFeedAmps: baseAmps,
      apparentVA: itemVA,
      realWatts: itemWatts,
      isEstimated: spec.isEstimated,
    };
  });

  // Balanced 3-phase equivalent on a 120/208V Wye feeder:
  // 120V loads divide across 3 legs (V_LN = 120V); 208V 1-phase loads span 2 legs (kVA / (sqrt(3)*208)).
  const balancedThreePhaseAmpsPerLeg =
    total208v3pAmpsPerLeg + total120v1pAmps / 3 + total208v1pAmps / SQRT_3;

  // Greedy LPT phase balancing for 120V 1-phase loads + 208V 1-phase (split across 2 legs as 208/120 equiv) + 208V 3-phase
  const legs = [
    { key: 'A' as const, amps: total208v3pAmpsPerLeg + total208v1pAmps / SQRT_3, items: [] as string[] },
    { key: 'B' as const, amps: total208v3pAmpsPerLeg + total208v1pAmps / SQRT_3, items: [] as string[] },
    { key: 'C' as const, amps: total208v3pAmpsPerLeg + total208v1pAmps / SQRT_3, items: [] as string[] },
  ];

  singlePhaseBlocks
    .sort((a, b) => b.amps - a.amps)
    .forEach((block) => {
      legs.sort((a, b) => a.amps - b.amps);
      legs[0].amps += block.amps;
      legs[0].items.push(`${block.label} (${block.amps.toFixed(1)}A)`);
    });

  const phaseA = legs.find((l) => l.key === 'A')!.amps;
  const phaseB = legs.find((l) => l.key === 'B')!.amps;
  const phaseC = legs.find((l) => l.key === 'C')!.amps;
  const maxLegAmps = Math.max(phaseA, phaseB, phaseC);
  const minLegAmps = Math.min(phaseA, phaseB, phaseC);
  const avgLegAmps = (phaseA + phaseB + phaseC) / 3;
  const imbalancePercent = avgLegAmps > 0 ? ((maxLegAmps - minLegAmps) / avgLegAmps) * 100 : 0;

  // NEC 80% continuous branch circuit rule: 16A max continuous on a 20A circuit; 12A on a 15A circuit
  // If loadMultiplier already applied 1.25x (nec_continuous), divide by 20/15 directly so we don't double-derate!
  const effective120vPeak = mode === 'nec_continuous' ? total120v1pAmps / 1.25 : total120v1pAmps;
  const recommended20ACircuits = effective120vPeak > 0 ? Math.ceil(effective120vPeak / 16) : 0;
  const recommended15ACircuits = effective120vPeak > 0 ? Math.ceil(effective120vPeak / 12) : 0;

  // Recommend venue 3-phase service tier based on worst-case leg with 80% continuous margin
  const sizingLegAmps =
    mode === 'nec_continuous' ? maxLegAmps : maxLegAmps * 1.25;

  let recommendedThreePhaseService: VenueServiceTier = 'edison_only';
  if (total208v3pAmpsPerLeg === 0 && total208v1pAmps === 0 && effective120vPeak <= 48) {
    recommendedThreePhaseService = 'edison_only';
  } else if (sizingLegAmps <= 30) {
    recommendedThreePhaseService = 'l21_30_3p';
  } else if (sizingLegAmps <= 60) {
    recommendedThreePhaseService = 'distro_60a_3p';
  } else if (sizingLegAmps <= 100) {
    recommendedThreePhaseService = 'camlock_100a_3p';
  } else if (sizingLegAmps <= 200) {
    recommendedThreePhaseService = 'camlock_200a_3p';
  } else {
    recommendedThreePhaseService = 'camlock_400a_3p';
  }

  const byCategoryKVA = Array.from(categoryMap.entries())
    .map(([category, vals]) => ({
      category,
      kva: vals.kva,
      amps120: vals.amps120,
      amps208_3p: vals.amps208_3p,
    }))
    .sort((a, b) => b.kva - a.kva);

  return {
    items,
    loadMultiplier,
    total120v1pAmps,
    total208v1pAmps,
    total208v3pAmpsPerLeg,
    balancedThreePhaseAmpsPerLeg,
    totalKVA: totalVA / 1000,
    totalKW: totalWatts / 1000,
    recommended20ACircuits,
    recommended15ACircuits,
    recommendedThreePhaseService,
    phaseBalance: {
      phaseA,
      phaseB,
      phaseC,
      maxLegAmps,
      minLegAmps,
      imbalancePercent,
      phaseAssignments: {
        A: legs.find((l) => l.key === 'A')!.items,
        B: legs.find((l) => l.key === 'B')!.items,
        C: legs.find((l) => l.key === 'C')!.items,
      },
    },
    byCategoryKVA,
  };
}
