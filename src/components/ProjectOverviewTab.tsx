import React from 'react';
import {
  Calendar,
  Building,
  User,
  MapPin,
  Percent,
  DollarSign,
  Receipt,
  Users,
  Briefcase,
  AlertCircle,
} from 'lucide-react';
import { EventProject } from '../types/project';
import { US_STATE_TAXES } from '../data/stateTaxes';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface ProjectOverviewTabProps {
  project: EventProject;
  onChange: (updated: EventProject) => void;
}

export const ProjectOverviewTab: React.FC<ProjectOverviewTabProps> = ({
  project,
  onChange,
}) => {
  const handleStateChange = (stateCode: string) => {
    const taxRule = US_STATE_TAXES[stateCode];
    if (!taxRule) return;

    onChange({
      ...project,
      state: stateCode,
      taxes: {
        ...project.taxes,
        stateCode: stateCode,
        stateTaxRate: taxRule.stateTaxRate,
        localTaxRate: taxRule.avgLocalTaxRate,
        applyTaxToEquipment: taxRule.equipmentRentalTaxable,
        applyTaxToLabor: taxRule.laborTaxable,
        applyTaxToTravelAndTrucking: taxRule.freightShippingTaxable,
        customTaxRatePercent: Number(((taxRule.stateTaxRate + taxRule.avgLocalTaxRate) * 100).toFixed(2)),
      },
    });
  };

  const currentTaxRule = US_STATE_TAXES[project.state] || {
    name: project.state,
    notes: 'Standard state tax rules apply.',
    stateTaxRate: 0.06,
    avgLocalTaxRate: 0.015,
  };

  return (
    <div className="container max-w-5xl mx-auto space-y-12">
      {/* Editorial Title & Phase */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 01 / Technical Specs & Setup
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <input
            type="text"
            value={project.name}
            onChange={(e) => onChange({ ...project, name: e.target.value })}
            className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)] bg-transparent border-none focus:outline-none w-full"
            placeholder="Event Production Title"
          />
          <div className="flex items-center gap-4 shrink-0">
            <div className="text-right">
              <span className="mono text-[10px] text-[var(--ink-muted)] block">TARGET MARGIN</span>
              <div className="flex items-center gap-1 mt-0.5">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={project.targetMargin}
                  onChange={(e) => onChange({ ...project, targetMargin: parseFloat(e.target.value) || 0 })}
                  className="mono text-base font-bold text-right w-14 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                />
                <span className="mono text-xs font-bold text-[var(--ink)]">%</span>
              </div>
            </div>

            <div className="h-8 w-px bg-[var(--ink-faint)]" />

            <div className="text-right">
              <span className="mono text-[10px] text-[var(--ink-muted)] block">ATTENDEES</span>
              <input
                type="number"
                min="1"
                value={project.attendeeCount}
                onChange={(e) => onChange({ ...project, attendeeCount: parseInt(e.target.value, 10) || 0 })}
                className="mono text-base font-bold text-right w-16 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3-Column Editorial Form Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Client Representative
          </label>
          <input
            type="text"
            value={project.clientName}
            onChange={(e) => onChange({ ...project, clientName: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] transition"
            placeholder="Client Representative Name"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Organization / Brand
          </label>
          <input
            type="text"
            value={project.clientCompany}
            onChange={(e) => onChange({ ...project, clientCompany: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] transition"
            placeholder="Client Organization / Brand"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Lead Producer / Planner
          </label>
          <input
            type="text"
            value={project.meetingPlanner}
            onChange={(e) => onChange({ ...project, meetingPlanner: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] transition"
            placeholder="Agency or Meeting Planner"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Client Email Contact
          </label>
          <input
            type="email"
            value={project.clientEmail}
            onChange={(e) => onChange({ ...project, clientEmail: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] transition"
            placeholder="client@company.com"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Facility / Venue
          </label>
          <input
            type="text"
            value={project.venueName}
            onChange={(e) => onChange({ ...project, venueName: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] transition"
            placeholder="Grand Convention Ballroom"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Venue In-House AV Contact
          </label>
          <input
            type="text"
            value={project.venueContact}
            onChange={(e) => onChange({ ...project, venueContact: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] transition"
            placeholder="Venue Event Services Contact"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Event City
          </label>
          <input
            type="text"
            value={project.city}
            onChange={(e) => onChange({ ...project, city: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] transition"
            placeholder="Event City"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            State / Tax Jurisdiction
          </label>
          <select
            value={project.state}
            onChange={(e) => handleStateChange(e.target.value)}
            className="text-sm font-semibold text-[var(--ink)] bg-transparent py-1.5 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
          >
            {Object.values(US_STATE_TAXES).map((st) => (
              <option key={st.code} value={st.code}>
                {st.name} ({st.code}) — {(st.stateTaxRate * 100).toFixed(2)}%
              </option>
            ))}
          </select>
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Show Start Date
          </label>
          <input
            type="date"
            value={project.startDate}
            onChange={(e) => onChange({ ...project, startDate: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Show End Date
          </label>
          <input
            type="date"
            value={project.endDate}
            onChange={(e) => onChange({ ...project, endDate: e.target.value })}
            className="text-base text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Show Days (Active)
          </label>
          <input
            type="number"
            min="1"
            value={project.showDays}
            onChange={(e) => onChange({ ...project, showDays: parseInt(e.target.value, 10) || 1 })}
            className="mono text-base font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="field-group flex flex-col gap-1.5">
          <label className="mono text-[11px] font-bold text-[var(--ink-muted)] tracking-wider">
            Load-In & Rehearsal Days
          </label>
          <input
            type="number"
            min="0"
            value={project.loadInDays}
            onChange={(e) => onChange({ ...project, loadInDays: parseInt(e.target.value, 10) || 0 })}
            className="mono text-base font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Summary Cards: Commissions & Tax Engine */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6">
        {/* COMMISSIONS LUXURY CARD */}
        <div className="luxury-card p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-4">
            <h3 className="serif text-2xl font-semibold text-[var(--ink)]">
              Commissions
            </h3>
            <span className="mono text-lg font-bold text-[var(--accent)]">
              {formatCurrency(project.financialSummary.totalCommissionsCost)}
            </span>
          </div>

          {/* Venue Kickback Row */}
          <div className="space-y-2">
            <div className="flex justify-between items-baseline">
              <span className="mono text-xs font-bold text-[var(--ink-muted)]">
                VENUE KICKBACK ({project.commissions.venueCommissionPercent}%)
              </span>
              <span className="mono text-base font-bold text-[var(--ink)]">
                {formatCurrency(project.financialSummary.venueCommissionCost)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">TYPE</span>
                <select
                  value={project.commissions.venueCommissionType}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      commissions: {
                        ...project.commissions,
                        venueCommissionType: e.target.value as any,
                      },
                    })
                  }
                  className="mono text-[11px] w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5 focus:outline-none"
                >
                  <option value="percent_gross">% Gross Total</option>
                  <option value="percent_equipment">% Equipment Subtotal</option>
                  <option value="percent_total_before_tax">% Pre-Tax Subtotal</option>
                  <option value="flat">Flat Dollar ($)</option>
                </select>
              </div>

              <div>
                <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">
                  {project.commissions.venueCommissionType === 'flat' ? 'AMOUNT ($)' : 'RATE (%)'}
                </span>
                {project.commissions.venueCommissionType === 'flat' ? (
                  <input
                    type="number"
                    min="0"
                    value={project.commissions.venueCommissionFlat}
                    onChange={(e) =>
                      onChange({
                        ...project,
                        commissions: {
                          ...project.commissions,
                          venueCommissionFlat: parseFloat(e.target.value) || 0,
                        },
                      })
                    }
                    className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5 focus:outline-none"
                  />
                ) : (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={project.commissions.venueCommissionPercent}
                      onChange={(e) =>
                        onChange({
                          ...project,
                          commissions: {
                            ...project.commissions,
                            venueCommissionPercent: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                      className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5 focus:outline-none"
                    />
                    <span className="mono text-xs font-bold text-[var(--ink-muted)]">%</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Agency Fee Row */}
          <div className="space-y-2 pt-4 border-t border-[var(--ink-faint)]">
            <div className="flex justify-between items-baseline">
              <span className="mono text-xs font-bold text-[var(--ink-muted)]">
                AGENCY / PLANNER FEE ({project.commissions.plannerCommissionPercent}%)
              </span>
              <span className="mono text-base font-bold text-[var(--ink)]">
                {formatCurrency(project.financialSummary.plannerCommissionCost)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">TYPE</span>
                <select
                  value={project.commissions.plannerCommissionType}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      commissions: {
                        ...project.commissions,
                        plannerCommissionType: e.target.value as any,
                      },
                    })
                  }
                  className="mono text-[11px] w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5 focus:outline-none"
                >
                  <option value="percent_gross">% Gross Total</option>
                  <option value="percent_equipment">% Equipment Subtotal</option>
                  <option value="percent_total_before_tax">% Pre-Tax Subtotal</option>
                  <option value="flat">Flat Dollar ($)</option>
                </select>
              </div>

              <div>
                <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">
                  {project.commissions.plannerCommissionType === 'flat' ? 'AMOUNT ($)' : 'RATE (%)'}
                </span>
                {project.commissions.plannerCommissionType === 'flat' ? (
                  <input
                    type="number"
                    min="0"
                    value={project.commissions.plannerCommissionFlat}
                    onChange={(e) =>
                      onChange({
                        ...project,
                        commissions: {
                          ...project.commissions,
                          plannerCommissionFlat: parseFloat(e.target.value) || 0,
                        },
                      })
                    }
                    className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5 focus:outline-none"
                  />
                ) : (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={project.commissions.plannerCommissionPercent}
                      onChange={(e) =>
                        onChange({
                          ...project,
                          commissions: {
                            ...project.commissions,
                            plannerCommissionPercent: parseFloat(e.target.value) || 0,
                          },
                        })
                      }
                      className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5 focus:outline-none"
                    />
                    <span className="mono text-xs font-bold text-[var(--ink-muted)]">%</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* TAX ENGINE LUXURY CARD */}
        <div className="luxury-card p-8 space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-4">
            <h3 className="serif text-2xl font-semibold text-[var(--ink)]">
              Tax Engine ({project.state})
            </h3>
            <span className="mono text-lg font-bold text-[var(--accent)]">
              {formatCurrency(project.financialSummary.totalStateAndLocalTaxes)}
            </span>
          </div>

          <div>
            <div className="serif text-4xl font-normal text-[var(--accent)] mb-1">
              {project.financialSummary.effectiveTaxRatePercent.toFixed(2)}%
              <span className="sans text-sm font-normal text-[var(--ink-muted)] ml-2">
                Combined Effective
              </span>
            </div>
            <p className="sans text-xs italic text-[var(--ink-muted)] mt-1">
              {currentTaxRule.notes}
            </p>
          </div>

          {/* Tax Toggles */}
          <div className="pt-4 border-t border-[var(--ink-faint)] space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.taxes.customTaxOverride}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      taxes: {
                        ...project.taxes,
                        customTaxOverride: e.target.checked,
                      },
                    })
                  }
                  className="rounded border-[var(--ink-faint)] text-[var(--accent)] focus:ring-[var(--accent)]"
                />
                <span className="mono text-xs font-bold text-[var(--ink)]">
                  Custom Jurisdiction Override
                </span>
              </label>

              {project.taxes.customTaxOverride && (
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="20"
                    value={project.taxes.customTaxRatePercent}
                    onChange={(e) =>
                      onChange({
                        ...project,
                        taxes: {
                          ...project.taxes,
                          customTaxRatePercent: parseFloat(e.target.value) || 0,
                        },
                      })
                    }
                    className="mono text-xs font-bold w-16 bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1 text-right"
                  />
                  <span className="mono text-xs font-bold text-[var(--ink-muted)]">%</span>
                </div>
              )}
            </div>

            {/* Taxable Categories */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
              <label className="flex items-center gap-2 p-2 rounded bg-[var(--bg)] border border-[var(--ink-faint)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.taxes.applyTaxToEquipment}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      taxes: { ...project.taxes, applyTaxToEquipment: e.target.checked },
                    })
                  }
                  className="rounded text-[var(--accent)]"
                />
                <span className="mono text-[10px] text-[var(--ink)]">Equipment</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded bg-[var(--bg)] border border-[var(--ink-faint)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.taxes.applyTaxToLabor}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      taxes: { ...project.taxes, applyTaxToLabor: e.target.checked },
                    })
                  }
                  className="rounded text-[var(--accent)]"
                />
                <span className="mono text-[10px] text-[var(--ink)]">Labor</span>
              </label>

              <label className="flex items-center gap-2 p-2 rounded bg-[var(--bg)] border border-[var(--ink-faint)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.taxes.applyTaxToTravelAndTrucking}
                  onChange={(e) =>
                    onChange({
                      ...project,
                      taxes: { ...project.taxes, applyTaxToTravelAndTrucking: e.target.checked },
                    })
                  }
                  className="rounded text-[var(--accent)]"
                />
                <span className="mono text-[10px] text-[var(--ink)]">Freight</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
