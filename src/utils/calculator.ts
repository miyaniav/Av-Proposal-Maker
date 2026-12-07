import {
  EventProject,
  EquipmentItem,
  LaborItem,
  TravelLogistics,
  CommissionSettings,
  TaxSettings,
  ProjectFinancialSummary,
} from '../types/project';

export function calculateEquipmentCosts(items: EquipmentItem[], defaultShowDays: number) {
  let equipmentDirectCost = 0;
  let equipmentSubrentalCost = 0;
  let equipmentPurchaseCapEx = 0;
  let equipmentInventoryPrepCost = 0;
  let equipmentClientRevenue = 0;

  // Simulation accumulators
  let simulatedAllSubrentalCost = 0;
  let simulatedAllInventoryCost = 0;
  let simulatedAllPurchaseCost = 0;

  for (const item of items) {
    const days = item.showDays || defaultShowDays || 1;
    const qty = item.quantity || 1;

    // Direct Cost based on sourcing choice
    let itemDirectCost = 0;

    if (item.sourcing === 'rent') {
      const vendorDays = item.subrentVendorDays || days;
      const subrentCost = (item.subrentDailyCost * vendorDays * qty) + (item.subrentShippingPrep || 0);
      itemDirectCost = subrentCost;
      equipmentSubrentalCost += subrentCost;
    } else if (item.sourcing === 'buy') {
      // Amortized show CapEx
      let purchaseShowCost = item.allocatedShowCapEx;
      if (!purchaseShowCost && item.purchasePrice > 0) {
        const netCapEx = item.purchasePrice * (1 - (item.residualValuePercent || 0) / 100);
        const usefulShows = item.estimatedUsefulLifeShows > 0 ? item.estimatedUsefulLifeShows : 10;
        purchaseShowCost = (netCapEx / usefulShows) * qty;
      }
      itemDirectCost = purchaseShowCost || 0;
      equipmentPurchaseCapEx += itemDirectCost;
    } else {
      // Inventory (Owned gear)
      const prepCost = (item.inventoryPrepCost || 25) * qty;
      itemDirectCost = prepCost;
      equipmentInventoryPrepCost += prepCost;
    }

    equipmentDirectCost += itemDirectCost;

    // Client Revenue
    const discount = (item.clientPackageDiscountPercent || 0) / 100;
    const itemRevenue = (item.clientDailyRate * qty * days) * (1 - discount);
    equipmentClientRevenue += itemRevenue;

    // Simulation benchmarks
    // If subrented: standard subrent is typically ~30-40% of client daily rate
    const benchmarkSubrent = item.subrentDailyCost > 0
      ? (item.subrentDailyCost * (item.subrentVendorDays || days) * qty) + (item.subrentShippingPrep || 0)
      : (item.clientDailyRate * 0.35 * days * qty);
    simulatedAllSubrentalCost += benchmarkSubrent;

    // If inventory: prep fee only
    const benchmarkInventory = (item.inventoryPrepCost || 25) * qty;
    simulatedAllInventoryCost += benchmarkInventory;

    // If purchase: full retail price amortized over 8 shows
    const benchmarkPurchase = item.purchasePrice > 0
      ? ((item.purchasePrice * 0.75) / 8) * qty
      : (item.clientDailyRate * 2.5 * qty);
    simulatedAllPurchaseCost += benchmarkPurchase;
  }

  const equipmentGrossProfit = equipmentClientRevenue - equipmentDirectCost;
  const equipmentMarginPercent = equipmentClientRevenue > 0
    ? (equipmentGrossProfit / equipmentClientRevenue) * 100
    : 0;

  return {
    equipmentDirectCost,
    equipmentSubrentalCost,
    equipmentPurchaseCapEx,
    equipmentInventoryPrepCost,
    equipmentClientRevenue,
    equipmentGrossProfit,
    equipmentMarginPercent,
    simulatedAllSubrentalCost,
    simulatedAllInventoryCost,
    simulatedAllPurchaseCost,
  };
}

export function calculateLaborCosts(items: LaborItem[]) {
  let laborBaseCost = 0;
  let laborW2BurdenCost = 0;
  let labor1099Cost = 0;
  let laborTotalDirectCost = 0;
  let laborClientRevenue = 0;

  for (const item of items) {
    const crew = item.crewCount || 1;
    const days = item.days || 1;
    const otHours = item.estimatedOvertimeHours || 0;
    const otMult = item.overtimeMultiplier || 1.5;

    let baseWage = 0;
    let otWage = 0;

    if (item.isDayRate) {
      // Standard 10-hour day rate
      baseWage = item.baseRate * days * crew;
      const hourlyEquivalent = item.baseRate / (item.hoursPerDay || 10);
      otWage = hourlyEquivalent * otMult * otHours * days * crew;
    } else {
      // Hourly rate
      baseWage = item.baseRate * (item.hoursPerDay || 10) * days * crew;
      otWage = item.baseRate * otMult * otHours * days * crew;
    }

    const totalTechWages = baseWage + otWage;
    laborBaseCost += totalTechWages;

    let burdenCost = 0;
    if (item.type === 'w2') {
      const totalBurdenPercent =
        (item.ficaPercent || 6.2) +
        (item.medicarePercent || 1.45) +
        (item.futaPercent || 0.6) +
        (item.sutaPercent || 3.5) +
        (item.workersCompPercent || 5.5) +
        (item.benefitsAndAdminPercent || 5.0);

      burdenCost = (totalBurdenPercent / 100) * totalTechWages;
      laborW2BurdenCost += burdenCost;
    } else {
      // 1099 Contractor fee / compliance insurance
      burdenCost = ((item.contractorAdminFeePercent || 2.0) / 100) * totalTechWages;
      labor1099Cost += (totalTechWages + burdenCost);
    }

    laborTotalDirectCost += (totalTechWages + burdenCost);

    // Client billing
    const billedToClient = (item.clientBillRate || (item.baseRate * 1.5)) * days * crew;
    laborClientRevenue += billedToClient;
  }

  const laborGrossProfit = laborClientRevenue - laborTotalDirectCost;
  const laborMarginPercent = laborClientRevenue > 0
    ? (laborGrossProfit / laborClientRevenue) * 100
    : 0;

  return {
    laborBaseCost,
    laborW2BurdenCost,
    labor1099Cost,
    laborTotalDirectCost,
    laborClientRevenue,
    laborGrossProfit,
    laborMarginPercent,
  };
}

export function calculateTravelCosts(travel: TravelLogistics) {
  if (!travel.isTravelRequired) {
    return {
      travelTechnicianCost: 0,
      truckingAndLogisticsCost: 0,
      travelAndTruckingDirectCost: 0,
      travelClientRevenue: 0,
      travelGrossProfit: 0,
    };
  }

  const techs = travel.travelingCrewCount || 0;

  // Tech direct travel cost
  const travelDaysPay = techs * (travel.travelDays || 0) * (travel.travelDayPayRate || 0);
  const perDiemTotal = techs * (travel.perDiemDays || 0) * (travel.perDiemRatePerDay || 0);
  const flightsTotal = techs * (travel.flightsCostPerTech || 0);
  const hotelTotal = (travel.hotelRoomsCount || 0) * (travel.hotelNightsCount || 0) * (travel.hotelNightlyRate || 0);
  const groundTotal = travel.groundTransfersAndRideshare || 0;

  const travelTechnicianCost = travelDaysPay + perDiemTotal + flightsTotal + hotelTotal + groundTotal;

  // Trucking & Logistics
  let truckingAndLogisticsCost = 0;
  if (travel.truckType !== 'none') {
    const truckRental = (travel.truckRentalDays || 0) * (travel.truckRentalDailyRate || 0);
    const mileage = (travel.roundTripDistanceMiles || 0) * (travel.mileageRate || 0);
    const gallonsNeeded = travel.roundTripDistanceMiles > 0 && travel.truckMpg > 0
      ? travel.roundTripDistanceMiles / travel.truckMpg
      : 0;
    const fuelCost = gallonsNeeded * (travel.fuelCostPerGallon || 3.85);
    const tolls = travel.tollsAndPermits || 0;
    const driverCost = (travel.driverWageDays || 0) * (travel.driverDayRate || 0);

    truckingAndLogisticsCost = truckRental + mileage + fuelCost + tolls + driverCost;
  }

  const travelAndTruckingDirectCost = travelTechnicianCost + truckingAndLogisticsCost;
  const markup = (travel.clientTravelMarkupPercent || 15) / 100;
  const travelClientRevenue = travelAndTruckingDirectCost * (1 + markup);
  const travelGrossProfit = travelClientRevenue - travelAndTruckingDirectCost;

  return {
    travelTechnicianCost,
    truckingAndLogisticsCost,
    travelAndTruckingDirectCost,
    travelClientRevenue,
    travelGrossProfit,
  };
}

export function calculateProjectFinancials(
  equipment: EquipmentItem[],
  labor: LaborItem[],
  travel: TravelLogistics,
  commissions: CommissionSettings,
  taxes: TaxSettings,
  showDays: number
): ProjectFinancialSummary {
  const eq = calculateEquipmentCosts(equipment, showDays);
  const lb = calculateLaborCosts(labor);
  const tr = calculateTravelCosts(travel);

  const subtotalBeforeTax = eq.equipmentClientRevenue + lb.laborClientRevenue + tr.travelClientRevenue;
  const totalDirectCosts = eq.equipmentDirectCost + lb.laborTotalDirectCost + tr.travelAndTruckingDirectCost;

  // Venue Commission
  let venueCommissionCost = 0;
  if (commissions.venueCommissionType === 'percent_gross' || commissions.venueCommissionType === 'percent_total_before_tax') {
    venueCommissionCost = (commissions.venueCommissionPercent / 100) * subtotalBeforeTax;
  } else if (commissions.venueCommissionType === 'percent_equipment') {
    venueCommissionCost = (commissions.venueCommissionPercent / 100) * eq.equipmentClientRevenue;
  } else {
    venueCommissionCost = commissions.venueCommissionFlat || 0;
  }

  // Meeting Planner Commission
  let plannerCommissionCost = 0;
  if (commissions.plannerCommissionType === 'percent_gross' || commissions.plannerCommissionType === 'percent_total_before_tax') {
    plannerCommissionCost = (commissions.plannerCommissionPercent / 100) * subtotalBeforeTax;
  } else if (commissions.plannerCommissionType === 'percent_equipment') {
    plannerCommissionCost = (commissions.plannerCommissionPercent / 100) * eq.equipmentClientRevenue;
  } else {
    plannerCommissionCost = commissions.plannerCommissionFlat || 0;
  }

  const totalCommissionsCost = venueCommissionCost + plannerCommissionCost;

  // Taxes
  let effectiveTaxRate = 0;
  if (taxes.customTaxOverride) {
    effectiveTaxRate = (taxes.customTaxRatePercent || 0) / 100;
  } else {
    effectiveTaxRate = (taxes.stateTaxRate || 0) + (taxes.localTaxRate || 0);
  }

  let taxableSubtotal = 0;
  if (taxes.applyTaxToEquipment) {
    taxableSubtotal += eq.equipmentClientRevenue;
  }
  if (taxes.applyTaxToLabor) {
    taxableSubtotal += lb.laborClientRevenue;
  }
  if (taxes.applyTaxToTravelAndTrucking) {
    taxableSubtotal += tr.travelClientRevenue;
  }

  const totalStateAndLocalTaxes = taxableSubtotal * effectiveTaxRate;
  const totalClientInvoice = subtotalBeforeTax + totalStateAndLocalTaxes;
  const totalCostWithCommissions = totalDirectCosts + totalCommissionsCost;
  const netProfit = subtotalBeforeTax - totalCostWithCommissions;
  const netMarginPercent = subtotalBeforeTax > 0 ? (netProfit / subtotalBeforeTax) * 100 : 0;
  const breakevenAmount = totalCostWithCommissions;

  return {
    equipmentDirectCost: eq.equipmentDirectCost,
    equipmentSubrentalCost: eq.equipmentSubrentalCost,
    equipmentPurchaseCapEx: eq.equipmentPurchaseCapEx,
    equipmentInventoryPrepCost: eq.equipmentInventoryPrepCost,
    equipmentClientRevenue: eq.equipmentClientRevenue,
    equipmentGrossProfit: eq.equipmentGrossProfit,
    equipmentMarginPercent: eq.equipmentMarginPercent,

    laborBaseCost: lb.laborBaseCost,
    laborW2BurdenCost: lb.laborW2BurdenCost,
    labor1099Cost: lb.labor1099Cost,
    laborTotalDirectCost: lb.laborTotalDirectCost,
    laborClientRevenue: lb.laborClientRevenue,
    laborGrossProfit: lb.laborGrossProfit,
    laborMarginPercent: lb.laborMarginPercent,

    travelTechnicianCost: tr.travelTechnicianCost,
    truckingAndLogisticsCost: tr.truckingAndLogisticsCost,
    travelAndTruckingDirectCost: tr.travelAndTruckingDirectCost,
    travelClientRevenue: tr.travelClientRevenue,
    travelGrossProfit: tr.travelGrossProfit,

    venueCommissionCost,
    plannerCommissionCost,
    totalCommissionsCost,

    taxableSubtotal,
    effectiveTaxRatePercent: effectiveTaxRate * 100,
    totalStateAndLocalTaxes,

    subtotalBeforeTax,
    totalClientInvoice,
    totalDirectCosts,
    totalCostWithCommissions,
    netProfit,
    netMarginPercent,
    breakevenAmount,

    simulatedAllSubrentalCost: eq.simulatedAllSubrentalCost + lb.laborTotalDirectCost + tr.travelAndTruckingDirectCost + totalCommissionsCost,
    simulatedAllInventoryCost: eq.simulatedAllInventoryCost + lb.laborTotalDirectCost + tr.travelAndTruckingDirectCost + totalCommissionsCost,
    simulatedAllPurchaseCost: eq.simulatedAllPurchaseCost + lb.laborTotalDirectCost + tr.travelAndTruckingDirectCost + totalCommissionsCost,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function formatPercent(value: number): string {
  return `${(value || 0).toFixed(1)}%`;
}
