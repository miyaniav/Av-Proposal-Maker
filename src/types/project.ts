export type SourcingType = 'rent' | 'buy' | 'inventory';

export type EquipmentCategory =
  | 'audio'
  | 'video'
  | 'lighting'
  | 'staging'
  | 'rigging'
  | 'power'
  | 'comms'
  | 'misc';

export type PowerFeedType = '120v_1p' | '208v_1p' | '208v_3p';

export interface EquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  description?: string;
  quantity: number;
  showDays: number;
  sourcing: SourcingType; // 'rent' (sub-rent), 'buy' (capital purchase), 'inventory' (owned gear)

  // Sub-Rental specifics (if sourcing === 'rent')
  subrentDailyCost: number; // vendor cost per day
  subrentVendorDays: number; // days billed by vendor (e.g. 3-day week)
  subrentShippingPrep: number; // vendor freight, prep, or delivery fee

  // Purchase specifics (if sourcing === 'buy')
  purchasePrice: number; // total capital purchase cost
  estimatedUsefulLifeShows: number; // estimated number of shows amortized over (e.g. 10 shows)
  residualValuePercent: number; // resale value % (e.g. 40%)
  allocatedShowCapEx: number; // direct CapEx charged to this show

  // Owned Inventory specifics (if sourcing === 'inventory')
  inventoryPrepCost: number; // QC, prep, test, cable tie, wear & tear fee per show
  inventoryStandardBookRate: number; // internal book value per day

  // Client billing
  clientDailyRate: number; // list rental rate per unit per day
  clientPackageDiscountPercent: number; // discount on equipment package (e.g. 10%)

  // Electrical power draw (for venue distro & tie-in planning)
  powerFeed?: PowerFeedType;
  powerAmpsPerUnit?: number;
  powerFactor?: number;

  // Rigging / Flown & inventory weight specs (lbs per unit)
  isFlown?: boolean;
  weightLbsPerUnit?: number;
}

export type RfDeviceType = 'mic_handheld' | 'mic_bodypack' | 'iem' | 'comms' | 'instrument';
export type RfBandId = 'uhf_full' | 'uhf_low' | 'uhf_high' | 'duplex_gap' | 'stl_900';
export type RfAntennaType =
  | 'helical_diversity'
  | 'lpda_directional'
  | 'omni_whip'
  | 'rf_over_fiber';

export interface RfAntennaZone {
  id: string;
  name: string;
  antennaType: RfAntennaType;
  isIsolated: boolean;
  stageNotes?: string;
}

export interface RfChannelAssignment {
  id: string;
  label: string;
  zoneId: string;
  deviceType: RfDeviceType;
  bandRangeLabel: string;
  frequencyMhz: number;
  locked?: boolean;
  sourceEquipmentId?: string;
}

export interface RfCoordinationPlan {
  bandId: RfBandId;
  excludedTvChannels: number[];
  minChannelSpacingKhz: number;
  imd2TxGuardKhz: number;
  imd3TxGuardKhz: number;
  zones: RfAntennaZone[];
  channels: RfChannelAssignment[];
}

export type EquipmentBundleCategory = EquipmentCategory | 'mixed';

export interface EquipmentBundle {
  id: string;
  orgId?: string;
  name: string;
  category: EquipmentBundleCategory;
  description: string;
  packageDiscountPercent: number;
  items: Array<Omit<EquipmentItem, 'id'>>;
  isBuiltIn?: boolean;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type LaborType = 'w2' | '1099';

export interface LaborItem {
  id: string;
  role: string;
  category: 'audio' | 'video' | 'lighting' | 'staging' | 'management' | 'general';
  type: LaborType;
  crewCount: number;
  days: number; // total days (show + load-in + rehearsal)
  hoursPerDay: number; // standard 10hr AV day
  baseRate: number; // base day rate (or hourly rate converted)
  isDayRate: boolean; // true = day rate, false = hourly rate

  // Overtime
  estimatedOvertimeHours: number; // OT hours per person per day
  overtimeMultiplier: number; // 1.5x

  // W-2 Payroll Burden customization (if type === 'w2')
  ficaPercent: number; // 6.2%
  medicarePercent: number; // 1.45%
  futaPercent: number; // 0.6%
  sutaPercent: number; // 2.7% - 5.4%
  workersCompPercent: number; // 4.5% - 7.5% (AV live stage tech code)
  benefitsAndAdminPercent: number; // 4.0% - 8.0%

  // 1099 Contractor Fee / Insurance (if type === '1099')
  contractorAdminFeePercent: number; // e.g. 2%

  // Client billing
  clientBillRate: number; // day rate billed to client
}

export interface TravelLogistics {
  isTravelRequired: boolean;
  travelingCrewCount: number;
  travelDays: number; // travel days per tech (e.g. 2: 1 day out, 1 day return)
  travelDayPayRate: number; // tech pay on travel days (typically 50% or 100% of day rate)

  // Per Diem (technicians meals & incidentals)
  perDiemRatePerDay: number; // GSA rate e.g. $79/day
  perDiemDays: number; // total days on site including travel

  // Accommodations & Airfare
  flightsCostPerTech: number;
  hotelRoomsCount: number;
  hotelNightsCount: number;
  hotelNightlyRate: number; // room + taxes
  groundTransfersAndRideshare: number; // Uber/Lyft/Airport parking

  // Equipment Trucking & Transportation
  truckType: 'none' | '16ft_box' | '24_26ft_liftgate' | '53ft_semi' | 'personal_vehicle' | 'courier';
  truckRentalDailyRate: number; // e.g. $185/day for 26ft Penske/Ryder
  truckRentalDays: number;
  roundTripDistanceMiles: number; // total driving distance
  mileageRate: number; // per mile fee if leased/company fleet ($0.55 - $1.25)
  fuelCostPerGallon: number; // $3.85/gal
  truckMpg: number; // e.g. 8.5 MPG for 26ft box truck
  tollsAndPermits: number; // bridge tolls, city permits, loading dock parking
  driverWageDays: number;
  driverDayRate: number; // driver day pay for transport

  // Client billing for travel & trucking
  clientTravelMarkupPercent: number; // e.g. 15% markup or pass-through
}

export interface CommissionSettings {
  // Venue / In-House AV Commission (kickback)
  venueCommissionType: 'percent_gross' | 'percent_equipment' | 'percent_total_before_tax' | 'flat';
  venueCommissionPercent: number; // e.g. 15% - 25%
  venueCommissionFlat: number;

  // Meeting Planner / Event Producer Commission
  plannerCommissionType: 'percent_gross' | 'percent_equipment' | 'percent_total_before_tax' | 'flat';
  plannerCommissionPercent: number; // e.g. 5% - 10%
  plannerCommissionFlat: number;
}

export interface TaxSettings {
  stateCode: string;
  stateTaxRate: number; // e.g. 0.06
  localTaxRate: number; // city/county add-on e.g. 0.02
  applyTaxToEquipment: boolean;
  applyTaxToLabor: boolean;
  applyTaxToTravelAndTrucking: boolean;
  customTaxOverride: boolean;
  customTaxRatePercent: number;
}

export interface CompanyInfo {
  companyName: string;
  tagline: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  website: string;
  address: string;
  certifications: string[];
  references: Array<{
    client: string;
    event: string;
    contact: string;
    testimonial: string;
  }>;
}

export interface ProposalSections {
  letterOfIntent: string;
  executiveSummary: string;
  qualificationsAndReferences: string;
  technicalProposal: string;
  conclusion: string;
  paymentTerms: string;
  signatureBlock: string;
}

export interface ProjectFinancialSummary {
  // Equipment
  equipmentDirectCost: number;
  equipmentSubrentalCost: number;
  equipmentPurchaseCapEx: number;
  equipmentInventoryPrepCost: number;
  equipmentClientRevenue: number;
  equipmentGrossProfit: number;
  equipmentMarginPercent: number;

  // Labor
  laborBaseCost: number;
  laborW2BurdenCost: number;
  labor1099Cost: number;
  laborTotalDirectCost: number;
  laborClientRevenue: number;
  laborGrossProfit: number;
  laborMarginPercent: number;

  // Travel & Trucking
  travelTechnicianCost: number;
  truckingAndLogisticsCost: number;
  travelAndTruckingDirectCost: number;
  travelClientRevenue: number;
  travelGrossProfit: number;

  // Commissions
  venueCommissionCost: number;
  plannerCommissionCost: number;
  totalCommissionsCost: number;

  // Taxes
  taxableSubtotal: number;
  effectiveTaxRatePercent: number;
  totalStateAndLocalTaxes: number;

  // Totals
  subtotalBeforeTax: number;
  totalClientInvoice: number; // Subtotal + Taxes
  totalDirectCosts: number; // Equipment + Labor + Travel
  totalCostWithCommissions: number; // Direct Costs + Commissions
  netProfit: number; // Subtotal - Direct Costs - Commissions
  netMarginPercent: number; // Net Profit / Subtotal * 100
  breakevenAmount: number;

  // Sourcing Simulation Comparison
  simulatedAllSubrentalCost: number;
  simulatedAllInventoryCost: number;
  simulatedAllPurchaseCost: number;
}

export interface ProjectSnapshot {
  id: string;
  versionNumber: number;
  name: string;
  notes?: string;
  createdAt: string;

  // Frozen data snapshot:
  equipment: EquipmentItem[];
  labor: LaborItem[];
  travel: TravelLogistics;
  commissions: CommissionSettings;
  taxes: TaxSettings;
  proposal: ProposalSections;
  financialSummary: ProjectFinancialSummary;
  showDays: number;
  loadInDays: number;
  attendeeCount: number;
  targetMargin: number;
}

export interface EventProject {
  id: string;
  name: string;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  meetingPlanner: string;
  venueName: string;
  venueContact: string;
  city: string;
  state: string;
  startDate: string;
  endDate: string;
  showDays: number;
  loadInDays: number;
  attendeeCount: number;
  targetMargin: number; // Target Gross Margin % e.g. 40%

  equipment: EquipmentItem[];
  labor: LaborItem[];
  travel: TravelLogistics;
  commissions: CommissionSettings;
  taxes: TaxSettings;
  companyInfo: CompanyInfo;
  proposal: ProposalSections;
  financialSummary: ProjectFinancialSummary;
  rfPlan?: RfCoordinationPlan;

  versions?: ProjectSnapshot[];
  activeVersionId?: string | null;

  orgId?: string;
  ownerId?: string;
  shareId?: string;
  proposalStatus?: 'draft' | 'sent' | 'approved' | 'revision_requested';
  createdAt?: any;
  updatedAt: string;
}

