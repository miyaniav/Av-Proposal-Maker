import { CompanyInfo, EventProject } from '../types/project';
import { calculateProjectFinancials } from '../utils/calculator';
import { US_STATE_TAXES } from './stateTaxes';

export const DEFAULT_COMPANY_INFO: CompanyInfo = {
  companyName: 'My Production Studio',
  tagline: 'Live Event Audio-Visual Engineering & Staging Solutions',
  contactName: '',
  contactEmail: '',
  contactPhone: '',
  website: '',
  address: '',
  certifications: [
    'AVIXA Certified Technology Specialist (CTS)',
    'Dante Audio Over IP Certified',
    'OSHA Live Event Production Safety Compliant',
  ],
  references: [],
};

function toDateInputString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createBlankProject(companyInfo?: CompanyInfo): EventProject {
  const stateCode = 'FL';
  const taxRule = US_STATE_TAXES[stateCode];
  const resolvedCompanyInfo: CompanyInfo = companyInfo
    ? {
        ...DEFAULT_COMPANY_INFO,
        ...companyInfo,
        certifications: companyInfo.certifications || DEFAULT_COMPANY_INFO.certifications,
        references: companyInfo.references || [],
      }
    : DEFAULT_COMPANY_INFO;

  const start = new Date();
  const end = new Date(start);
  end.setDate(start.getDate() + 1);

  const equipment: EventProject['equipment'] = [];
  const labor: EventProject['labor'] = [];

  const travel: EventProject['travel'] = {
    isTravelRequired: false,
    travelingCrewCount: 0,
    travelDays: 0,
    travelDayPayRate: 450,
    perDiemRatePerDay: 79,
    perDiemDays: 0,
    flightsCostPerTech: 0,
    hotelRoomsCount: 0,
    hotelNightsCount: 0,
    hotelNightlyRate: 200,
    groundTransfersAndRideshare: 0,
    truckType: 'none',
    truckRentalDailyRate: 0,
    truckRentalDays: 0,
    roundTripDistanceMiles: 0,
    mileageRate: 0.75,
    fuelCostPerGallon: 3.85,
    truckMpg: 8.5,
    tollsAndPermits: 0,
    driverWageDays: 0,
    driverDayRate: 450,
    clientTravelMarkupPercent: 15,
  };

  const commissions: EventProject['commissions'] = {
    venueCommissionType: 'percent_gross',
    venueCommissionPercent: 0,
    venueCommissionFlat: 0,
    plannerCommissionType: 'percent_gross',
    plannerCommissionPercent: 0,
    plannerCommissionFlat: 0,
  };

  const taxes: EventProject['taxes'] = {
    stateCode,
    stateTaxRate: taxRule?.stateTaxRate || 0.06,
    localTaxRate: taxRule?.avgLocalTaxRate || 0.005,
    applyTaxToEquipment: taxRule?.equipmentRentalTaxable ?? true,
    applyTaxToLabor: taxRule?.laborTaxable ?? false,
    applyTaxToTravelAndTrucking: taxRule?.freightShippingTaxable ?? false,
    customTaxOverride: false,
    customTaxRatePercent: Number(
      (((taxRule?.stateTaxRate || 0.06) + (taxRule?.avgLocalTaxRate || 0.005)) * 100).toFixed(2)
    ),
  };

  const showDays = 1;
  const providerName = resolvedCompanyInfo.companyName || 'Production Provider';

  const project: EventProject = {
    id: `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: 'Untitled Event Production',
    clientName: '',
    clientCompany: '',
    clientEmail: '',
    meetingPlanner: '',
    venueName: '',
    venueContact: '',
    city: '',
    state: stateCode,
    startDate: toDateInputString(start),
    endDate: toDateInputString(end),
    showDays,
    loadInDays: 1,
    attendeeCount: 100,
    targetMargin: 40,
    equipment,
    labor,
    travel,
    commissions,
    taxes,
    companyInfo: resolvedCompanyInfo,
    proposal: {
      letterOfIntent: '',
      executiveSummary: '',
      qualificationsAndReferences: '',
      technicalProposal: '',
      conclusion: '',
      paymentTerms: `PAYMENT SCHEDULE & PRODUCTION TERMS

1. INVESTMENT SCHEDULE:
• 50% Deposit due upon proposal acceptance to secure event dates, equipment allocation, and crew reservations.
• 40% Milestone payment due 14 calendar days prior to event load-in.
• 10% Final balance due within 15 calendar days post-event upon receipt of final invoice.

2. CANCELLATION POLICY:
• 30+ days prior to load-in: Full refund minus 10% administrative and non-recoverable sub-rental commitment fees.
• 14–29 days prior: 50% of total contract amount due.
• Within 13 days of load-in: 100% of contract amount due.

3. OVERTIME & ADDITIONS:
Standard crew calls are based on 10-hour days. Additional hours or equipment requested onsite will be billed at standard overtime or supplemental rates.`,
      signatureBlock: `ACCEPTANCE & AUTHORIZATION

By signing below, the Client and Production Provider agree to the scope of work, technical specifications, and financial terms detailed in this proposal.

ACCEPTED BY CLIENT:

Authorized Signature: _______________________________________
Printed Name: ______________________________________________
Title: _____________________________________________________
Date: ________________________

CONFIRMED BY PRODUCTION PROVIDER (${providerName}):

Authorized Signature: _______________________________________
Printed Name: ______________________________________________
Title: _____________________________________________________
Date: ________________________`,
    },
    financialSummary: calculateProjectFinancials(
      equipment,
      labor,
      travel,
      commissions,
      taxes,
      showDays
    ),
    versions: [],
    updatedAt: new Date().toISOString(),
  };

  return project;
}
