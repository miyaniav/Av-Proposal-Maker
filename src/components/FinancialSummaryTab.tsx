import React from 'react';
import {
  DollarSign,
  TrendingUp,
  Percent,
  Layers,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { EventProject } from '../types/project';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface FinancialSummaryTabProps {
  project: EventProject;
  onOpenAdvisor?: (query: string) => void;
}

export const FinancialSummaryTab: React.FC<FinancialSummaryTabProps> = ({
  project,
  onOpenAdvisor,
}) => {
  const fin = project.financialSummary;
  const targetMargin = project.targetMargin || 35;
  const isTargetAchieved = fin.netMarginPercent >= targetMargin;

  const currentCost = fin.totalCostWithCommissions;
  const allSubrentCost = fin.simulatedAllSubrentalCost;
  const allInventoryCost = fin.simulatedAllInventoryCost;

  const currentProfit = fin.netProfit;
  const allSubrentProfit = fin.subtotalBeforeTax - allSubrentCost;
  const allInventoryProfit = fin.subtotalBeforeTax - allInventoryCost;

  return (
    <div className="container max-w-5xl mx-auto space-y-10">
      {/* Editorial Title & Actions */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 05 / Financial Performance & P&L
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
            Executive Financial Waterfall
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenAdvisor && (
              <button
                onClick={() =>
                  onOpenAdvisor('How can we optimize our margins to reach 45% on this event?')
                }
                className="accent-btn-dark py-1.5 px-3"
              >
                <span>AI Margin Optimizer</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4 Summary Luxury Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="luxury-card p-6 space-y-2">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">CLIENT INVOICE</span>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {formatCurrency(fin.totalClientInvoice)}
          </div>
          <p className="mono text-[10px] text-[var(--ink-muted)]">
            Pre-Tax: {formatCurrency(fin.subtotalBeforeTax)}
          </p>
        </div>

        <div className="luxury-card p-6 space-y-2">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">DIRECT COSTS</span>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {formatCurrency(fin.totalDirectCosts)}
          </div>
          <p className="mono text-[10px] text-[var(--ink-muted)]">
            Gear, Labor + Burden, Logistics
          </p>
        </div>

        <div className="luxury-card p-6 space-y-2">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">COMMISSIONS PAID</span>
          <div className="serif text-3xl font-medium text-[var(--accent)]">
            {formatCurrency(fin.totalCommissionsCost)}
          </div>
          <p className="mono text-[10px] text-[var(--ink-muted)]">
            Venue ({project.commissions.venueCommissionPercent}%) & Agency ({project.commissions.plannerCommissionPercent}%)
          </p>
        </div>

        <div className="luxury-card p-6 space-y-2">
          <span className="mono text-[10px] text-[var(--ink-muted)] block">NET PROFIT & MARGIN</span>
          <div className="serif text-3xl font-medium text-emerald-700">
            {formatCurrency(fin.netProfit)}
          </div>
          <div className="flex items-center justify-between mono text-[10px]">
            <span className="font-bold text-[var(--accent)]">{formatPercent(fin.netMarginPercent)}</span>
            <span className={isTargetAchieved ? 'text-emerald-700' : 'text-amber-700'}>
              {isTargetAchieved ? 'Target Met' : 'Below Target'}
            </span>
          </div>
        </div>
      </div>

      {/* Main P&L Statement and Sourcing Strategy Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Itemized P&L Waterfall */}
        <div className="lg:col-span-2 luxury-card p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-4">
            <h3 className="serif text-2xl font-semibold text-[var(--ink)]">
              Production Profit & Loss Statement
            </h3>
            <span className="mono text-xs text-[var(--ink-muted)]">
              {project.showDays} Show Days • {project.state}
            </span>
          </div>

          <div className="space-y-6 text-xs">
            {/* 1. Client Revenue */}
            <div>
              <div className="mono text-[11px] font-bold text-[var(--accent)] border-b border-[var(--ink-faint)] pb-1.5 mb-2 flex justify-between">
                <span>1. CLIENT REVENUE</span>
                <span>INVOICED</span>
              </div>
              <div className="space-y-2 mono text-slate-700">
                <div className="flex justify-between">
                  <span>Equipment Rental Package</span>
                  <span>{formatCurrency(fin.equipmentClientRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Technical Engineering & Labor</span>
                  <span>{formatCurrency(fin.laborClientRevenue)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Travel, Per Diem & Trucking</span>
                  <span>{formatCurrency(fin.travelClientRevenue)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-[var(--ink-faint)]">
                  <span>Gross Production Subtotal (Pre-Tax)</span>
                  <span className="text-[var(--accent)]">{formatCurrency(fin.subtotalBeforeTax)}</span>
                </div>
              </div>
            </div>

            {/* 2. Direct Costs */}
            <div>
              <div className="mono text-[11px] font-bold text-[var(--ink-muted)] border-b border-[var(--ink-faint)] pb-1.5 mb-2 flex justify-between">
                <span>2. DIRECT PRODUCTION COSTS</span>
                <span>OUTFLOW</span>
              </div>
              <div className="space-y-2 mono text-slate-600">
                <div className="flex justify-between">
                  <span>Equipment Sub-Rentals</span>
                  <span>{formatCurrency(fin.equipmentSubrentalCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Equipment Purchase CapEx Allocation</span>
                  <span>{formatCurrency(fin.equipmentPurchaseCapEx)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Inventory Prep & Maintenance</span>
                  <span>{formatCurrency(fin.equipmentInventoryPrepCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Technical Labor Base Wages</span>
                  <span>{formatCurrency(fin.laborBaseCost)}</span>
                </div>
                <div className="flex justify-between text-emerald-800">
                  <span>W-2 Employer Payroll Burden (Taxes/Comp/Benefits)</span>
                  <span>{formatCurrency(fin.laborW2BurdenCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span>1099 Contractor Invoices & COI Admin</span>
                  <span>{formatCurrency(fin.labor1099Cost)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Crew Travel & GSA Per Diem</span>
                  <span>{formatCurrency(fin.travelTechnicianCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Equipment Trucking & Fuel</span>
                  <span>{formatCurrency(fin.truckingAndLogisticsCost)}</span>
                </div>
                <div className="flex justify-between font-bold text-slate-900 pt-2 border-t border-[var(--ink-faint)]">
                  <span>Total Direct Costs</span>
                  <span className="text-rose-700">({formatCurrency(fin.totalDirectCosts)})</span>
                </div>
              </div>
            </div>

            {/* 3. Commissions & Taxes */}
            <div>
              <div className="mono text-[11px] font-bold text-[var(--accent)] border-b border-[var(--ink-faint)] pb-1.5 mb-2 flex justify-between">
                <span>3. COMMISSIONS & STATUTORY TAXES</span>
                <span>OUTFLOW</span>
              </div>
              <div className="space-y-2 mono text-slate-600">
                <div className="flex justify-between">
                  <span>Location Commission ({project.commissions.venueCommissionPercent}%)</span>
                  <span className="text-amber-800">({formatCurrency(fin.venueCommissionCost)})</span>
                </div>
                <div className="flex justify-between">
                  <span>Agency Fee ({project.commissions.plannerCommissionPercent}%)</span>
                  <span className="text-amber-800">({formatCurrency(fin.plannerCommissionCost)})</span>
                </div>
                <div className="flex justify-between text-indigo-900 font-semibold pt-1 border-t border-[var(--ink-faint)]">
                  <span>{project.state} Sales Tax ({fin.effectiveTaxRatePercent.toFixed(2)}%)</span>
                  <span>+{formatCurrency(fin.totalStateAndLocalTaxes)}</span>
                </div>
              </div>
            </div>

            {/* Net Profit Banner */}
            <div className="p-4 bg-[var(--bg)] border border-[var(--ink-faint)] rounded flex items-center justify-between">
              <div>
                <span className="mono text-[10px] font-bold text-[var(--ink-muted)] block">
                  NET OPERATING PROFIT
                </span>
                <span className="sans text-xs text-[var(--ink-muted)]">
                  After all direct gear, crew burden, and commissions
                </span>
              </div>
              <div className="text-right">
                <div className="serif text-3xl font-semibold text-emerald-800">
                  {formatCurrency(fin.netProfit)}
                </div>
                <span className="mono text-xs font-bold text-[var(--accent)]">
                  {formatPercent(fin.netMarginPercent)} Margin
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Sourcing Strategy Simulation */}
        <div className="space-y-6">
          <div className="luxury-card p-6 space-y-4">
            <h4 className="serif text-xl font-semibold text-[var(--ink)]">
              Sourcing Sensitivity Analysis
            </h4>
            <p className="sans text-xs text-[var(--ink-muted)]">
              Simulate overall project margin under alternative gear sourcing policies:
            </p>

            <div className="space-y-3 pt-2 text-xs">
              <div className="p-3 bg-white border border-[var(--accent)] rounded space-y-1">
                <div className="flex justify-between font-bold text-[var(--ink)]">
                  <span className="mono">Current Strategy</span>
                  <span className="mono text-emerald-700">{formatCurrency(currentProfit)}</span>
                </div>
                <div className="flex justify-between mono text-[10px] text-[var(--ink-muted)]">
                  <span>Outlay: {formatCurrency(currentCost)}</span>
                  <span>{formatPercent(fin.netMarginPercent)} Margin</span>
                </div>
              </div>

              <div className="p-3 bg-[var(--bg)] border border-[var(--ink-faint)] rounded space-y-1">
                <div className="flex justify-between font-bold text-slate-800">
                  <span className="mono">100% Sub-Rented</span>
                  <span className="mono text-amber-700">{formatCurrency(allSubrentProfit)}</span>
                </div>
                <div className="flex justify-between mono text-[10px] text-[var(--ink-muted)]">
                  <span>Outlay: {formatCurrency(allSubrentCost)}</span>
                  <span>
                    {formatPercent(fin.subtotalBeforeTax > 0 ? (allSubrentProfit / fin.subtotalBeforeTax) * 100 : 0)} Margin
                  </span>
                </div>
              </div>

              <div className="p-3 bg-[var(--bg)] border border-[var(--ink-faint)] rounded space-y-1">
                <div className="flex justify-between font-bold text-slate-800">
                  <span className="mono">100% Owned Inventory</span>
                  <span className="mono text-emerald-700">{formatCurrency(allInventoryProfit)}</span>
                </div>
                <div className="flex justify-between mono text-[10px] text-[var(--ink-muted)]">
                  <span>Outlay: {formatCurrency(allInventoryCost)}</span>
                  <span>
                    {formatPercent(fin.subtotalBeforeTax > 0 ? (allInventoryProfit / fin.subtotalBeforeTax) * 100 : 0)} Margin
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="luxury-card p-6 space-y-3">
            <h4 className="serif text-xl font-semibold text-[var(--ink)]">
              Safety & Breakeven
            </h4>
            <div className="space-y-2 mono text-xs text-slate-700 pt-1">
              <div className="flex justify-between py-1 border-b border-[var(--ink-faint)]">
                <span className="text-[var(--ink-muted)]">Show Breakeven:</span>
                <span className="font-bold">{formatCurrency(fin.breakevenAmount)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[var(--ink-faint)]">
                <span className="text-[var(--ink-muted)]">Direct Cost Ratio:</span>
                <span className="font-bold">
                  {formatPercent(fin.subtotalBeforeTax > 0 ? (fin.totalDirectCosts / fin.subtotalBeforeTax) * 100 : 0)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-[var(--ink-muted)]">Commissions Ratio:</span>
                <span className="font-bold text-amber-800">
                  {formatPercent(fin.subtotalBeforeTax > 0 ? (fin.totalCommissionsCost / fin.subtotalBeforeTax) * 100 : 0)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
