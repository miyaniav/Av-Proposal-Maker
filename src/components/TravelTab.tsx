import React from 'react';
import {
  Truck,
  Plane,
  Fuel,
  Navigation,
} from 'lucide-react';
import { TravelLogistics, EventProject } from '../types/project';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface TravelTabProps {
  project: EventProject;
  onChange: (updated: EventProject) => void;
}

export const TravelTab: React.FC<TravelTabProps> = ({ project, onChange }) => {
  const travel = project.travel;

  const handleUpdate = (updatedTravel: Partial<TravelLogistics>) => {
    onChange({
      ...project,
      travel: {
        ...project.travel,
        ...updatedTravel,
      },
    });
  };

  const gallonsRequired =
    travel.roundTripDistanceMiles > 0 && travel.truckMpg > 0
      ? (travel.roundTripDistanceMiles / travel.truckMpg).toFixed(1)
      : '0.0';
  const estimatedFuelCost =
    parseFloat(gallonsRequired) * (travel.fuelCostPerGallon || 3.85);

  return (
    <div className="container max-w-5xl mx-auto space-y-10">
      {/* Editorial Title & Actions */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 04 / Touring & Logistics
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
            Travel, Per Diem & Trucking
          </h1>

          <div className="flex items-center gap-3 shrink-0">
            <label className="flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-full border border-[var(--ink-faint)] shadow-sm">
              <input
                type="checkbox"
                checked={travel.isTravelRequired}
                onChange={(e) => handleUpdate({ isTravelRequired: e.target.checked })}
                className="rounded text-[var(--accent)]"
              />
              <span className="mono text-xs font-bold text-[var(--ink)]">
                Out-of-State Show Active
              </span>
            </label>
          </div>
        </div>
      </div>

      {travel.isTravelRequired ? (
        <>
          {/* 4 Summary Stat Cards */}
          <div className="luxury-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center divide-x divide-[var(--ink-faint)]">
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block">CREW TRAVEL & PER DIEM</span>
              <span className="mono text-sm font-bold text-[var(--ink)]">
                {formatCurrency(project.financialSummary.travelTechnicianCost)}
              </span>
            </div>
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block">EQUIPMENT TRUCKING</span>
              <span className="mono text-sm font-bold text-[var(--ink)]">
                {formatCurrency(project.financialSummary.truckingAndLogisticsCost)}
              </span>
            </div>
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block">CLIENT BILLED (+{travel.clientTravelMarkupPercent}%)</span>
              <span className="mono text-sm font-bold text-[var(--accent)]">
                {formatCurrency(project.financialSummary.travelClientRevenue)}
              </span>
            </div>
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block">TRAVEL NET PROFIT</span>
              <span className="mono text-sm font-bold text-emerald-700">
                {formatCurrency(project.financialSummary.travelGrossProfit)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* TECHNICIAN TRAVEL & PER DIEM */}
            <div className="luxury-card p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-4">
                <h3 className="serif text-2xl font-semibold text-[var(--ink)]">
                  Technician Travel & Per Diem
                </h3>
                <span className="mono text-base font-bold text-[var(--accent)]">
                  {formatCurrency(project.financialSummary.travelTechnicianCost)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-6 text-xs">
                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">TRAVELING CREW</label>
                  <input
                    type="number"
                    min="1"
                    value={travel.travelingCrewCount}
                    onChange={(e) => handleUpdate({ travelingCrewCount: parseInt(e.target.value, 10) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">TRAVEL DAYS / TECH</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.travelDays}
                    onChange={(e) => handleUpdate({ travelDays: parseInt(e.target.value, 10) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">TRAVEL PAY ($/DAY)</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.travelDayPayRate}
                    onChange={(e) => handleUpdate({ travelDayPayRate: parseFloat(e.target.value) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">PER DIEM ($/DAY)</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.perDiemRatePerDay}
                    onChange={(e) => handleUpdate({ perDiemRatePerDay: parseFloat(e.target.value) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">PER DIEM DAYS TOTAL</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.perDiemDays}
                    onChange={(e) => handleUpdate({ perDiemDays: parseInt(e.target.value, 10) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">AIRFARE PER TECH ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.flightsCostPerTech}
                    onChange={(e) => handleUpdate({ flightsCostPerTech: parseFloat(e.target.value) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">HOTEL ROOMS</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.hotelRoomsCount}
                    onChange={(e) => handleUpdate({ hotelRoomsCount: parseInt(e.target.value, 10) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">HOTEL NIGHTS</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.hotelNightsCount}
                    onChange={(e) => handleUpdate({ hotelNightsCount: parseInt(e.target.value, 10) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">ROOM RATE ($/NIGHT)</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.hotelNightlyRate}
                    onChange={(e) => handleUpdate({ hotelNightlyRate: parseFloat(e.target.value) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>

                <div className="field-group flex flex-col gap-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">GROUND TRANSFERS ($)</label>
                  <input
                    type="number"
                    min="0"
                    value={travel.groundTransfersAndRideshare}
                    onChange={(e) => handleUpdate({ groundTransfersAndRideshare: parseFloat(e.target.value) || 0 })}
                    className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>
            </div>

            {/* EQUIPMENT TRUCKING & TRANSPORTATION */}
            <div className="luxury-card p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-4">
                <h3 className="serif text-2xl font-semibold text-[var(--ink)]">
                  Equipment Trucking & Freight
                </h3>
                <span className="mono text-base font-bold text-[var(--accent)]">
                  {formatCurrency(project.financialSummary.truckingAndLogisticsCost)}
                </span>
              </div>

              <div className="space-y-4 text-xs">
                <div>
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)] block mb-1">
                    PRODUCTION TRUCK TYPE
                  </label>
                  <select
                    value={travel.truckType}
                    onChange={(e) => handleUpdate({ truckType: e.target.value as any })}
                    className="mono text-xs w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded p-2 focus:outline-none"
                  >
                    <option value="none">No Truck / Local Courier Only</option>
                    <option value="16ft_box">16ft Box Truck (Ramp)</option>
                    <option value="24_26ft_liftgate">
                      24/26ft Box Truck w/ Hydraulic Liftgate (Recommended)
                    </option>
                    <option value="53ft_semi">53ft Dedicated Tractor Trailer / Semi</option>
                    <option value="personal_vehicle">Company Cargo Sprinter Van</option>
                    <option value="courier">Third-Party Freight</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="field-group flex flex-col gap-1">
                    <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">TRUCK RENTAL ($/DAY)</label>
                    <input
                      type="number"
                      min="0"
                      value={travel.truckRentalDailyRate}
                      onChange={(e) => handleUpdate({ truckRentalDailyRate: parseFloat(e.target.value) || 0 })}
                      className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div className="field-group flex flex-col gap-1">
                    <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">RENTAL DAYS</label>
                    <input
                      type="number"
                      min="0"
                      value={travel.truckRentalDays}
                      onChange={(e) => handleUpdate({ truckRentalDays: parseInt(e.target.value, 10) || 0 })}
                      className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div className="field-group flex flex-col gap-1">
                    <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">DISTANCE (MILES RT)</label>
                    <input
                      type="number"
                      min="0"
                      value={travel.roundTripDistanceMiles}
                      onChange={(e) => handleUpdate({ roundTripDistanceMiles: parseFloat(e.target.value) || 0 })}
                      className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div className="field-group flex flex-col gap-1">
                    <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">MILEAGE FEE ($/MI)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      value={travel.mileageRate}
                      onChange={(e) => handleUpdate({ mileageRate: parseFloat(e.target.value) || 0 })}
                      className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div className="field-group flex flex-col gap-1">
                    <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">AVG TRUCK MPG</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      value={travel.truckMpg}
                      onChange={(e) => handleUpdate({ truckMpg: parseFloat(e.target.value) || 8.5 })}
                      className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div className="field-group flex flex-col gap-1">
                    <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">FUEL PRICE ($/GAL)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0"
                      value={travel.fuelCostPerGallon}
                      onChange={(e) => handleUpdate({ fuelCostPerGallon: parseFloat(e.target.value) || 3.85 })}
                      className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div className="field-group flex flex-col gap-1">
                    <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">TOLLS & PERMITS ($)</label>
                    <input
                      type="number"
                      min="0"
                      value={travel.tollsAndPermits}
                      onChange={(e) => handleUpdate({ tollsAndPermits: parseFloat(e.target.value) || 0 })}
                      className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>

                  <div className="field-group flex flex-col gap-1">
                    <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">DRIVER PAY ($/DAY)</label>
                    <input
                      type="number"
                      min="0"
                      value={travel.driverDayRate}
                      onChange={(e) => handleUpdate({ driverDayRate: parseFloat(e.target.value) || 0 })}
                      className="mono text-sm font-bold text-[var(--ink)] bg-transparent py-1 border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                </div>

                <div className="p-3 bg-[var(--bg)] border border-[var(--ink-faint)] rounded flex justify-between items-center text-xs">
                  <span className="mono text-[11px] text-[var(--ink-muted)]">
                    FUEL ESTIMATE ({travel.roundTripDistanceMiles} mi @ {travel.truckMpg} MPG):
                  </span>
                  <span className="mono font-bold text-[var(--ink)]">
                    {gallonsRequired} gal ({formatCurrency(estimatedFuelCost)})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="luxury-card p-12 text-center space-y-2">
          <Truck className="w-8 h-8 text-[var(--ink-muted)] mx-auto" />
          <h3 className="serif text-xl font-semibold text-[var(--ink)]">
            Local Production Mode
          </h3>
          <p className="sans text-xs text-[var(--ink-muted)] max-w-md mx-auto">
            Out-of-state travel, GSA per diem, and equipment trucking are currently disabled. Toggle the checkbox above if this show requires travel or freight logistics.
          </p>
        </div>
      )}
    </div>
  );
};
