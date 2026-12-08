import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Shield,
  Layers,
  Calculator,
  Calendar,
  FileText,
  Sparkles,
  LogIn,
} from 'lucide-react';
import { SAAS_PLANS_LIST } from '../data/plans';
import { BillingCycle, PlanId } from '../types/saas';

interface SaaSLandingViewProps {
  onSignIn: () => void;
  onEnterSandbox: () => void;
  isSigningIn: boolean;
  authError?: string | null;
  selectedPlanIntent?: (planId: PlanId, cycle: BillingCycle) => void;
}

export const SaaSLandingView: React.FC<SaaSLandingViewProps> = ({
  onSignIn,
  onEnterSandbox,
  isSigningIn,
  authError,
}) => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [heroImgError, setHeroImgError] = useState(false);
  const [consoleImgError, setConsoleImgError] = useState(false);
  const [portraitImgError, setPortraitImgError] = useState(false);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans antialiased">
      {/* 3-Zone Editorial Top Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[var(--ink-faint)]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="serif text-2xl font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0"
          >
            StageLedger Studio
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            <a href="#capabilities" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Capabilities
            </a>
            <a href="#workflow" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Workflow
            </a>
            <a href="#proof" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Proof
            </a>
            <a href="#pricing" className="hover:text-slate-950 transition-colors whitespace-nowrap shrink-0">
              Pricing
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={onSignIn}
              disabled={isSigningIn}
              className="accent-btn whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{isSigningIn ? 'Connecting...' : 'Sign In'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="max-w-7xl mx-auto px-6 sm:px-10 pt-14 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8 py-2">
            <div className="space-y-6">
              <p className="mono text-xs font-bold text-[var(--accent)] tracking-widest">
                Production Accounting & Proposal Software
              </p>
              <h1 className="serif text-[clamp(2.5rem,4.5vw,4.25rem)] leading-[1.06] font-medium text-slate-950 [text-wrap:balance]">
                Quote complex live events with complete margin clarity.
              </h1>
              <p className="sans text-base sm:text-lg text-slate-700 leading-relaxed max-w-xl">
                Built for AV production houses and technical directors. Model Rent vs. Buy vs. Owned inventory, W-2 payroll burden vs. 1099 crew, 50-state tax rules, venue kickbacks, and generate executive client proposals in one cloud workspace.
              </p>
            </div>

            <div className="space-y-4">
              {authError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800">
                  {authError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  className="accent-btn py-3.5 px-7 text-xs whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isSigningIn ? 'Opening Workspace...' : 'Start 14-Day Cloud Trial'}</span>
                </button>

                <button
                  onClick={onEnterSandbox}
                  className="px-6 py-3 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 mono text-xs font-bold transition whitespace-nowrap shrink-0 flex items-center gap-2 cursor-pointer"
                >
                  <span>Try Live Sandbox</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 pt-2">
                <span>Multi-tenant workspaces</span>
                <span aria-hidden="true">·</span>
                <span>50-state tax matrix</span>
                <span aria-hidden="true">·</span>
                <span>Role-based team access</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[360px] rounded-md overflow-hidden border border-[var(--ink-faint)] bg-slate-900 shadow-sm relative">
              {!heroImgError ? (
                <img
                  src="/src/assets/images/hero_production_stage_1796610872985.jpg"
                  alt="Corporate general session auditorium with LED wall and front-of-house engineering console"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-10 bg-gradient-to-br from-slate-900 to-slate-800 text-white">
                  <div className="text-center space-y-2">
                    <Layers className="w-10 h-10 mx-auto text-indigo-400" />
                    <p className="serif text-2xl">Live Event General Session Stage</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Quantitative Strip Below Hero */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border border-[var(--ink-faint)] bg-white rounded-md divide-y lg:divide-y-0 lg:divide-x divide-[var(--ink-faint)]">
          <div className="p-6 space-y-1">
            <span className="mono text-[10px] text-[var(--ink-muted)] block">TAX JURISDICTIONS</span>
            <p className="serif text-3xl font-semibold text-slate-950 tabular-nums">51 States + DC</p>
            <p className="sans text-xs text-slate-600">Equipment, labor & freight rules</p>
          </div>
          <div className="p-6 space-y-1">
            <span className="mono text-[10px] text-[var(--ink-muted)] block">SOURCING MODELS</span>
            <p className="serif text-3xl font-semibold text-slate-950 tabular-nums">3 Scenarios</p>
            <p className="sans text-xs text-slate-600">Sub-rent vs. CapEx vs. Inventory</p>
          </div>
          <div className="p-6 space-y-1">
            <span className="mono text-[10px] text-[var(--ink-muted)] block">LABOR COMPLIANCE</span>
            <p className="serif text-3xl font-semibold text-slate-950 tabular-nums">W-2 & 1099</p>
            <p className="sans text-xs text-slate-600">FICA, SUTA, workers comp & OT</p>
          </div>
          <div className="p-6 space-y-1">
            <span className="mono text-[10px] text-[var(--ink-muted)] block">CLIENT DELIVERY</span>
            <p className="serif text-3xl font-semibold text-slate-950 tabular-nums">6-Section PDF</p>
            <p className="sans text-xs text-slate-600">LOI, tech rider & shareable portal</p>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="capabilities" className="border-t border-[var(--ink-faint)] bg-white py-20">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 space-y-12">
          <div className="max-w-2xl space-y-3">
            <p className="mono text-xs font-bold text-[var(--accent)] tracking-widest">
              Built For Production Reality
            </p>
            <h2 className="serif text-3xl sm:text-5xl font-medium text-slate-950 [text-wrap:balance]">
              Every hidden show cost accounted for before you send the quote.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 luxury-card p-8 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
              <div className="space-y-5">
                <div className="space-y-2">
                  <span className="mono text-[11px] font-bold text-[var(--accent)]">01. Gear & Margin Modeling</span>
                  <h3 className="serif text-2xl font-semibold text-slate-950">
                    Rent vs. Buy vs. Inventory Arbitrage
                  </h3>
                  <p className="sans text-sm text-slate-600 leading-relaxed">
                    Compare vendor sub-rental quotes against amortized capital purchases and owned warehouse prep fees line by line to keep net show margins above target.
                  </p>
                </div>
                <div className="pt-4 border-t border-[var(--ink-faint)] space-y-2 text-xs text-slate-700">
                  <div className="flex justify-between tabular-nums">
                    <span>Venue In-House Commissions</span>
                    <span className="font-mono font-bold">Gross / Equip / Flat</span>
                  </div>
                  <div className="flex justify-between tabular-nums">
                    <span>Meeting Planner Fees</span>
                    <span className="font-mono font-bold">Automatic Margin Impact</span>
                  </div>
                </div>
              </div>

              <div className="h-64 rounded overflow-hidden border border-[var(--ink-faint)] bg-slate-900">
                {!consoleImgError ? (
                  <img
                    src="/src/assets/images/saas_console_detail_1796610872795.jpg"
                    alt="Precision digital audio mixing console and 4K video switcher"
                    referrerPolicy="no-referrer"
                    onError={() => setConsoleImgError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-slate-900 text-white">
                    <Calculator className="w-8 h-8 text-indigo-400" />
                  </div>
                )}
              </div>
            </div>

            <div className="luxury-card p-8 space-y-6 flex flex-col justify-between">
              <div className="space-y-2">
                <span className="mono text-[11px] font-bold text-[var(--accent)]">02. Crew & Fleet Logistics</span>
                <h3 className="serif text-2xl font-semibold text-slate-950">
                  W-2 Burden & Out-of-State Per Diem
                </h3>
                <p className="sans text-sm text-slate-600 leading-relaxed">
                  Factor employer payroll taxes, workers comp, overtime multipliers, GSA per diem, flights, hotels, and 26ft box truck or 53ft semi fuel and mileage rates.
                </p>
              </div>
              <div className="pt-4 border-t border-[var(--ink-faint)] flex items-center justify-between text-xs">
                <span className="text-slate-500">Cross-Project Dispatch</span>
                <span className="font-mono font-bold text-slate-900">Conflict Alerts</span>
              </div>
            </div>
          </div>

          <div id="workflow" className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="p-6 border border-[var(--ink-faint)] rounded-md space-y-2 bg-[var(--bg)]">
              <FileText className="w-5 h-5 text-[var(--accent)]" />
              <h3 className="serif text-xl font-semibold text-slate-950">03. Turnkey Proposal Studio</h3>
              <p className="sans text-sm text-slate-600 leading-relaxed">
                Generate Letter of Intent, Executive Summary, Qualifications, Technical Scope, Conclusion, and Appendix Cost Schedule ready for print or client portal link.
              </p>
            </div>

            <div className="p-6 border border-[var(--ink-faint)] rounded-md space-y-2 bg-[var(--bg)]">
              <Calendar className="w-5 h-5 text-[var(--accent)]" />
              <h3 className="serif text-xl font-semibold text-slate-950">04. Master Resource Timeline</h3>
              <p className="sans text-sm text-slate-600 leading-relaxed">
                Spot double-booked line arrays or lead A1/V1 engineers across overlapping city dates before committing warehouse inventory.
              </p>
            </div>

            <div className="p-6 border border-[var(--ink-faint)] rounded-md space-y-2 bg-[var(--bg)]">
              <Shield className="w-5 h-5 text-[var(--accent)]" />
              <h3 className="serif text-xl font-semibold text-slate-950">05. Multi-Tenant Team Security</h3>
              <p className="sans text-sm text-slate-600 leading-relaxed">
                Keep internal vendor rates and net margins strictly private inside your organization workspace while sharing clean client review links.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Proof & Testimonial Section */}
      <section id="proof" className="py-20 border-t border-[var(--ink-faint)]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-4">
            <div className="aspect-square rounded-md overflow-hidden border border-[var(--ink-faint)] bg-white">
              {!portraitImgError ? (
                <img
                  src="/src/assets/images/founder_portrait_1796610873821.jpg"
                  alt="Senior Technical Producer"
                  referrerPolicy="no-referrer"
                  onError={() => setPortraitImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-slate-100 text-slate-500">
                  <Sparkles className="w-8 h-8" />
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-8 luxury-card p-10 space-y-6">
            <p className="mono text-xs font-bold text-[var(--accent)] tracking-widest">
              Production Proven
            </p>
            <blockquote className="serif text-2xl sm:text-3xl leading-snug text-slate-950 italic">
              "Replacing disconnected spreadsheets with one unified margin, burden, and proposal workspace cut our estimating turnaround from two days to under 40 minutes while recovering 6.4% in missed W-2 overtime and freight costs."
            </blockquote>
            <div className="pt-4 border-t border-[var(--ink-faint)] flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="sans text-sm font-semibold text-slate-950">Alex Mercer</p>
                <p className="sans text-xs text-slate-600">Director of Live Production · Enterprise Touring Partner</p>
              </div>
              <div className="mono text-xs font-bold text-emerald-700 tabular-nums">
                +6.4% Average Net Margin Recovered
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SaaS Pricing Section */}
      <section id="pricing" className="py-20 bg-white border-t border-[var(--ink-faint)]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="mono text-xs font-bold text-[var(--accent)] tracking-widest">
                Transparent Plans
              </p>
              <h2 className="serif text-3xl sm:text-5xl font-medium text-slate-950">
                Scale from solo producer to multi-city fleet.
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 bg-[var(--bg)] border border-[var(--ink-faint)] rounded-lg shrink-0 self-start">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition whitespace-nowrap cursor-pointer ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-slate-950 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle('annual')}
                className={`px-4 py-1.5 text-xs font-medium rounded-md transition whitespace-nowrap cursor-pointer ${
                  billingCycle === 'annual'
                    ? 'bg-white text-slate-950 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                Annual billing
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {SAAS_PLANS_LIST.map((plan) => {
              const annualUnavailable = billingCycle === 'annual' && plan.annualAvailable === false;
              const price = billingCycle === 'annual' ? plan.annualPricePerMonth : plan.monthlyPrice;
              return (
                <div
                  key={plan.id}
                  className={`rounded-md p-8 flex flex-col justify-between space-y-8 border ${
                    plan.highlighted
                      ? 'bg-[var(--bg)] border-[var(--accent)] shadow-md'
                      : 'bg-white border-[var(--ink-faint)]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="space-y-1">
                      <p className="mono text-[11px] font-bold text-[var(--accent)]">
                        {plan.audience}
                      </p>
                      <h3 className="serif text-3xl font-semibold text-slate-950">{plan.name}</h3>
                    </div>

                    {annualUnavailable ? (
                      <p className="sans text-sm font-semibold text-slate-500 pt-2">Annual billing unavailable</p>
                    ) : (
                      <div className="flex items-baseline gap-1 pt-2 tabular-nums">
                        <span className="serif text-5xl font-semibold text-slate-950">${price}</span>
                        <span className="sans text-xs text-slate-600">{price === 0 ? 'forever' : '/ month'}</span>
                      </div>
                    )}
                    <p className="sans text-xs text-slate-600 leading-relaxed">
                      {plan.description}
                    </p>

                    <div className="pt-4 border-t border-[var(--ink-faint)] space-y-2.5">
                      {plan.features.map((feat, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-xs text-slate-800">
                          <Check className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button
                    onClick={onSignIn}
                    disabled={isSigningIn || annualUnavailable}
                    className={plan.highlighted ? 'accent-btn w-full justify-center' : 'accent-btn-dark w-full justify-center'}
                  >
                    <span>{annualUnavailable ? 'Monthly billing only' : plan.monthlyPrice === 0 ? 'Start Free Workspace' : `Start ${plan.name} Trial`}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[var(--ink-faint)] bg-[var(--bg)] py-10">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
          <div className="serif text-lg font-semibold text-slate-950">StageLedger Studio</div>
          <div className="flex items-center gap-6">
            <a href="#capabilities" className="hover:text-slate-950">Capabilities</a>
            <a href="#pricing" className="hover:text-slate-950">Pricing</a>
            <button onClick={onEnterSandbox} className="hover:text-slate-950 cursor-pointer">Live Sandbox</button>
          </div>
          <p className="sans text-xs text-slate-500">
            © 2026 StageLedger Studio · Multi-Tenant Production Platform
          </p>
        </div>
      </footer>
    </div>
  );
};
