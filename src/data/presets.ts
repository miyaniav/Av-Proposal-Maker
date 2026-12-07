import { EventProject } from '../types/project';
import { calculateProjectFinancials } from '../utils/calculator';
import { US_STATE_TAXES } from './stateTaxes';

export const DEFAULT_COMPANY_INFO = {
  companyName: 'In The Wind AV',
  tagline: 'Precision Live Event Production, Touring Audio-Visual Engineering & Staging Solutions',
  contactName: 'Chris Windham',
  contactEmail: 'chris@inthewindav.com',
  contactPhone: '(407) 555-0198',
  website: 'www.inthewindav.com',
  address: '1042 Production Boulevard, Suite 300, Orlando, FL 32819',
  certifications: [
    'AVIXA Certified Technology Specialist (CTS-D & CTS-I)',
    'Dante Level 3 Audio Over IP Certified',
    'ETCP Certified Arena & Theatrical Riggers',
    'OSHA 30 Live Event Production Safety Standard',
    'Authorized d&b audiotechnik & L-Acoustics System Engineers',
    'Barco Certified Video Projection & Screen Management Masters',
  ],
  references: [
    {
      client: 'Apex Global Technologies',
      event: 'Annual Developer Worldwide Keynote (1,500 Pax)',
      contact: 'Sarah Jenkins, VP Global Events (sjenkins@apextech.io)',
      testimonial:
        'In The Wind AV provided flawless audio intelligibility, high-impact LED displays, and smooth backstage coordination. Zero dropouts, perfectly on cue.',
    },
    {
      client: 'National Medical Leadership Foundation',
      event: 'Healthcare Honors Gala & General Sessions (850 Pax)',
      contact: 'Marcus Vance, Senior Meeting Planner (mvance@nmlf.org)',
      testimonial:
        'Their technical proposal gave our board complete confidence. The team managed our venue in-house union rules smoothly and delivered a breathtaking stage environment.',
    },
    {
      client: 'Horizon Financial Group',
      event: 'Executive Leadership Summit (450 Pax)',
      contact: 'Elena Rostova, Event Director (elena.rostova@horizonfg.com)',
      testimonial:
        'The most transparent AV quote and execution we have experienced in 15 years. Chris and his crew treated our speakers like royalty.',
    },
  ],
};

export function createDefaultProject(): EventProject {
  const stateCode = 'FL';
  const taxRule = US_STATE_TAXES[stateCode];

  const project: EventProject = {
    id: 'proj-summit-2026',
    name: '2026 Global Tech Innovation Summit',
    clientName: 'Sarah Jenkins',
    clientCompany: 'Apex Global Technologies Inc.',
    clientEmail: 'sjenkins@apextech.io',
    meetingPlanner: 'Elevate Event Strategies (Marcus Vance)',
    venueName: 'Rosen Shingle Creek Grand Ballroom',
    venueContact: 'Linda Morales, Director of Event Services',
    city: 'Orlando',
    state: stateCode,
    startDate: '2026-11-12',
    endDate: '2026-11-15',
    showDays: 2,
    loadInDays: 1,
    attendeeCount: 750,
    targetMargin: 40,

    equipment: [
      {
        id: 'eq-audio-linearray',
        name: 'd&b audiotechnik Y-Series Line Array (8x Y8/Y12 + 4x B6 Subs + D80 Amps)',
        category: 'audio',
        description: 'Concert-grade speech and musical reproduction for 750 attendees with delay fills',
        quantity: 1,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 1850,
        subrentVendorDays: 2,
        subrentShippingPrep: 350,
        purchasePrice: 48000,
        estimatedUsefulLifeShows: 25,
        residualValuePercent: 45,
        allocatedShowCapEx: 1100,
        inventoryPrepCost: 150,
        inventoryStandardBookRate: 2400,
        clientDailyRate: 2850,
        clientPackageDiscountPercent: 10,
      },
      {
        id: 'eq-audio-wireless',
        name: 'Shure Axient Digital Quad Wireless Mic System (4x Handheld + 4x Lavaliers)',
        category: 'audio',
        description: 'Frequency coordinated quad receiver with Dante network redundancy',
        quantity: 2,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 450,
        subrentVendorDays: 2,
        subrentShippingPrep: 80,
        purchasePrice: 12000,
        estimatedUsefulLifeShows: 30,
        residualValuePercent: 35,
        allocatedShowCapEx: 260,
        inventoryPrepCost: 60,
        inventoryStandardBookRate: 750,
        clientDailyRate: 850,
        clientPackageDiscountPercent: 5,
      },
      {
        id: 'eq-audio-console',
        name: 'Yamaha QL5 Digital Mixing Console with Rio3224-D2 Stage Box',
        category: 'audio',
        description: '64-channel Dante live console with Dugan speech auto-mixer',
        quantity: 1,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 650,
        subrentVendorDays: 2,
        subrentShippingPrep: 120,
        purchasePrice: 16500,
        estimatedUsefulLifeShows: 35,
        residualValuePercent: 30,
        allocatedShowCapEx: 330,
        inventoryPrepCost: 75,
        inventoryStandardBookRate: 950,
        clientDailyRate: 1150,
        clientPackageDiscountPercent: 10,
      },
      {
        id: 'eq-video-ledwall',
        name: 'Absen Polaris 3.9mm High-Resolution LED Video Wall (28ft x 12ft Wide)',
        category: 'video',
        description: '168 LED panels, Brompton SX40 4K processor, ground support rigging frames',
        quantity: 1,
        showDays: 2,
        sourcing: 'rent',
        subrentDailyCost: 4200,
        subrentVendorDays: 2,
        subrentShippingPrep: 850,
        purchasePrice: 145000,
        estimatedUsefulLifeShows: 15,
        residualValuePercent: 30,
        allocatedShowCapEx: 6700,
        inventoryPrepCost: 450,
        inventoryStandardBookRate: 6500,
        clientDailyRate: 7400,
        clientPackageDiscountPercent: 5,
      },
      {
        id: 'eq-video-switcher',
        name: 'Barco E2 Gen2 4K Presentation Switcher & Screen Management System',
        category: 'video',
        description: 'Seamless multi-PIP presentation switching with 4K HDMI 2.0 / 12G-SDI',
        quantity: 1,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 1600,
        subrentVendorDays: 2,
        subrentShippingPrep: 200,
        purchasePrice: 52000,
        estimatedUsefulLifeShows: 30,
        residualValuePercent: 25,
        allocatedShowCapEx: 1300,
        inventoryPrepCost: 120,
        inventoryStandardBookRate: 2100,
        clientDailyRate: 2600,
        clientPackageDiscountPercent: 10,
      },
      {
        id: 'eq-video-cameras',
        name: 'Panasonic 4K Studio Broadcast Camera Package (3x AK-UC3300 on heavy tripods)',
        category: 'video',
        description: '3-camera live IMAG and recording package with studio viewfinders and tally',
        quantity: 1,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 1400,
        subrentVendorDays: 2,
        subrentShippingPrep: 250,
        purchasePrice: 38000,
        estimatedUsefulLifeShows: 25,
        residualValuePercent: 30,
        allocatedShowCapEx: 1060,
        inventoryPrepCost: 100,
        inventoryStandardBookRate: 1950,
        clientDailyRate: 2400,
        clientPackageDiscountPercent: 10,
      },
      {
        id: 'eq-video-confidence',
        name: 'Dual 65" 4K Stage Confidence Monitors (Notes + Timer + Teleprompter)',
        category: 'video',
        description: 'Low-profile floor stands, HDMI over fiber, MasterClocks digital count timers',
        quantity: 2,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 250,
        subrentVendorDays: 2,
        subrentShippingPrep: 50,
        purchasePrice: 4200,
        estimatedUsefulLifeShows: 25,
        residualValuePercent: 20,
        allocatedShowCapEx: 130,
        inventoryPrepCost: 35,
        inventoryStandardBookRate: 350,
        clientDailyRate: 450,
        clientPackageDiscountPercent: 0,
      },
      {
        id: 'eq-lighting-profiles',
        name: 'Chauvet Maverick Force 2 Profile Moving Heads (Stage Wash & Keylight)',
        category: 'lighting',
        description: '12x 580W LED moving profiles with framing shutters and CMY color mixing',
        quantity: 12,
        showDays: 2,
        sourcing: 'buy',
        subrentDailyCost: 95,
        subrentVendorDays: 2,
        subrentShippingPrep: 180,
        purchasePrice: 4800,
        estimatedUsefulLifeShows: 20,
        residualValuePercent: 40,
        allocatedShowCapEx: 144,
        inventoryPrepCost: 25,
        inventoryStandardBookRate: 160,
        clientDailyRate: 195,
        clientPackageDiscountPercent: 10,
      },
      {
        id: 'eq-lighting-uplights',
        name: 'Astera Titan Wireless Battery LED Tubes (Room Ambient Decor & Stage Accent)',
        category: 'lighting',
        description: '16x Wireless RGBW tubes with CRMX wireless control and charging flight case',
        quantity: 2,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 380,
        subrentVendorDays: 2,
        subrentShippingPrep: 60,
        purchasePrice: 9600,
        estimatedUsefulLifeShows: 30,
        residualValuePercent: 30,
        allocatedShowCapEx: 220,
        inventoryPrepCost: 40,
        inventoryStandardBookRate: 500,
        clientDailyRate: 650,
        clientPackageDiscountPercent: 5,
      },
      {
        id: 'eq-lighting-console',
        name: 'GrandMA3 Compact XT Lighting Console with NPU Node',
        category: 'lighting',
        description: 'Industry standard live theatrical & moving light control surface',
        quantity: 1,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 850,
        subrentVendorDays: 2,
        subrentShippingPrep: 150,
        purchasePrice: 28000,
        estimatedUsefulLifeShows: 35,
        residualValuePercent: 40,
        allocatedShowCapEx: 480,
        inventoryPrepCost: 60,
        inventoryStandardBookRate: 1200,
        clientDailyRate: 1400,
        clientPackageDiscountPercent: 10,
      },
      {
        id: 'eq-rigging-power',
        name: 'Certified Rigging Package: 6x 1-Ton CM Lodestar Hoists + 100A 3-Phase Distro',
        category: 'rigging',
        description: 'Includes 60ft box truss, safety shackles, span sets, cable troughs and Cam-Lok tie-in',
        quantity: 1,
        showDays: 2,
        sourcing: 'inventory',
        subrentDailyCost: 1100,
        subrentVendorDays: 2,
        subrentShippingPrep: 220,
        purchasePrice: 32000,
        estimatedUsefulLifeShows: 40,
        residualValuePercent: 35,
        allocatedShowCapEx: 520,
        inventoryPrepCost: 150,
        inventoryStandardBookRate: 1600,
        clientDailyRate: 1950,
        clientPackageDiscountPercent: 5,
      },
      {
        id: 'eq-comms-bolero',
        name: 'Riedel Bolero Wireless Intercom Package (6x Beltpacks + Base Station)',
        category: 'comms',
        description: 'Crystal-clear DECT wireless communication across front-of-house, backstage, and video village',
        quantity: 1,
        showDays: 2,
        sourcing: 'rent',
        subrentDailyCost: 650,
        subrentVendorDays: 2,
        subrentShippingPrep: 120,
        purchasePrice: 22000,
        estimatedUsefulLifeShows: 25,
        residualValuePercent: 35,
        allocatedShowCapEx: 570,
        inventoryPrepCost: 45,
        inventoryStandardBookRate: 850,
        clientDailyRate: 1050,
        clientPackageDiscountPercent: 0,
      },
    ],

    labor: [
      {
        id: 'lab-td',
        role: 'Technical Director / Senior Production Manager',
        category: 'management',
        type: 'w2',
        crewCount: 1,
        days: 3, // 1 load-in + 2 show
        hoursPerDay: 10,
        baseRate: 950,
        isDayRate: true,
        estimatedOvertimeHours: 2,
        overtimeMultiplier: 1.5,
        ficaPercent: 6.2,
        medicarePercent: 1.45,
        futaPercent: 0.6,
        sutaPercent: 3.5,
        workersCompPercent: 5.5,
        benefitsAndAdminPercent: 5.0,
        contractorAdminFeePercent: 0,
        clientBillRate: 1450,
      },
      {
        id: 'lab-a1',
        role: 'Lead Audio Engineer (A1 - FOH Mixer)',
        category: 'audio',
        type: 'w2',
        crewCount: 1,
        days: 3,
        hoursPerDay: 10,
        baseRate: 800,
        isDayRate: true,
        estimatedOvertimeHours: 2,
        overtimeMultiplier: 1.5,
        ficaPercent: 6.2,
        medicarePercent: 1.45,
        futaPercent: 0.6,
        sutaPercent: 3.5,
        workersCompPercent: 5.5,
        benefitsAndAdminPercent: 5.0,
        contractorAdminFeePercent: 0,
        clientBillRate: 1200,
      },
      {
        id: 'lab-a2',
        role: 'Audio Assist / Wireless Coordinator (A2 - Backstage)',
        category: 'audio',
        type: '1099',
        crewCount: 1,
        days: 3,
        hoursPerDay: 10,
        baseRate: 650,
        isDayRate: true,
        estimatedOvertimeHours: 1,
        overtimeMultiplier: 1.5,
        ficaPercent: 0,
        medicarePercent: 0,
        futaPercent: 0,
        sutaPercent: 0,
        workersCompPercent: 0,
        benefitsAndAdminPercent: 0,
        contractorAdminFeePercent: 2.5,
        clientBillRate: 950,
      },
      {
        id: 'lab-v1',
        role: 'Lead Video Director & Screen Switcher (V1 - Barco E2)',
        category: 'video',
        type: '1099',
        crewCount: 1,
        days: 3,
        hoursPerDay: 10,
        baseRate: 850,
        isDayRate: true,
        estimatedOvertimeHours: 2,
        overtimeMultiplier: 1.5,
        ficaPercent: 0,
        medicarePercent: 0,
        futaPercent: 0,
        sutaPercent: 0,
        workersCompPercent: 0,
        benefitsAndAdminPercent: 0,
        contractorAdminFeePercent: 2.5,
        clientBillRate: 1300,
      },
      {
        id: 'lab-v2',
        role: 'LED Wall Master & Graphics Operator (V2)',
        category: 'video',
        type: '1099',
        crewCount: 1,
        days: 3,
        hoursPerDay: 10,
        baseRate: 700,
        isDayRate: true,
        estimatedOvertimeHours: 1,
        overtimeMultiplier: 1.5,
        ficaPercent: 0,
        medicarePercent: 0,
        futaPercent: 0,
        sutaPercent: 0,
        workersCompPercent: 0,
        benefitsAndAdminPercent: 0,
        contractorAdminFeePercent: 2.5,
        clientBillRate: 1050,
      },
      {
        id: 'lab-l1',
        role: 'Lighting Designer & GrandMA3 Programmer (L1)',
        category: 'lighting',
        type: 'w2',
        crewCount: 1,
        days: 3,
        hoursPerDay: 10,
        baseRate: 800,
        isDayRate: true,
        estimatedOvertimeHours: 2,
        overtimeMultiplier: 1.5,
        ficaPercent: 6.2,
        medicarePercent: 1.45,
        futaPercent: 0.6,
        sutaPercent: 3.5,
        workersCompPercent: 5.5,
        benefitsAndAdminPercent: 5.0,
        contractorAdminFeePercent: 0,
        clientBillRate: 1200,
      },
      {
        id: 'lab-rigger',
        role: 'ETCP Certified Head Rigger',
        category: 'staging',
        type: '1099',
        crewCount: 1,
        days: 2, // load-in + load-out
        hoursPerDay: 10,
        baseRate: 850,
        isDayRate: true,
        estimatedOvertimeHours: 2,
        overtimeMultiplier: 1.5,
        ficaPercent: 0,
        medicarePercent: 0,
        futaPercent: 0,
        sutaPercent: 0,
        workersCompPercent: 0,
        benefitsAndAdminPercent: 0,
        contractorAdminFeePercent: 2.5,
        clientBillRate: 1350,
      },
      {
        id: 'lab-hands',
        role: 'Production Stagehands & Cable Technicians',
        category: 'general',
        type: 'w2',
        crewCount: 4,
        days: 2, // load-in & strike
        hoursPerDay: 8,
        baseRate: 35,
        isDayRate: false, // hourly
        estimatedOvertimeHours: 2,
        overtimeMultiplier: 1.5,
        ficaPercent: 6.2,
        medicarePercent: 1.45,
        futaPercent: 0.6,
        sutaPercent: 3.5,
        workersCompPercent: 6.0,
        benefitsAndAdminPercent: 4.5,
        contractorAdminFeePercent: 0,
        clientBillRate: 650,
      },
      {
        id: 'lab-driver',
        role: 'Lead Equipment Driver & Warehouse Prep Tech',
        category: 'general',
        type: 'w2',
        crewCount: 1,
        days: 2,
        hoursPerDay: 10,
        baseRate: 450,
        isDayRate: true,
        estimatedOvertimeHours: 1,
        overtimeMultiplier: 1.5,
        ficaPercent: 6.2,
        medicarePercent: 1.45,
        futaPercent: 0.6,
        sutaPercent: 3.5,
        workersCompPercent: 5.5,
        benefitsAndAdminPercent: 5.0,
        contractorAdminFeePercent: 0,
        clientBillRate: 750,
      },
    ],

    travel: {
      isTravelRequired: true,
      travelingCrewCount: 4,
      travelDays: 2,
      travelDayPayRate: 450,
      perDiemRatePerDay: 79,
      perDiemDays: 4,
      flightsCostPerTech: 420,
      hotelRoomsCount: 4,
      hotelNightsCount: 3,
      hotelNightlyRate: 219,
      groundTransfersAndRideshare: 380,

      truckType: '24_26ft_liftgate',
      truckRentalDailyRate: 195,
      truckRentalDays: 4,
      roundTripDistanceMiles: 540,
      mileageRate: 0.75,
      fuelCostPerGallon: 3.85,
      truckMpg: 8.5,
      tollsAndPermits: 140,
      driverWageDays: 2,
      driverDayRate: 450,
      clientTravelMarkupPercent: 15,
    },

    commissions: {
      venueCommissionType: 'percent_gross',
      venueCommissionPercent: 18.0,
      venueCommissionFlat: 0,
      plannerCommissionType: 'percent_gross',
      plannerCommissionPercent: 7.0,
      plannerCommissionFlat: 0,
    },

    taxes: {
      stateCode: 'FL',
      stateTaxRate: taxRule?.stateTaxRate || 0.06,
      localTaxRate: taxRule?.avgLocalTaxRate || 0.005,
      applyTaxToEquipment: true,
      applyTaxToLabor: false,
      applyTaxToTravelAndTrucking: false,
      customTaxOverride: false,
      customTaxRatePercent: 6.5,
    },

    companyInfo: DEFAULT_COMPANY_INFO,

    proposal: {
      letterOfIntent: `November 5, 2026

To: Sarah Jenkins, VP Global Events
Apex Global Technologies Inc.
c/o Marcus Vance, Elevate Event Strategies

RE: Letter of Intent – Turnkey Audio-Visual Production for the 2026 Global Tech Innovation Summit

Dear Sarah and Marcus,

On behalf of In The Wind AV, we are thrilled to submit our comprehensive production proposal and technical rider for the upcoming 2026 Global Tech Innovation Summit at the Rosen Shingle Creek Resort.

We understand that this summit serves as your premier global showcase, welcoming 750 enterprise executives, keynote luminaries, and international press. In high-stakes general sessions, technical reliability is not merely a convenience—it is the direct reflection of your brand's excellence. 

Our team commits to providing an end-to-end, zero-failure production environment. From ultra-high-definition 3.9mm LED video architecture and studio broadcast capture to acoustically tailored d&b audiotechnik line array sound reproduction and theatrical lighting, every aspect of our scope has been engineered specifically for the acoustics and sightlines of the Rosen Shingle Creek Grand Ballroom.

Furthermore, we manage all hotel in-house power, rigging, and dock logistics directly, ensuring seamless compliance without unexpected surcharges or friction.

We look forward to partnering with Apex Global Technologies to make the 2026 Summit an unforgettable benchmark.

Sincerely,

Chris Windham
Managing Director & Senior Technical Producer
In The Wind AV | chris@inthewindav.com | (407) 555-0198`,

      executiveSummary: `EXECUTIVE SUMMARY: 2026 GLOBAL TECH INNOVATION SUMMIT

1. VISION & OBJECTIVES
The 2026 Global Tech Innovation Summit demands an immersive, high-energy environment that commands attention and inspires action. Our production design merges cinematic visual presentation with pristine, intelligibility-focused acoustic engineering.

2. TURNKEY PRODUCTION SCOPE
• Ultra-Widescreen Visuals: A 28ft x 12ft seamless Absen Polaris 3.9mm LED canvas driven by Barco E2 Gen2 4K screen management, allowing multi-window 4K PIP presentations, live keynote speaker tracking, and dynamic sponsor reels.
• Concert-Grade Acoustics: d&b audiotechnik Y-Series line arrays paired with Shure Axient Digital wireless with frequency coordination to guarantee zero interference amidst complex RF environments.
• Theatrical & Broadcast Lighting: Intelligent moving profile keylights with framing shutters to flatter presenters on stage and ensure pristine 4K video recording, flanked by ambient Astera wireless accent arrays.
• Dedicated Onsite Engineering: A 9-person veteran crew led by an assigned Technical Director, certified A1/V1/L1 leads, and an ETCP certified rigger.

3. FINANCIAL TRANSPARENCY & VALUE
Our transparent cost schedule provides complete visibility into equipment sourcing, dedicated crew burden, out-of-state logistics, venue commissions, and statutory sales tax. By deploying owned inventory assets alongside targeted sub-rentals, we maximize your visual impact while delivering disciplined fiscal efficiency.`,

      qualificationsAndReferences: `COMPANY QUALIFICATIONS & VERIFIED REFERENCES

ABOUT IN THE WIND AV
In The Wind AV is an established, full-service live event production and touring engineering firm headquartered in Orlando, Florida, with nationwide deployment capabilities. For over a decade, we have engineered general sessions, investor days, product reveals, and galas for Fortune 500 corporations, medical associations, and entertainment brands.

TECHNICAL CERTIFICATIONS & STANDARDS
• AVIXA Certified Technology Specialist (CTS-D System Design & CTS-I Installation)
• Audinate Dante Level 3 Certified System Engineers
• ETCP Certified Arena & Theatrical Riggers
• OSHA 30 Live Event Stage & Power Safety Compliant
• Barco Master Screen Management Certification

PROVEN TRACK RECORD & REFERENCES
1. Apex Global Technologies – Annual Developer Worldwide Keynote (1,500 Pax)
   Contact: Sarah Jenkins, VP Global Events | sjenkins@apextech.io
   "In The Wind AV delivered absolute perfection. Flawless audio intelligibility, breathtaking LED displays, and smooth backstage coordination."

2. National Medical Leadership Foundation – Healthcare Honors Gala (850 Pax)
   Contact: Marcus Vance, Senior Meeting Planner | mvance@nmlf.org
   "Their technical proposal gave our board total peace of mind. Outstanding union coordination and impeccable stagecraft."

3. Horizon Financial Group – Executive Leadership Summit (450 Pax)
   Contact: Elena Rostova, Event Director | elena.rostova@horizonfg.com
   "The most professional and transparent AV partner in the live event industry."`,

      technicalProposal: `TECHNICAL PROPOSAL & SCOPE OF WORK

1. AUDIO ENGINEERING SYSTEM
• Front of House Array: d&b audiotechnik Y-Series (Y8/Y12) line array flown Left/Right with B6 cardioid subwoofers tuned via ArrayCalc to eliminate low-end stage wash and achieve ±1.5dB coverage from front row to back ballroom wall.
• Microphones & RF Coordination: Shure Axient Digital Quad wireless mic systems with spectrum management, directional antennas, and continuous frequency monitoring to preempt rogue RF interference.
• Console & Distribution: Yamaha QL5 64-channel digital mixing desk with Dugan auto-mix for roundtable panels, integrated via redundant Dante Gigabit audio over IP network.

2. VIDEO PRESENTATION & BROADCAST
• LED Mainstage Screen: 28ft wide x 12ft high Absen Polaris 3.9mm pixel pitch high-refresh LED wall with Brompton SX40 processing. Ground supported and rated for 1,200 nits brightness.
• Screen Management & Switching: Barco E2 Gen2 4K presentation switcher supporting seamless cuts, animated picture-in-picture dissolves, 4K 60Hz keynote slides, and dedicated countdown timers.
• Camera Package: 3x Panasonic 4K studio cameras on heavy-duty pedestals (FOH center wide, stage-left tight, stage-right tight) feeding live IMAG screens and recording master broadcast cuts to Atomos SSD decks.
• Confidence & Downstage Monitors: Dual 65" low-profile 4K confidence monitors delivering speaker notes, current slide, and MasterClocks digital count timers.

3. LIGHTING DESIGN & STAGING
• Stage Key & Wash: 12x Chauvet Maverick Force 2 Profile LED moving heads with motorized framing shutters, projecting even, high-CRI 3200K key light on presenters without spill on the LED screen.
• Room & Scenic Accent: 16x Astera Titan wireless pixel tubes integrated into stage backdrop and ballroom columns, synchronized to event theme colors.
• Control: GrandMA3 Compact XT lighting console running dedicated cues for walk-in, keynote, awards, panel discussions, and walk-out.

4. RIGGING SAFETY & POWER DISTRIBUTION
• Safe Load Distribution: 6x 1-ton CM Lodestar motorized chain hoists rigged by ETCP certified rigger in strict adherence to venue load limits and stamped engineering calculations.
• Dedicated Power: 100A 3-phase cam-lok power distribution with isolated technical ground to eliminate audio hums and video ground loops.

5. CREW MATRIX & PRODUCTION SCHEDULE
• Day 1 (Load-In & Tech Rehearsal):
  - 07:00 - Loading dock arrival, truck strike, rig point placement
  - 10:00 - Truss hang, audio array lift, LED wall construction
  - 14:00 - Signal flow verification, Dante patch, Barco E2 routing
  - 17:00 - Audio tuning, lighting focus, presenter dry runs
• Days 2 & 3 (Show Days):
  - 06:30 - Crew call, system power-up, wireless mic frequency sweep
  - 08:00 - General Session Day 1 & Day 2 live
  - 17:30 - Session conclude, media archival
• Day 3 Evening (Strike & Load-Out):
  - 18:00 - Pack-down, truss derig, truck load
  - 22:30 - Complete venue floor clearance and sign-off`,

      conclusion: `CONCLUSION & PRODUCTION COMMITMENTS

In The Wind AV is dedicated to transforming your event into an extraordinary live experience. When you choose our team, you receive:
1. Dedicated Production Leadership: A single point-of-contact Senior Technical Director onsite from preliminary planning through final truck load-out.
2. Complete Venue Liaison: Direct coordination with hotel banquet and engineering teams, handling power tie-ins, loading dock schedules, and in-house guidelines.
3. Rapid Backup Redundancy: Hot-spare audio consoles, redundant video switchers, and backup wireless frequencies already patched and ready onsite.
4. Transparent Financial Execution: Guaranteed quote with no hidden line items or surprise post-show charges.

To confirm this reservation and secure production crew and equipment dates, please sign the acceptance block in Appendix A and remit the initial 50% deposit.`,

      paymentTerms: `PAYMENT SCHEDULE & PRODUCTION TERMS

1. INVESTMENT SCHEDULE:
• 50% Deposit due upon proposal acceptance to secure dates, inventory, and crew reservation.
• 40% Milestone payment due 14 calendar days prior to event load-in.
• 10% Final balance due within 15 calendar days post-event upon receipt of final invoice.

2. CANCELLATION POLICY:
• 30+ days prior to load-in: Full refund minus 10% administrative and non-recoverable sub-rental commitment fees.
• 14–29 days prior: 50% of total contract amount due.
• Within 13 days of load-in: 100% of contract amount due, as crew and sub-rental gear are fully committed.

3. OVERTIME & ADDITIONS:
Standard crew shifts are based on 10-hour days. Additional hours requested onsite by client or meeting planner will be billed at standard overtime rates itemized in Appendix A.`,

      signatureBlock: `ACCEPTANCE & AUTHORIZATION

By signing below, the Client and Meeting Planner agree to the scope of work, technical specifications, and financial terms detailed in this proposal.

ACCEPTED BY CLIENT:
Apex Global Technologies Inc.

Authorized Signature: _______________________________________
Printed Name: Sarah Jenkins
Title: Vice President, Global Corporate Events
Date: ________________________

ACCEPTED BY MEETING PLANNER:
Elevate Event Strategies

Authorized Signature: _______________________________________
Printed Name: Marcus Vance
Title: Managing Partner
Date: ________________________

CONFIRMED BY PRODUCTION PROVIDER:
In The Wind AV LLC

Authorized Signature: _______________________________________
Printed Name: Chris Windham
Title: Managing Director & Technical Producer
Date: ________________________`,
    },

    financialSummary: {} as any,
    versions: [],
    updatedAt: new Date().toISOString(),
  };

  project.financialSummary = calculateProjectFinancials(
    project.equipment,
    project.labor,
    project.travel,
    project.commissions,
    project.taxes,
    project.showDays
  );

  // Pre-seed sample version snapshots for immediate comparison
  const v1Equipment = JSON.parse(JSON.stringify(project.equipment));
  // In v1, more items were sub-rented from vendors (e.g. line array was rented instead of owned inventory)
  if (v1Equipment[0]) {
    v1Equipment[0].sourcing = 'rent';
    v1Equipment[0].subrentDailyCost = 2200;
  }
  if (v1Equipment[7]) {
    // Chauvet lights were rented instead of bought
    v1Equipment[7].sourcing = 'rent';
    v1Equipment[7].subrentDailyCost = 120;
  }
  const v1Labor = JSON.parse(JSON.stringify(project.labor));
  // In v1, there was an extra camera operator and higher rates
  const v1Financials = calculateProjectFinancials(
    v1Equipment,
    v1Labor,
    project.travel,
    project.commissions,
    project.taxes,
    project.showDays
  );

  const snapshot1 = {
    id: 'snap-v1-initial',
    versionNumber: 1,
    name: 'v1.0 - Initial High-Vendor Sub-Rental Scope',
    notes: 'Initial broad quote where d&b line arrays and Chauvet profiles were sub-rented from PRG/4Wall. Higher direct vendor cost.',
    createdAt: '2026-11-01T10:15:00.000Z',
    equipment: v1Equipment,
    labor: v1Labor,
    travel: JSON.parse(JSON.stringify(project.travel)),
    commissions: JSON.parse(JSON.stringify(project.commissions)),
    taxes: JSON.parse(JSON.stringify(project.taxes)),
    proposal: JSON.parse(JSON.stringify(project.proposal)),
    financialSummary: v1Financials,
    showDays: project.showDays,
    loadInDays: project.loadInDays,
    attendeeCount: project.attendeeCount,
    targetMargin: project.targetMargin,
  };

  const snapshot2 = {
    id: 'snap-v2-optimized',
    versionNumber: 2,
    name: 'v2.0 - Inventory Optimization & CapEx Strategy',
    notes: 'Deployed owned d&b audio inventory and amortized Chauvet purchase. Increased net margin significantly.',
    createdAt: '2026-11-04T14:30:00.000Z',
    equipment: JSON.parse(JSON.stringify(project.equipment)),
    labor: JSON.parse(JSON.stringify(project.labor)),
    travel: JSON.parse(JSON.stringify(project.travel)),
    commissions: JSON.parse(JSON.stringify(project.commissions)),
    taxes: JSON.parse(JSON.stringify(project.taxes)),
    proposal: JSON.parse(JSON.stringify(project.proposal)),
    financialSummary: JSON.parse(JSON.stringify(project.financialSummary)),
    showDays: project.showDays,
    loadInDays: project.loadInDays,
    attendeeCount: project.attendeeCount,
    targetMargin: project.targetMargin,
  };

  project.versions = [snapshot2, snapshot1];

  return project;
}

export function createSampleMultiProjects(): EventProject[] {
  const p1 = createDefaultProject();

  // Project 2: Healthcare Honors Gala in Atlanta (Nov 14 - Nov 17)
  const gaTax = US_STATE_TAXES['GA'];
  const p2Equipment = [
    {
      id: 'eq-audio-linearray-ga',
      name: 'd&b audiotechnik Y-Series Line Array (8x Y8/Y12 + 4x B6 Subs + D80 Amps)',
      category: 'audio' as const,
      description: 'Main ballroom speech & musical reinforcement',
      quantity: 1,
      showDays: 2,
      sourcing: 'inventory' as const,
      subrentDailyCost: 1850,
      subrentVendorDays: 2,
      subrentShippingPrep: 350,
      purchasePrice: 48000,
      estimatedUsefulLifeShows: 25,
      residualValuePercent: 45,
      allocatedShowCapEx: 1100,
      inventoryPrepCost: 150,
      inventoryStandardBookRate: 2400,
      clientDailyRate: 2850,
      clientPackageDiscountPercent: 5,
    },
    {
      id: 'eq-audio-wireless-ga',
      name: 'Shure Axient Digital Quad Wireless Mic System (4x Handheld + 4x Lavaliers)',
      category: 'audio' as const,
      description: 'Frequency coordinated wireless receivers',
      quantity: 1,
      showDays: 2,
      sourcing: 'inventory' as const,
      subrentDailyCost: 450,
      subrentVendorDays: 2,
      subrentShippingPrep: 80,
      purchasePrice: 12000,
      estimatedUsefulLifeShows: 30,
      residualValuePercent: 35,
      allocatedShowCapEx: 260,
      inventoryPrepCost: 60,
      inventoryStandardBookRate: 750,
      clientDailyRate: 850,
      clientPackageDiscountPercent: 0,
    },
    {
      id: 'eq-video-projectors-ga',
      name: 'Dual Christie 20K Lumen 4K Laser Projectors & 16ft Widescreen Fast-Folds',
      category: 'video' as const,
      description: 'Ultra-bright dual projection screens for gala awards visuals',
      quantity: 2,
      showDays: 2,
      sourcing: 'inventory' as const,
      subrentDailyCost: 2200,
      subrentVendorDays: 2,
      subrentShippingPrep: 400,
      purchasePrice: 65000,
      estimatedUsefulLifeShows: 20,
      residualValuePercent: 30,
      allocatedShowCapEx: 1800,
      inventoryPrepCost: 180,
      inventoryStandardBookRate: 3200,
      clientDailyRate: 3800,
      clientPackageDiscountPercent: 10,
    },
    {
      id: 'eq-lighting-gala',
      name: 'Chauvet Maverick Force 2 Profile Moving Heads (Stage Wash & Keylight)',
      category: 'lighting' as const,
      description: '8x theatrical profile wash heads for awards stage and podium',
      quantity: 8,
      showDays: 2,
      sourcing: 'rent' as const,
      subrentDailyCost: 95,
      subrentVendorDays: 2,
      subrentShippingPrep: 120,
      purchasePrice: 4800,
      estimatedUsefulLifeShows: 20,
      residualValuePercent: 40,
      allocatedShowCapEx: 144,
      inventoryPrepCost: 25,
      inventoryStandardBookRate: 160,
      clientDailyRate: 195,
      clientPackageDiscountPercent: 5,
    },
    {
      id: 'eq-comms-ga',
      name: 'Riedel Bolero Wireless Intercom Package (6x Beltpacks + Base Station)',
      category: 'comms' as const,
      description: 'Wireless crew headsets',
      quantity: 1,
      showDays: 2,
      sourcing: 'rent' as const,
      subrentDailyCost: 650,
      subrentVendorDays: 2,
      subrentShippingPrep: 120,
      purchasePrice: 22000,
      estimatedUsefulLifeShows: 25,
      residualValuePercent: 35,
      allocatedShowCapEx: 570,
      inventoryPrepCost: 45,
      inventoryStandardBookRate: 850,
      clientDailyRate: 1050,
      clientPackageDiscountPercent: 0,
    },
  ];

  const p2Labor = [
    {
      id: 'lab-td-ga',
      role: 'Technical Director / Senior Production Manager',
      category: 'management' as const,
      type: 'w2' as const,
      crewCount: 1,
      days: 3,
      hoursPerDay: 10,
      baseRate: 950,
      isDayRate: true,
      estimatedOvertimeHours: 2,
      overtimeMultiplier: 1.5,
      ficaPercent: 6.2,
      medicarePercent: 1.45,
      futaPercent: 0.6,
      sutaPercent: 3.5,
      workersCompPercent: 5.5,
      benefitsAndAdminPercent: 5.0,
      contractorAdminFeePercent: 0,
      clientBillRate: 1450,
    },
    {
      id: 'lab-a1-ga',
      role: 'Lead Audio Engineer (A1 - FOH Mixer)',
      category: 'audio' as const,
      type: 'w2' as const,
      crewCount: 1,
      days: 3,
      hoursPerDay: 10,
      baseRate: 800,
      isDayRate: true,
      estimatedOvertimeHours: 1,
      overtimeMultiplier: 1.5,
      ficaPercent: 6.2,
      medicarePercent: 1.45,
      futaPercent: 0.6,
      sutaPercent: 3.5,
      workersCompPercent: 5.5,
      benefitsAndAdminPercent: 5.0,
      contractorAdminFeePercent: 0,
      clientBillRate: 1200,
    },
    {
      id: 'lab-v1-ga',
      role: 'Lead Video Director & Screen Switcher (V1 - Barco E2)',
      category: 'video' as const,
      type: '1099' as const,
      crewCount: 1,
      days: 3,
      hoursPerDay: 10,
      baseRate: 850,
      isDayRate: true,
      estimatedOvertimeHours: 1,
      overtimeMultiplier: 1.5,
      ficaPercent: 0,
      medicarePercent: 0,
      futaPercent: 0,
      sutaPercent: 0,
      workersCompPercent: 0,
      benefitsAndAdminPercent: 0,
      contractorAdminFeePercent: 2.5,
      clientBillRate: 1300,
    },
    {
      id: 'lab-l1-ga',
      role: 'Lighting Designer & GrandMA3 Programmer (L1)',
      category: 'lighting' as const,
      type: '1099' as const,
      crewCount: 1,
      days: 3,
      hoursPerDay: 10,
      baseRate: 800,
      isDayRate: true,
      estimatedOvertimeHours: 2,
      overtimeMultiplier: 1.5,
      ficaPercent: 0,
      medicarePercent: 0,
      futaPercent: 0,
      sutaPercent: 0,
      workersCompPercent: 0,
      benefitsAndAdminPercent: 0,
      contractorAdminFeePercent: 2.5,
      clientBillRate: 1200,
    },
    {
      id: 'lab-hands-ga',
      role: 'Production Stagehands & Cable Technicians',
      category: 'general' as const,
      type: 'w2' as const,
      crewCount: 3,
      days: 2,
      hoursPerDay: 8,
      baseRate: 35,
      isDayRate: false,
      estimatedOvertimeHours: 2,
      overtimeMultiplier: 1.5,
      ficaPercent: 6.2,
      medicarePercent: 1.45,
      futaPercent: 0.6,
      sutaPercent: 3.5,
      workersCompPercent: 6.0,
      benefitsAndAdminPercent: 4.5,
      contractorAdminFeePercent: 0,
      clientBillRate: 650,
    },
  ];

  const p2Travel = {
    isTravelRequired: true,
    travelingCrewCount: 3,
    travelDays: 2,
    travelDayPayRate: 450,
    perDiemRatePerDay: 79,
    perDiemDays: 4,
    flightsCostPerTech: 380,
    hotelRoomsCount: 3,
    hotelNightsCount: 3,
    hotelNightlyRate: 195,
    groundTransfersAndRideshare: 280,
    truckType: '24_26ft_liftgate' as const,
    truckRentalDailyRate: 195,
    truckRentalDays: 4,
    roundTripDistanceMiles: 440,
    mileageRate: 0.75,
    fuelCostPerGallon: 3.85,
    truckMpg: 8.5,
    tollsAndPermits: 80,
    driverWageDays: 2,
    driverDayRate: 450,
    clientTravelMarkupPercent: 15,
  };

  const p2Commissions = {
    venueCommissionType: 'percent_gross' as const,
    venueCommissionPercent: 15.0,
    venueCommissionFlat: 0,
    plannerCommissionType: 'percent_gross' as const,
    plannerCommissionPercent: 8.0,
    plannerCommissionFlat: 0,
  };

  const p2Taxes = {
    stateCode: 'GA',
    stateTaxRate: gaTax?.stateTaxRate || 0.04,
    localTaxRate: gaTax?.avgLocalTaxRate || 0.034,
    applyTaxToEquipment: true,
    applyTaxToLabor: false,
    applyTaxToTravelAndTrucking: false,
    customTaxOverride: false,
    customTaxRatePercent: 7.4,
  };

  const p2: EventProject = {
    id: 'proj-gala-2026',
    name: 'National Healthcare Honors Gala & General Sessions',
    clientName: 'Marcus Vance',
    clientCompany: 'National Medical Leadership Foundation',
    clientEmail: 'mvance@nmlf.org',
    meetingPlanner: 'Elevate Event Strategies',
    venueName: 'Atlanta Marriott Marquis Imperial Ballroom',
    venueContact: 'Greg Sterling, Senior Event Services',
    city: 'Atlanta',
    state: 'GA',
    startDate: '2026-11-14',
    endDate: '2026-11-17',
    showDays: 2,
    loadInDays: 1,
    attendeeCount: 450,
    targetMargin: 42,
    equipment: p2Equipment,
    labor: p2Labor,
    travel: p2Travel,
    commissions: p2Commissions,
    taxes: p2Taxes,
    companyInfo: DEFAULT_COMPANY_INFO,
    proposal: {
      ...p1.proposal,
      letterOfIntent: `November 5, 2026\n\nTo: Marcus Vance\nNational Medical Leadership Foundation\n\nRE: Technical Production Services for Healthcare Honors Gala...`,
    },
    financialSummary: calculateProjectFinancials(p2Equipment, p2Labor, p2Travel, p2Commissions, p2Taxes, 2),
    versions: [],
    updatedAt: '2026-11-04T12:00:00.000Z',
  };

  // Project 3: Horizon Summit in Las Vegas (Nov 22 - Nov 25)
  const nvTax = US_STATE_TAXES['NV'];
  const p3Equipment = [
    {
      id: 'eq-video-ledwall-nv',
      name: 'Absen Polaris 3.9mm High-Resolution LED Video Wall (28ft x 12ft Wide)',
      category: 'video' as const,
      description: 'Mainstage high-resolution presentation screen',
      quantity: 1,
      showDays: 2,
      sourcing: 'rent' as const,
      subrentDailyCost: 4200,
      subrentVendorDays: 2,
      subrentShippingPrep: 850,
      purchasePrice: 145000,
      estimatedUsefulLifeShows: 15,
      residualValuePercent: 30,
      allocatedShowCapEx: 6700,
      inventoryPrepCost: 450,
      inventoryStandardBookRate: 6500,
      clientDailyRate: 7400,
      clientPackageDiscountPercent: 5,
    },
    {
      id: 'eq-audio-linearray-nv',
      name: 'd&b audiotechnik Y-Series Line Array (8x Y8/Y12 + 4x B6 Subs + D80 Amps)',
      category: 'audio' as const,
      description: 'Audio line array package',
      quantity: 1,
      showDays: 2,
      sourcing: 'inventory' as const,
      subrentDailyCost: 1850,
      subrentVendorDays: 2,
      subrentShippingPrep: 350,
      purchasePrice: 48000,
      estimatedUsefulLifeShows: 25,
      residualValuePercent: 45,
      allocatedShowCapEx: 1100,
      inventoryPrepCost: 150,
      inventoryStandardBookRate: 2400,
      clientDailyRate: 2850,
      clientPackageDiscountPercent: 5,
    },
  ];

  const p3Labor = [
    {
      id: 'lab-td-nv',
      role: 'Technical Director / Senior Production Manager',
      category: 'management' as const,
      type: 'w2' as const,
      crewCount: 1,
      days: 3,
      hoursPerDay: 10,
      baseRate: 950,
      isDayRate: true,
      estimatedOvertimeHours: 2,
      overtimeMultiplier: 1.5,
      ficaPercent: 6.2,
      medicarePercent: 1.45,
      futaPercent: 0.6,
      sutaPercent: 3.5,
      workersCompPercent: 5.5,
      benefitsAndAdminPercent: 5.0,
      contractorAdminFeePercent: 0,
      clientBillRate: 1450,
    },
    {
      id: 'lab-v1-nv',
      role: 'Lead Video Director & Screen Switcher (V1 - Barco E2)',
      category: 'video' as const,
      type: '1099' as const,
      crewCount: 1,
      days: 3,
      hoursPerDay: 10,
      baseRate: 850,
      isDayRate: true,
      estimatedOvertimeHours: 2,
      overtimeMultiplier: 1.5,
      ficaPercent: 0,
      medicarePercent: 0,
      futaPercent: 0,
      sutaPercent: 0,
      workersCompPercent: 0,
      benefitsAndAdminPercent: 0,
      contractorAdminFeePercent: 2.5,
      clientBillRate: 1300,
    },
  ];

  const p3Travel = {
    isTravelRequired: true,
    travelingCrewCount: 2,
    travelDays: 2,
    travelDayPayRate: 450,
    perDiemRatePerDay: 85,
    perDiemDays: 4,
    flightsCostPerTech: 450,
    hotelRoomsCount: 2,
    hotelNightsCount: 3,
    hotelNightlyRate: 220,
    groundTransfersAndRideshare: 200,
    truckType: '53ft_semi' as const,
    truckRentalDailyRate: 450,
    truckRentalDays: 4,
    roundTripDistanceMiles: 800,
    mileageRate: 1.15,
    fuelCostPerGallon: 4.10,
    truckMpg: 6.5,
    tollsAndPermits: 150,
    driverWageDays: 2,
    driverDayRate: 500,
    clientTravelMarkupPercent: 15,
  };

  const p3Commissions = {
    venueCommissionType: 'percent_gross' as const,
    venueCommissionPercent: 20.0,
    venueCommissionFlat: 0,
    plannerCommissionType: 'percent_gross' as const,
    plannerCommissionPercent: 5.0,
    plannerCommissionFlat: 0,
  };

  const p3Taxes = {
    stateCode: 'NV',
    stateTaxRate: nvTax?.stateTaxRate || 0.0685,
    localTaxRate: nvTax?.avgLocalTaxRate || 0.014,
    applyTaxToEquipment: true,
    applyTaxToLabor: false,
    applyTaxToTravelAndTrucking: false,
    customTaxOverride: true,
    customTaxRatePercent: 8.375,
  };

  const p3: EventProject = {
    id: 'proj-summit-west-2026',
    name: 'Horizon Executive Leadership Summit',
    clientName: 'Elena Rostova',
    clientCompany: 'Horizon Financial Group',
    clientEmail: 'elena.rostova@horizonfg.com',
    meetingPlanner: 'Global Summit Partners',
    venueName: 'Bellagio Resort Grand Ballroom',
    venueContact: 'Thomas Hayes, Event Sales',
    city: 'Las Vegas',
    state: 'NV',
    startDate: '2026-11-22',
    endDate: '2026-11-25',
    showDays: 2,
    loadInDays: 1,
    attendeeCount: 500,
    targetMargin: 45,
    equipment: p3Equipment,
    labor: p3Labor,
    travel: p3Travel,
    commissions: p3Commissions,
    taxes: p3Taxes,
    companyInfo: DEFAULT_COMPANY_INFO,
    proposal: p1.proposal,
    financialSummary: calculateProjectFinancials(p3Equipment, p3Labor, p3Travel, p3Commissions, p3Taxes, 2),
    versions: [],
    updatedAt: '2026-11-05T10:00:00.000Z',
  };

  return [p1, p2, p3];
}

