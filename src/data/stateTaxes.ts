export interface StateTaxRule {
  code: string;
  name: string;
  stateTaxRate: number; // e.g. 0.06 for 6%
  avgLocalTaxRate: number; // e.g. 0.02
  equipmentRentalTaxable: boolean;
  laborTaxable: boolean;
  freightShippingTaxable: boolean;
  notes: string;
}

export const US_STATE_TAXES: Record<string, StateTaxRule> = {
  AL: { code: 'AL', name: 'Alabama', stateTaxRate: 0.04, avgLocalTaxRate: 0.052, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: true, notes: 'Rental of tangible personal property subject to rental tax.' },
  AK: { code: 'AK', name: 'Alaska', stateTaxRate: 0.00, avgLocalTaxRate: 0.017, equipmentRentalTaxable: false, laborTaxable: false, freightShippingTaxable: false, notes: 'No state sales tax; some boroughs have local sales taxes.' },
  AZ: { code: 'AZ', name: 'Arizona', stateTaxRate: 0.056, avgLocalTaxRate: 0.028, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Transaction Privilege Tax (TPT) applies to commercial leasing.' },
  AR: { code: 'AR', name: 'Arkansas', stateTaxRate: 0.065, avgLocalTaxRate: 0.030, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: true, notes: 'Equipment rental taxable. Separate labor charges non-taxable.' },
  CA: { code: 'CA', name: 'California', stateTaxRate: 0.0725, avgLocalTaxRate: 0.016, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Tax applies to rentals unless tax was paid on acquisition cost.' },
  CO: { code: 'CO', name: 'Colorado', stateTaxRate: 0.029, avgLocalTaxRate: 0.049, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Home-rule cities may impose additional city sales tax on rentals.' },
  CT: { code: 'CT', name: 'Connecticut', stateTaxRate: 0.0635, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: true, notes: 'No local sales tax; equipment rentals taxable at 6.35%.' },
  DE: { code: 'DE', name: 'Delaware', stateTaxRate: 0.00, avgLocalTaxRate: 0.00, equipmentRentalTaxable: false, laborTaxable: false, freightShippingTaxable: false, notes: 'No sales tax. Business gross receipts tax applies.' },
  FL: { code: 'FL', name: 'Florida', stateTaxRate: 0.06, avgLocalTaxRate: 0.012, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Rentals of audio/visual gear taxable; separately stated operator labor non-taxable.' },
  GA: { code: 'GA', name: 'Georgia', stateTaxRate: 0.04, avgLocalTaxRate: 0.034, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rental taxable; separate labor non-taxable.' },
  HI: { code: 'HI', name: 'Hawaii', stateTaxRate: 0.04, avgLocalTaxRate: 0.005, equipmentRentalTaxable: true, laborTaxable: true, freightShippingTaxable: true, notes: 'General Excise Tax (GET) applies to both equipment rentals and services.' },
  ID: { code: 'ID', name: 'Idaho', stateTaxRate: 0.06, avgLocalTaxRate: 0.001, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment lease taxable. Pure labor exempt if itemized.' },
  IL: { code: 'IL', name: 'Illinois', stateTaxRate: 0.0625, avgLocalTaxRate: 0.026, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Chicago and Cook County have local lease transaction taxes.' },
  IN: { code: 'IN', name: 'Indiana', stateTaxRate: 0.07, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Flat state tax of 7%. Equipment rentals taxable.' },
  IA: { code: 'IA', name: 'Iowa', stateTaxRate: 0.06, avgLocalTaxRate: 0.010, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rental taxable; installation labor may have specific rules.' },
  KS: { code: 'KS', name: 'Kansas', stateTaxRate: 0.065, avgLocalTaxRate: 0.022, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: true, notes: 'Rental of tangible property taxable.' },
  KY: { code: 'KY', name: 'Kentucky', stateTaxRate: 0.06, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Commercial equipment lease subject to 6% sales tax.' },
  LA: { code: 'LA', name: 'Louisiana', stateTaxRate: 0.0445, avgLocalTaxRate: 0.051, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Parish sales taxes can be substantial (up to 9.5% combined).' },
  ME: { code: 'ME', name: 'Maine', stateTaxRate: 0.055, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Rentals taxable under service provider / sales tax.' },
  MD: { code: 'MD', name: 'Maryland', stateTaxRate: 0.06, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Rentals taxable; technician labor exempt if separated on invoice.' },
  MA: { code: 'MA', name: 'Massachusetts', stateTaxRate: 0.0625, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rental taxable; operator labor non-taxable if itemized.' },
  MI: { code: 'MI', name: 'Michigan', stateTaxRate: 0.06, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Use tax applies to rental receipts if sales tax was not paid on purchase.' },
  MN: { code: 'MN', name: 'Minnesota', stateTaxRate: 0.06875, avgLocalTaxRate: 0.012, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: true, notes: 'Rentals taxable; freight delivery taxable if related to taxable rental.' },
  MS: { code: 'MS', name: 'Mississippi', stateTaxRate: 0.07, avgLocalTaxRate: 0.001, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: true, notes: 'Equipment rental taxable at standard 7% rate.' },
  MO: { code: 'MO', name: 'Missouri', stateTaxRate: 0.04225, avgLocalTaxRate: 0.041, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Rentals taxable unless purchaser paid sales tax at acquisition.' },
  MT: { code: 'MT', name: 'Montana', stateTaxRate: 0.00, avgLocalTaxRate: 0.00, equipmentRentalTaxable: false, laborTaxable: false, freightShippingTaxable: false, notes: 'No state sales tax; resort areas may have local tax.' },
  NE: { code: 'NE', name: 'Nebraska', stateTaxRate: 0.055, avgLocalTaxRate: 0.015, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: true, notes: 'Equipment rental taxable.' },
  NV: { code: 'NV', name: 'Nevada', stateTaxRate: 0.0685, avgLocalTaxRate: 0.014, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Las Vegas / Clark County total tax is ~8.375%. Equipment rentals taxable.' },
  NH: { code: 'NH', name: 'New Hampshire', stateTaxRate: 0.00, avgLocalTaxRate: 0.00, equipmentRentalTaxable: false, laborTaxable: false, freightShippingTaxable: false, notes: 'No general sales tax on equipment rentals.' },
  NJ: { code: 'NJ', name: 'New Jersey', stateTaxRate: 0.06625, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rentals taxable; setup/teardown labor non-taxable if itemized.' },
  NM: { code: 'NM', name: 'New Mexico', stateTaxRate: 0.05, avgLocalTaxRate: 0.028, equipmentRentalTaxable: true, laborTaxable: true, freightShippingTaxable: true, notes: 'Gross Receipts Tax (GRT) applies to both equipment leasing and services.' },
  NY: { code: 'NY', name: 'New York', stateTaxRate: 0.04, avgLocalTaxRate: 0.045, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'NYC total tax is 8.875%. True equipment rental is taxable; technical crew exempt.' },
  NC: { code: 'NC', name: 'North Carolina', stateTaxRate: 0.0475, avgLocalTaxRate: 0.022, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rentals taxable; separate repair/maintenance services have distinct rules.' },
  ND: { code: 'ND', name: 'North Dakota', stateTaxRate: 0.05, avgLocalTaxRate: 0.020, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rentals taxable.' },
  OH: { code: 'OH', name: 'Ohio', stateTaxRate: 0.0575, avgLocalTaxRate: 0.015, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Rental of personal property taxable.' },
  OK: { code: 'OK', name: 'Oklahoma', stateTaxRate: 0.045, avgLocalTaxRate: 0.045, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Combined rates in cities can reach 9.0%.' },
  OR: { code: 'OR', name: 'Oregon', stateTaxRate: 0.00, avgLocalTaxRate: 0.00, equipmentRentalTaxable: false, laborTaxable: false, freightShippingTaxable: false, notes: 'No general sales tax. Corporate Activity Tax (CAT) exists for business.' },
  PA: { code: 'PA', name: 'Pennsylvania', stateTaxRate: 0.06, avgLocalTaxRate: 0.003, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Philadelphia is 8.0%, Allegheny County is 7.0%.' },
  RI: { code: 'RI', name: 'Rhode Island', stateTaxRate: 0.07, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rentals taxable at 7%.' },
  SC: { code: 'SC', name: 'South Carolina', stateTaxRate: 0.06, avgLocalTaxRate: 0.015, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rental taxable.' },
  SD: { code: 'SD', name: 'South Dakota', stateTaxRate: 0.042, avgLocalTaxRate: 0.020, equipmentRentalTaxable: true, laborTaxable: true, freightShippingTaxable: true, notes: 'Broad sales tax applies to both equipment rentals and many professional services.' },
  TN: { code: 'TN', name: 'Tennessee', stateTaxRate: 0.07, avgLocalTaxRate: 0.025, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Nashville / Memphis rates ~9.25% - 9.75%. Equipment rentals fully taxable.' },
  TX: { code: 'TX', name: 'Texas', stateTaxRate: 0.0625, avgLocalTaxRate: 0.019, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Most metro areas (Dallas, Houston, Austin) 8.25% total. Pure operator labor exempt.' },
  UT: { code: 'UT', name: 'Utah', stateTaxRate: 0.061, avgLocalTaxRate: 0.011, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rental taxable.' },
  VT: { code: 'VT', name: 'Vermont', stateTaxRate: 0.06, avgLocalTaxRate: 0.003, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rental taxable.' },
  VA: { code: 'VA', name: 'Virginia', stateTaxRate: 0.053, avgLocalTaxRate: 0.005, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Northern Virginia is 6.0%. Equipment lease taxable.' },
  WA: { code: 'WA', name: 'Washington', stateTaxRate: 0.065, avgLocalTaxRate: 0.028, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: true, notes: 'Seattle is 10.35% combined. Retail sales tax applies to equipment rental.' },
  WV: { code: 'WV', name: 'West Virginia', stateTaxRate: 0.06, avgLocalTaxRate: 0.005, equipmentRentalTaxable: true, laborTaxable: true, freightShippingTaxable: false, notes: 'Service and rentals generally taxable.' },
  WI: { code: 'WI', name: 'Wisconsin', stateTaxRate: 0.05, avgLocalTaxRate: 0.007, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Milwaukee is 7.9% combined. Equipment rentals taxable.' },
  WY: { code: 'WY', name: 'Wyoming', stateTaxRate: 0.04, avgLocalTaxRate: 0.015, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rental taxable.' },
  DC: { code: 'DC', name: 'District of Columbia', stateTaxRate: 0.06, avgLocalTaxRate: 0.00, equipmentRentalTaxable: true, laborTaxable: false, freightShippingTaxable: false, notes: 'Equipment rental taxable in Washington D.C.' }
};
