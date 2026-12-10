import { EquipmentCategory, EquipmentItem } from '../types/project';

export type RiggingSafetyMode = 'dead_hang' | 'bridle_allowance';
export type VenuePointRating = 500 | 1000 | 2000 | 4000;

export const VENUE_POINT_RATING_OPTIONS: Array<{
  lbs: VenuePointRating;
  label: string;
  hoistLabel: string;
}> = [
  { lbs: 500, label: '500 lbs / pt (Light Venue Steel / ¼-Ton)', hoistLabel: '¼-Ton (500 lb)' },
  { lbs: 1000, label: '1,000 lbs / pt (Standard ½-Ton Point)', hoistLabel: '½-Ton (1,000 lb)' },
  { lbs: 2000, label: '2,000 lbs / pt (Heavy 1-Ton Point)', hoistLabel: '1-Ton (2,000 lb)' },
  { lbs: 4000, label: '4,000 lbs / pt (Arena 2-Ton Beam)', hoistLabel: '2-Ton (4,000 lb)' },
];

export const LBS_TO_KG = 0.45359237;

interface CategoryWeightDefault {
  isFlown: boolean;
  weightLbsPerUnit: number;
}

const CATEGORY_WEIGHT_DEFAULTS: Record<EquipmentCategory, CategoryWeightDefault> = {
  audio: { isFlown: false, weightLbsPerUnit: 120 },
  video: { isFlown: false, weightLbsPerUnit: 140 },
  lighting: { isFlown: true, weightLbsPerUnit: 280 },
  staging: { isFlown: false, weightLbsPerUnit: 180 },
  rigging: { isFlown: true, weightLbsPerUnit: 750 },
  power: { isFlown: false, weightLbsPerUnit: 95 },
  comms: { isFlown: false, weightLbsPerUnit: 35 },
  misc: { isFlown: false, weightLbsPerUnit: 40 },
};

export function resolveItemRiggingSpec(item: EquipmentItem): {
  isFlown: boolean;
  weightLbsPerUnit: number;
  isEstimated: boolean;
} {
  const hasExplicitFlown = typeof item.isFlown === 'boolean';
  const hasExplicitWeight =
    typeof item.weightLbsPerUnit === 'number' && Number.isFinite(item.weightLbsPerUnit);

  if (hasExplicitFlown && hasExplicitWeight) {
    return {
      isFlown: item.isFlown!,
      weightLbsPerUnit: Math.max(0, item.weightLbsPerUnit!),
      isEstimated: false,
    };
  }

  const lower = `${item.name} ${item.description || ''}`.toLowerCase();
  const base = CATEGORY_WEIGHT_DEFAULTS[item.category] || CATEGORY_WEIGHT_DEFAULTS.misc;

  let inferredFlown = base.isFlown;
  let inferredWeight = base.weightLbsPerUnit;

  if (lower.includes('line array')) {
    inferredFlown = true;
    inferredWeight = 820;
  } else if (lower.includes('subwoofer')) {
    inferredFlown = false;
    inferredWeight = 480;
  } else if (lower.includes('truss') || lower.includes('hoist') || lower.includes('motor')) {
    inferredFlown = true;
    inferredWeight = 1150;
  } else if (lower.includes('moving-head') || lower.includes('moving head')) {
    inferredFlown = true;
    inferredWeight = 540;
  } else if (lower.includes('wash') || lower.includes('fresnel') || lower.includes('ellipsoidal')) {
    inferredFlown = true;
    inferredWeight = 240;
  } else if (lower.includes('led wall') || lower.includes('led panel')) {
    inferredFlown = false;
    inferredWeight = 1850;
  } else if (lower.includes('20,000') || lower.includes('20k') || lower.includes('4k laser projector')) {
    inferredFlown = false;
    inferredWeight = 145;
  } else if (lower.includes('fast-fold') || lower.includes('screen')) {
    inferredFlown = false;
    inferredWeight = 165;
  } else if (lower.includes('console') || lower.includes('mixer') || lower.includes('rack')) {
    inferredFlown = false;
    inferredWeight = 110;
  } else if (lower.includes('confidence monitor')) {
    inferredFlown = false;
    inferredWeight = 95;
  }

  return {
    isFlown: hasExplicitFlown ? item.isFlown! : inferredFlown,
    weightLbsPerUnit: hasExplicitWeight ? Math.max(0, item.weightLbsPerUnit!) : inferredWeight,
    isEstimated: !(hasExplicitFlown && hasExplicitWeight),
  };
}

export interface ItemWeightBreakdown {
  item: EquipmentItem;
  isFlown: boolean;
  weightLbsPerUnit: number;
  totalLbs: number;
  totalKg: number;
  isEstimated: boolean;
}

export interface FlownWeightSummary {
  items: ItemWeightBreakdown[];
  flownItemCount: number;
  flownUnitCount: number;
  totalInventoryLbs: number;
  totalInventoryKg: number;
  rawFlownLbs: number;
  effectiveFlownLbs: number;
  effectiveFlownKg: number;
  effectiveFlownShortTons: number;
  groundLbs: number;
  groundKg: number;
  allowanceMultiplier: number;
  avgLbsPerPoint: number;
  avgKgPerPoint: number;
  recommendedHoistLabel: string;
  recommendedMinPoints: number;
  recommendedTruckClass: string;
  byCategory: Array<{
    category: EquipmentCategory;
    flownLbs: number;
    groundLbs: number;
    totalLbs: number;
    totalKg: number;
  }>;
}

export function calculateFlownWeightSummary(
  equipment: EquipmentItem[],
  hangPoints: number,
  pointRatingLbs: number,
  safetyMode: RiggingSafetyMode = 'bridle_allowance'
): FlownWeightSummary {
  const allowanceMultiplier = safetyMode === 'bridle_allowance' ? 1.2 : 1.0;
  const safePoints = Math.max(1, Math.round(hangPoints || 1));
  const safePointRating = Math.max(100, pointRatingLbs || 1000);

  let flownItemCount = 0;
  let flownUnitCount = 0;
  let rawFlownLbs = 0;
  let groundLbs = 0;

  const categoryMap = new Map<
    EquipmentCategory,
    { flownLbs: number; groundLbs: number }
  >();

  const items: ItemWeightBreakdown[] = equipment.map((item) => {
    const spec = resolveItemRiggingSpec(item);
    const qty = Math.max(1, item.quantity || 1);
    const totalLbs = spec.weightLbsPerUnit * qty;
    const totalKg = totalLbs * LBS_TO_KG;

    const existing = categoryMap.get(item.category) || { flownLbs: 0, groundLbs: 0 };

    if (spec.isFlown) {
      flownItemCount += 1;
      flownUnitCount += qty;
      rawFlownLbs += totalLbs;
      existing.flownLbs += totalLbs * allowanceMultiplier;
    } else {
      groundLbs += totalLbs;
      existing.groundLbs += totalLbs;
    }
    categoryMap.set(item.category, existing);

    return {
      item,
      isFlown: spec.isFlown,
      weightLbsPerUnit: spec.weightLbsPerUnit,
      totalLbs,
      totalKg,
      isEstimated: spec.isEstimated,
    };
  });

  const effectiveFlownLbs = rawFlownLbs * allowanceMultiplier;
  const effectiveFlownKg = effectiveFlownLbs * LBS_TO_KG;
  const effectiveFlownShortTons = effectiveFlownLbs / 2000;
  const totalInventoryLbs = rawFlownLbs + groundLbs;
  const totalInventoryKg = totalInventoryLbs * LBS_TO_KG;

  const avgLbsPerPoint = effectiveFlownLbs / safePoints;
  const avgKgPerPoint = avgLbsPerPoint * LBS_TO_KG;

  const safeWorkingPerPoint = safePointRating * 0.8;
  const recommendedMinPoints =
    effectiveFlownLbs > 0 ? Math.max(2, Math.ceil(effectiveFlownLbs / safeWorkingPerPoint)) : 0;

  let recommendedHoistLabel = 'None Required';
  if (effectiveFlownLbs > 0) {
    if (avgLbsPerPoint <= 400) {
      recommendedHoistLabel = '¼-Ton (500 lb) Hoists';
    } else if (avgLbsPerPoint <= 800) {
      recommendedHoistLabel = '½-Ton (1,000 lb) Hoists';
    } else if (avgLbsPerPoint <= 1600) {
      recommendedHoistLabel = '1-Ton (2,000 lb) Hoists';
    } else {
      recommendedHoistLabel = '2-Ton (4,000 lb) Hoists';
    }
  }

  // Case + pallet load estimate (~1.25x bare gear weight for roadcases/dollies)
  const packedTruckLbs = totalInventoryLbs * 1.25;
  let recommendedTruckClass = 'Sprinter / Cargo Van';
  if (packedTruckLbs === 0) {
    recommendedTruckClass = 'No Load';
  } else if (packedTruckLbs > 10000) {
    recommendedTruckClass = '53ft Semi-Trailer (Air-Ride)';
  } else if (packedTruckLbs > 4500) {
    recommendedTruckClass = '26ft Box Truck (Liftgate)';
  } else if (packedTruckLbs > 2500) {
    recommendedTruckClass = '16ft Box Truck';
  }

  const byCategory = Array.from(categoryMap.entries())
    .map(([category, val]) => {
      const total = val.flownLbs + val.groundLbs;
      return {
        category,
        flownLbs: val.flownLbs,
        groundLbs: val.groundLbs,
        totalLbs: total,
        totalKg: total * LBS_TO_KG,
      };
    })
    .sort((a, b) => b.totalLbs - a.totalLbs);

  return {
    items,
    flownItemCount,
    flownUnitCount,
    totalInventoryLbs,
    totalInventoryKg,
    rawFlownLbs,
    effectiveFlownLbs,
    effectiveFlownKg,
    effectiveFlownShortTons,
    groundLbs,
    groundKg: groundLbs * LBS_TO_KG,
    allowanceMultiplier,
    avgLbsPerPoint,
    avgKgPerPoint,
    recommendedHoistLabel,
    recommendedMinPoints,
    recommendedTruckClass,
    byCategory,
  };
}
