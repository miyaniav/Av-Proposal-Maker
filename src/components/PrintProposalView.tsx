import React from 'react';
import {
  Printer,
  X,
  CheckCircle,
} from 'lucide-react';
import { EventProject } from '../types/project';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface PrintProposalViewProps {
  project: EventProject;
  onClose: () => void;
}

export const PrintProposalView: React.FC<PrintProposalViewProps> = ({
  project,
  onClose,
}) => {
  const handlePrint = () => {
    window.print();
  };

  const p = project;
  const fin = project.financialSummary;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm">
      {/* Top Floating Control Bar */}
      <div className="no-print sticky top-0 z-50 bg-white/95 border-b border-[var(--ink-faint)] px-8 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[var(--accent)] flex items-center justify-center text-white mono font-bold text-xs">
            AV
          </div>
          <div>
            <h2 className="mono text-xs font-bold text-slate-900 tracking-wider">
              {p.name}
            </h2>
            <p className="sans text-[11px] text-[var(--ink-muted)]">
              Executive Proposal Presentation (Letter Portrait PDF Ready)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handlePrint}
            className="accent-btn py-1.5 px-4 text-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save PDF</span>
          </button>

          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-full transition"
            title="Close presentation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Proposal Document Body (Printable Paper Style) */}
      <div className="max-w-4xl mx-auto my-8 bg-white text-slate-900 shadow-2xl rounded p-8 sm:p-14 font-sans leading-relaxed border border-[var(--ink-faint)]">
        {/* Cover Header */}
        <div className="border-b-2 border-[var(--ink)] pb-8 mb-10 flex flex-col sm:flex-row justify-between items-start gap-6">
          <div>
            <span className="mono text-[10px] font-bold text-[var(--accent)] tracking-widest block mb-2">
              TECHNICAL PRODUCTION PROPOSAL
            </span>
            <h1 className="serif text-4xl sm:text-5xl font-medium text-slate-950 tracking-tight">
              {p.name}
            </h1>
            <p className="serif text-base italic text-[var(--ink-muted)] mt-1">
              Turnkey Live Event Audio-Visual Engineering & Staging Solutions
            </p>
          </div>

          <div className="text-left sm:text-right text-xs text-slate-600 space-y-1">
            <div className="serif text-2xl font-semibold text-slate-950">
              {p.companyInfo.companyName || 'Production Provider'}
            </div>
            {p.companyInfo.address && <div className="sans">{p.companyInfo.address}</div>}
            {(p.companyInfo.contactEmail || p.companyInfo.contactPhone) && (
              <div className="mono text-[11px] text-[var(--ink-muted)]">
                {[p.companyInfo.contactEmail, p.companyInfo.contactPhone].filter(Boolean).join(' • ')}
              </div>
            )}
            {p.companyInfo.website && (
              <div className="mono text-[11px] text-[var(--accent)] font-bold">{p.companyInfo.website}</div>
            )}
            <div className="pt-2 mono text-[10px] text-slate-400">
              Proposal Ref: #{p.id.toUpperCase()} • {new Date().toLocaleDateString()}
            </div>
          </div>
        </div>

        {/* Project Metadata Ribbon */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-[var(--bg)] border border-[var(--ink-faint)] rounded text-xs mb-10">
          <div>
            <span className="mono text-[9px] font-bold text-[var(--ink-muted)] block">CLIENT</span>
            <span className="font-bold text-slate-900">{p.clientName}</span>
            <span className="text-slate-600 block text-[11px]">{p.clientCompany}</span>
          </div>

          <div>
            <span className="mono text-[9px] font-bold text-[var(--ink-muted)] block">MEETING PLANNER</span>
            <span className="font-bold text-slate-900">{p.meetingPlanner || 'Direct Client'}</span>
          </div>

          <div>
            <span className="mono text-[9px] font-bold text-[var(--ink-muted)] block">VENUE & LOCATION</span>
            <span className="font-bold text-slate-900">{p.venueName}</span>
            <span className="text-slate-600 block text-[11px]">{p.city}, {p.state}</span>
          </div>

          <div>
            <span className="mono text-[9px] font-bold text-[var(--ink-muted)] block">SCHEDULE</span>
            <span className="font-bold text-slate-900">{p.startDate} to {p.endDate}</span>
            <span className="text-slate-600 block text-[11px]">{p.showDays} Show Days ({p.attendeeCount} Pax)</span>
          </div>
        </div>

        {/* SECTION 1: LETTER OF INTENT */}
        <div className="mb-12 page-break-avoid">
          <h2 className="serif text-2xl font-semibold text-slate-950 pb-2 mb-4 border-b border-[var(--ink-faint)]">
            1. Letter of Intent (LOI)
          </h2>
          <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed sans">
            {p.proposal.letterOfIntent}
          </div>
        </div>

        {/* SECTION 2: EXECUTIVE SUMMARY */}
        <div className="mb-12 page-break-avoid">
          <h2 className="serif text-2xl font-semibold text-slate-950 pb-2 mb-4 border-b border-[var(--ink-faint)]">
            2. Executive Summary
          </h2>
          <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed sans">
            {p.proposal.executiveSummary}
          </div>
        </div>

        {/* SECTION 3: QUALIFICATIONS & REFERENCES */}
        <div className="mb-12 page-break-avoid">
          <h2 className="serif text-2xl font-semibold text-slate-950 pb-2 mb-4 border-b border-[var(--ink-faint)]">
            3. Company Qualifications & Verified References
          </h2>
          <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed mb-6 sans">
            {p.proposal.qualificationsAndReferences}
          </div>

          {p.companyInfo.certifications?.length > 0 && (
            <div className="p-4 bg-[var(--bg)] rounded border border-[var(--ink-faint)]">
              <span className="mono text-[10px] font-bold text-[var(--ink-muted)] block mb-2">
                INDUSTRY CERTIFICATIONS & SAFETY STANDARDS:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                {p.companyInfo.certifications.map((c, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <CheckCircle className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                    <span>{c}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* SECTION 4: TECHNICAL PROPOSAL */}
        <div className="mb-12 page-break">
          <h2 className="serif text-2xl font-semibold text-slate-950 pb-2 mb-4 border-b border-[var(--ink-faint)]">
            4. Technical Proposal & Detailed Scope of Work
          </h2>
          <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed sans">
            {p.proposal.technicalProposal}
          </div>
        </div>

        {/* SECTION 5: CONCLUSION */}
        <div className="mb-12 page-break-avoid">
          <h2 className="serif text-2xl font-semibold text-slate-950 pb-2 mb-4 border-b border-[var(--ink-faint)]">
            5. Production Guarantees & Conclusion
          </h2>
          <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed sans">
            {p.proposal.conclusion}
          </div>
        </div>

        {/* APPENDIX A: FINAL COST PROPOSAL */}
        <div className="page-break pt-4">
          <div className="flex items-center justify-between pb-3 mb-6 border-b-2 border-slate-950">
            <div>
              <span className="mono text-[10px] font-bold text-[var(--accent)] block">
                OFFICIAL FINANCIAL SCHEDULE
              </span>
              <h2 className="serif text-2xl font-semibold text-slate-950">
                Appendix A: Final Cost Proposal & Terms
              </h2>
            </div>
            <div className="text-right">
              <span className="mono text-[10px] text-[var(--ink-muted)]">TOTAL INVESTMENT</span>
              <div className="serif text-3xl font-semibold text-[var(--accent)]">
                {formatCurrency(fin.totalClientInvoice)}
              </div>
            </div>
          </div>

          {/* Component Summary Table */}
          <div className="border border-[var(--ink-faint)] rounded overflow-hidden mb-8 text-xs">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-[var(--bg)] mono font-bold text-[var(--ink-muted)] border-b border-[var(--ink-faint)]">
                  <th className="py-3 px-4">Production Component</th>
                  <th className="py-3 px-4 text-center">Coverage / Days</th>
                  <th className="py-3 px-4 text-right">Investment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ink-faint)]">
                <tr>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">Audio, Video, Lighting & Rigging Package</div>
                    <div className="text-slate-500 text-[11px]">
                      {p.equipment.length} line items across sound reinforcement, high-res LED wall, theatrical wash & power
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center mono">{p.showDays} Show Days</td>
                  <td className="py-3 px-4 text-right mono font-bold text-slate-900">
                    {formatCurrency(fin.equipmentClientRevenue)}
                  </td>
                </tr>

                <tr>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">Technical Production Crew & Engineering</div>
                    <div className="text-slate-500 text-[11px]">
                      {p.labor.length} technical roles across audio, video, lighting, staging & direction
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center mono">{p.showDays + p.loadInDays} Production Days</td>
                  <td className="py-3 px-4 text-right mono font-bold text-slate-900">
                    {formatCurrency(fin.laborClientRevenue)}
                  </td>
                </tr>

                {p.travel.isTravelRequired && (
                  <tr>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">Travel, Per Diem & Equipment Trucking Logistics</div>
                      <div className="text-slate-500 text-[11px]">
                        {p.travel.travelingCrewCount} traveling crew, GSA per diem, hotel nights, and {p.travel.roundTripDistanceMiles} mi equipment trucking
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center mono">Out-of-State</td>
                    <td className="py-3 px-4 text-right mono font-bold text-slate-900">
                      {formatCurrency(fin.travelClientRevenue)}
                    </td>
                  </tr>
                )}

                <tr className="bg-[var(--bg)] font-bold">
                  <td className="py-3 px-4 text-slate-900">Gross Production Subtotal (Pre-Tax)</td>
                  <td className="py-3 px-4 text-center">-</td>
                  <td className="py-3 px-4 text-right mono text-[var(--accent)]">
                    {formatCurrency(fin.subtotalBeforeTax)}
                  </td>
                </tr>

                <tr>
                  <td className="py-3 px-4 text-slate-700">
                    Applicable {p.state} State & Local Sales Tax ({fin.effectiveTaxRatePercent.toFixed(2)}%)
                  </td>
                  <td className="py-3 px-4 text-center text-slate-500 mono">
                    Base: {formatCurrency(fin.taxableSubtotal)}
                  </td>
                  <td className="py-3 px-4 text-right mono font-bold text-slate-800">
                    {formatCurrency(fin.totalStateAndLocalTaxes)}
                  </td>
                </tr>

                <tr className="bg-slate-900 text-white font-bold text-sm">
                  <td className="py-3.5 px-4">TOTAL CONTRACT INVESTMENT</td>
                  <td className="py-3.5 px-4 text-center font-normal text-xs text-slate-300">All-Inclusive</td>
                  <td className="py-3.5 px-4 text-right mono text-base text-emerald-400">
                    {formatCurrency(fin.totalClientInvoice)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Payment Terms */}
          <div className="mb-10 text-xs text-slate-700 page-break-avoid">
            <h3 className="serif text-lg font-semibold text-slate-950 mb-2">
              Payment Schedule & Production Policy
            </h3>
            <div className="whitespace-pre-wrap leading-relaxed bg-[var(--bg)] p-4 rounded border border-[var(--ink-faint)] sans">
              {p.proposal.paymentTerms}
            </div>
          </div>

          {/* Authorization & Signatures */}
          <div className="page-break-avoid">
            <h3 className="serif text-lg font-semibold text-slate-950 mb-3 pb-1 border-b border-[var(--ink-faint)]">
              Contract Acceptance & Authorization
            </h3>
            <div className="whitespace-pre-wrap text-xs text-slate-800 leading-relaxed mono bg-[var(--bg)] p-5 rounded border border-[var(--ink-faint)]">
              {p.proposal.signatureBlock}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
