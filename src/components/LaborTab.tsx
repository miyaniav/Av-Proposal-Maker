import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  Shield,
  Sliders,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from 'lucide-react';
import { LaborItem, LaborType, EventProject } from '../types/project';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface LaborTabProps {
  project: EventProject;
  onChange: (updated: EventProject) => void;
  onOpenAdvisor?: (query: string) => void;
}

export const LaborTab: React.FC<LaborTabProps> = ({
  project,
  onChange,
  onOpenAdvisor,
}) => {
  const [showGlobalBurdenSettings, setShowGlobalBurdenSettings] = useState(false);
  const items = project.labor;

  const [globalBurden, setGlobalBurden] = useState({
    ficaPercent: 6.2,
    medicarePercent: 1.45,
    futaPercent: 0.6,
    sutaPercent: 3.5,
    workersCompPercent: 5.5,
    benefitsAndAdminPercent: 5.0,
    contractorAdminFeePercent: 2.5,
  });

  const handleUpdateLabor = (updated: LaborItem) => {
    const updatedList = items.map((i) => (i.id === updated.id ? updated : i));
    onChange({
      ...project,
      labor: updatedList,
    });
  };

  const handleDeleteLabor = (id: string) => {
    const updatedList = items.filter((i) => i.id !== id);
    onChange({
      ...project,
      labor: updatedList,
    });
  };

  const handleAddLabor = (type: LaborType = '1099') => {
    const newItem: LaborItem = {
      id: `lab-${Date.now()}`,
      role: 'Production Specialist',
      category: 'general',
      type,
      crewCount: 1,
      days: project.showDays + project.loadInDays,
      hoursPerDay: 10,
      baseRate: type === 'w2' ? 650 : 700,
      isDayRate: true,
      estimatedOvertimeHours: 1,
      overtimeMultiplier: 1.5,
      ficaPercent: type === 'w2' ? globalBurden.ficaPercent : 0,
      medicarePercent: type === 'w2' ? globalBurden.medicarePercent : 0,
      futaPercent: type === 'w2' ? globalBurden.futaPercent : 0,
      sutaPercent: type === 'w2' ? globalBurden.sutaPercent : 0,
      workersCompPercent: type === 'w2' ? globalBurden.workersCompPercent : 0,
      benefitsAndAdminPercent: type === 'w2' ? globalBurden.benefitsAndAdminPercent : 0,
      contractorAdminFeePercent: type === '1099' ? globalBurden.contractorAdminFeePercent : 0,
      clientBillRate: 1050,
    };

    onChange({
      ...project,
      labor: [...items, newItem],
    });
  };

  const applyGlobalBurdenToAllW2 = () => {
    const updated = items.map((item) => {
      if (item.type === 'w2') {
        return {
          ...item,
          ficaPercent: globalBurden.ficaPercent,
          medicarePercent: globalBurden.medicarePercent,
          futaPercent: globalBurden.futaPercent,
          sutaPercent: globalBurden.sutaPercent,
          workersCompPercent: globalBurden.workersCompPercent,
          benefitsAndAdminPercent: globalBurden.benefitsAndAdminPercent,
        };
      } else {
        return {
          ...item,
          contractorAdminFeePercent: globalBurden.contractorAdminFeePercent,
        };
      }
    });

    onChange({
      ...project,
      labor: updated,
    });
  };

  const w2Count = items.filter((i) => i.type === 'w2').reduce((acc, curr) => acc + curr.crewCount, 0);
  const c1099Count = items.filter((i) => i.type === '1099').reduce((acc, curr) => acc + curr.crewCount, 0);

  return (
    <div className="container max-w-5xl mx-auto space-y-10">
      {/* Editorial Title & Actions */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 03 / Personnel & Payroll Burden
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
            Labor Burden: W-2 vs. 1099
          </h1>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowGlobalBurdenSettings(!showGlobalBurdenSettings)}
              className="accent-btn-dark py-1.5 px-3"
            >
              <Sliders className="w-3 h-3" />
              <span>Burden Rates</span>
              {showGlobalBurdenSettings ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>

            {onOpenAdvisor && (
              <button
                onClick={() =>
                  onOpenAdvisor('Audit our W-2 vs 1099 labor classification, overtime risk, and burden costs.')
                }
                className="accent-btn-dark py-1.5 px-3"
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>AI Labor Audit</span>
              </button>
            )}

            <button
              onClick={() => handleAddLabor('1099')}
              className="accent-btn py-1.5 px-3"
            >
              <Plus className="w-3 h-3" />
              <span>Add Tech</span>
            </button>
          </div>
        </div>
      </div>

      {/* Global Statutory Burden Drawer */}
      {showGlobalBurdenSettings && (
        <div className="luxury-card p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-3">
            <span className="mono text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-emerald-600" />
              STATUTORY PAYROLL BURDEN PRESET ({project.state})
            </span>
            <button
              onClick={applyGlobalBurdenToAllW2}
              className="mono text-[10px] font-bold text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-3 py-1 rounded-full transition"
            >
              Apply to All Roles
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">FICA</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.01"
                  value={globalBurden.ficaPercent}
                  onChange={(e) => setGlobalBurden({ ...globalBurden, ficaPercent: parseFloat(e.target.value) || 0 })}
                  className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5"
                />
                <span className="mono text-[10px] text-[var(--ink-muted)]">%</span>
              </div>
            </div>

            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">MEDICARE</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.01"
                  value={globalBurden.medicarePercent}
                  onChange={(e) => setGlobalBurden({ ...globalBurden, medicarePercent: parseFloat(e.target.value) || 0 })}
                  className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5"
                />
                <span className="mono text-[10px] text-[var(--ink-muted)]">%</span>
              </div>
            </div>

            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">FUTA</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.01"
                  value={globalBurden.futaPercent}
                  onChange={(e) => setGlobalBurden({ ...globalBurden, futaPercent: parseFloat(e.target.value) || 0 })}
                  className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5"
                />
                <span className="mono text-[10px] text-[var(--ink-muted)]">%</span>
              </div>
            </div>

            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">SUTA ({project.state})</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.01"
                  value={globalBurden.sutaPercent}
                  onChange={(e) => setGlobalBurden({ ...globalBurden, sutaPercent: parseFloat(e.target.value) || 0 })}
                  className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5"
                />
                <span className="mono text-[10px] text-[var(--ink-muted)]">%</span>
              </div>
            </div>

            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">WORKERS' COMP</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.01"
                  value={globalBurden.workersCompPercent}
                  onChange={(e) => setGlobalBurden({ ...globalBurden, workersCompPercent: parseFloat(e.target.value) || 0 })}
                  className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5"
                />
                <span className="mono text-[10px] text-[var(--ink-muted)]">%</span>
              </div>
            </div>

            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block mb-1">BENEFITS & ADMIN</span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  step="0.01"
                  value={globalBurden.benefitsAndAdminPercent}
                  onChange={(e) => setGlobalBurden({ ...globalBurden, benefitsAndAdminPercent: parseFloat(e.target.value) || 0 })}
                  className="mono text-xs font-bold w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-1.5"
                />
                <span className="mono text-[10px] text-[var(--ink-muted)]">%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3 Labor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-[var(--ink-muted)]">
              GROSS BASE WAGES
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {w2Count + c1099Count} Crew
            </span>
          </div>
          <div className="serif text-3xl font-medium text-[var(--ink)]">
            {formatCurrency(project.financialSummary.laborBaseCost)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            Base pay before statutory tax burdens and contractor fees.
          </p>
        </div>

        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-emerald-700">
              W-2 PAYROLL BURDEN
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
              {w2Count} W-2 Staff
            </span>
          </div>
          <div className="serif text-3xl font-medium text-emerald-700">
            {formatCurrency(project.financialSummary.laborW2BurdenCost)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            Employer FICA, Medicare, Unemployment & Workers' Comp (avg ~22.25%).
          </p>
        </div>

        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-[var(--accent)]">
              1099 CONTRACTOR TOTAL
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
              {c1099Count} Contractors
            </span>
          </div>
          <div className="serif text-3xl font-medium text-[var(--accent)]">
            {formatCurrency(project.financialSummary.labor1099Cost)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            Contractor day invoices plus 2.5% compliance COI insurance.
          </p>
        </div>
      </div>

      {/* Labor Totals Strip */}
      <div className="luxury-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center divide-x divide-[var(--ink-faint)]">
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">LABOR BILLED</span>
          <span className="mono text-sm font-bold text-[var(--ink)]">
            {formatCurrency(project.financialSummary.laborClientRevenue)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">COST W/ BURDEN</span>
          <span className="mono text-sm font-bold text-[var(--ink)]">
            {formatCurrency(project.financialSummary.laborTotalDirectCost)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">LABOR PROFIT</span>
          <span className="mono text-sm font-bold text-emerald-700">
            {formatCurrency(project.financialSummary.laborGrossProfit)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">LABOR MARGIN</span>
          <span className="mono text-sm font-bold text-[var(--accent)]">
            {formatPercent(project.financialSummary.laborMarginPercent)}
          </span>
        </div>
      </div>

      {/* Crew Matrix Table */}
      <div className="luxury-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--bg)] text-[10px] font-bold text-[var(--ink-muted)] mono border-b border-[var(--ink-faint)]">
                <th className="py-3 px-4">Role & Position</th>
                <th className="py-3 px-2 text-center">Type</th>
                <th className="py-3 px-2 text-center">Crew</th>
                <th className="py-3 px-2 text-center">Days</th>
                <th className="py-3 px-3 text-center">Base Rate</th>
                <th className="py-3 px-2 text-center">OT Hrs</th>
                <th className="py-3 px-3 text-right">Burden</th>
                <th className="py-3 px-3 text-right">Total Cost</th>
                <th className="py-3 px-3 text-right">Bill Rate</th>
                <th className="py-3 px-3 text-right">Margin</th>
                <th className="py-3 px-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ink-faint)] text-xs">
              {items.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-12 px-6 text-center">
                    <p className="serif text-2xl text-slate-900 mb-1">No technical crew roles added yet</p>
                    <p className="sans text-xs text-slate-500 mb-4">
                      Add W-2 employees or 1099 contractors to calculate overtime, statutory burden, and labor margin.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAddLabor('1099')}
                      className="accent-btn py-2 px-4 inline-flex"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add First Crew Role</span>
                    </button>
                  </td>
                </tr>
              )}
              {items.map((item) => {
                const crew = item.crewCount || 1;
                const days = item.days || 1;
                const otHours = item.estimatedOvertimeHours || 0;
                const otMult = item.overtimeMultiplier || 1.5;

                let baseWage = 0;
                let otWage = 0;
                if (item.isDayRate) {
                  baseWage = item.baseRate * days * crew;
                  const hourlyEq = item.baseRate / (item.hoursPerDay || 10);
                  otWage = hourlyEq * otMult * otHours * days * crew;
                } else {
                  baseWage = item.baseRate * (item.hoursPerDay || 10) * days * crew;
                  otWage = item.baseRate * otMult * otHours * days * crew;
                }
                const totalWages = baseWage + otWage;

                let burden = 0;
                let burdenRateDisplay = '0%';
                if (item.type === 'w2') {
                  const bRate =
                    (item.ficaPercent || 6.2) +
                    (item.medicarePercent || 1.45) +
                    (item.futaPercent || 0.6) +
                    (item.sutaPercent || 3.5) +
                    (item.workersCompPercent || 5.5) +
                    (item.benefitsAndAdminPercent || 5.0);
                  burden = (bRate / 100) * totalWages;
                  burdenRateDisplay = `${bRate.toFixed(1)}%`;
                } else {
                  const bRate = item.contractorAdminFeePercent || 2.5;
                  burden = (bRate / 100) * totalWages;
                  burdenRateDisplay = `${bRate.toFixed(1)}%`;
                }

                const totalCost = totalWages + burden;
                const clientBilled = (item.clientBillRate || item.baseRate * 1.5) * days * crew;
                const profit = clientBilled - totalCost;
                const margin = clientBilled > 0 ? (profit / clientBilled) * 100 : 0;

                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        value={item.role}
                        onChange={(e) => handleUpdateLabor({ ...item, role: e.target.value })}
                        className="font-semibold text-slate-900 bg-transparent w-full border-b border-transparent hover:border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                      <span className="mono text-[9px] text-slate-500">
                        {item.category.toUpperCase()} • {item.isDayRate ? '10h Day Rate' : 'Hourly'}
                      </span>
                    </td>

                    {/* W-2 vs 1099 Toggle */}
                    <td className="py-3 px-2 text-center">
                      <div className="inline-flex rounded-full bg-[var(--bg)] p-0.5 border border-[var(--ink-faint)]">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLabor({
                              ...item,
                              type: 'w2',
                              ficaPercent: 6.2,
                              medicarePercent: 1.45,
                              futaPercent: 0.6,
                              sutaPercent: 3.5,
                              workersCompPercent: 5.5,
                              benefitsAndAdminPercent: 5.0,
                            })
                          }
                          className={`mono text-[9px] px-2 py-0.5 rounded-full transition ${
                            item.type === 'w2'
                              ? 'bg-emerald-600 text-white font-bold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          W-2
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLabor({
                              ...item,
                              type: '1099',
                              contractorAdminFeePercent: 2.5,
                            })
                          }
                          className={`mono text-[9px] px-2 py-0.5 rounded-full transition ${
                            item.type === '1099'
                              ? 'bg-indigo-600 text-white font-bold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          1099
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min="1"
                        value={item.crewCount}
                        onChange={(e) =>
                          handleUpdateLabor({ ...item, crewCount: parseInt(e.target.value, 10) || 1 })
                        }
                        className="mono text-xs font-bold text-center w-10 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min="1"
                        value={item.days}
                        onChange={(e) =>
                          handleUpdateLabor({ ...item, days: parseInt(e.target.value, 10) || 1 })
                        }
                        className="mono text-xs text-center w-10 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-3 text-center">
                      <input
                        type="number"
                        min="0"
                        value={item.baseRate}
                        onChange={(e) =>
                          handleUpdateLabor({ ...item, baseRate: parseFloat(e.target.value) || 0 })
                        }
                        className="mono text-xs font-bold text-center w-16 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min="0"
                        max="12"
                        value={item.estimatedOvertimeHours}
                        onChange={(e) =>
                          handleUpdateLabor({
                            ...item,
                            estimatedOvertimeHours: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="mono text-xs text-center w-10 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-3 text-right">
                      <div className="mono font-semibold text-slate-800">
                        {formatCurrency(burden)}
                      </div>
                      <span className="mono text-[9px] text-[var(--ink-muted)] block">
                        +{burdenRateDisplay}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right mono font-bold text-slate-900">
                      {formatCurrency(totalCost)}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min="0"
                        value={item.clientBillRate}
                        onChange={(e) =>
                          handleUpdateLabor({
                            ...item,
                            clientBillRate: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="mono text-xs font-bold text-right w-16 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-3 text-right">
                      <span className="mono text-[10px] font-bold text-[var(--accent)]">
                        {formatPercent(margin)}
                      </span>
                    </td>

                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => handleDeleteLabor(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
