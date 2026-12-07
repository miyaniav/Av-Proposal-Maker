import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  MessageSquareWarning,
  ArrowLeft,
  Printer,
  LogIn,
  ShieldCheck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { SharedProposalDoc } from '../types/saas';
import { fetchSharedProposal, submitClientProposalDecision } from '../services/saasStore';
import { formatCurrency } from '../utils/calculator';

interface ClientProposalPortalProps {
  shareId: string;
  currentUser: User | null;
  onSignIn: () => void;
  onExitPortal: () => void;
}

export const ClientProposalPortal: React.FC<ClientProposalPortalProps> = ({
  shareId,
  currentUser,
  onSignIn,
  onExitPortal,
}) => {
  const [proposalDoc, setProposalDoc] = useState<SharedProposalDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [signatoryName, setSignatoryName] = useState(currentUser?.displayName || '');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentUser?.displayName && !signatoryName) {
      setSignatoryName(currentUser.displayName);
    }
  }, [currentUser?.displayName]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchSharedProposal(shareId)
      .then((doc) => {
        if (!active) return;
        if (!doc) {
          setError('This proposal link could not be found or has expired.');
        } else {
          setProposalDoc(doc);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load proposal.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [shareId]);

  const handleDecision = async (status: 'approved' | 'revision_requested') => {
    if (!proposalDoc) return;
    if (status === 'approved' && !signatoryName.trim()) {
      setError('Please enter your full name for formal authorization.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await submitClientProposalDecision(
        shareId,
        status,
        signatoryName.trim() || currentUser?.displayName || 'Client Stakeholder',
        feedback.trim()
      );
      setProposalDoc({
        ...proposalDoc,
        status,
        clientSignedBy: signatoryName.trim() || currentUser?.displayName || 'Client Stakeholder',
        clientFeedback: feedback.trim(),
      });
    } catch (err: any) {
      setError(err.message || 'Failed to submit proposal response.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6">
        <div className="luxury-card p-8 bg-white text-center space-y-2">
          <p className="mono text-xs text-[var(--accent)] font-bold">LOADING CLIENT PROPOSAL</p>
          <p className="sans text-sm text-slate-600">Fetching encrypted production document...</p>
        </div>
      </div>
    );
  }

  if (error || !proposalDoc) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex items-center justify-center p-6">
        <div className="luxury-card max-w-md w-full p-8 bg-white space-y-4">
          <h2 className="serif text-2xl font-semibold text-slate-950">Proposal Unavailable</h2>
          <p className="sans text-sm text-slate-600">{error || 'Proposal not found.'}</p>
          <button onClick={onExitPortal} className="accent-btn">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Studio</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] font-sans antialiased">
      {/* Top Bar */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[var(--ink-faint)] px-6 sm:px-10 py-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <button
              onClick={onExitPortal}
              className="mono text-xs text-slate-600 hover:text-slate-950 flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Studio</span>
            </button>
            <span className="text-slate-300">|</span>
            <span className="serif text-xl font-semibold text-slate-950 truncate">
              {proposalDoc.companyInfo.companyName}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="mono text-[10px] font-bold text-[var(--accent)] uppercase">
              Status: {proposalDoc.status.replace('_', ' ')}
            </span>
            <button
              onClick={() => window.print()}
              className="accent-btn-dark py-2 px-4 text-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Executive Document */}
      <main className="max-w-5xl mx-auto px-6 sm:px-10 py-12 space-y-10">
        {/* Title Banner */}
        <div className="luxury-card p-8 sm:p-12 bg-white space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[var(--ink)] pb-6">
            <div className="space-y-2">
              <p className="mono text-xs font-bold text-[var(--accent)] tracking-widest">
                Client Production Proposal & Investment Schedule
              </p>
              <h1 className="serif text-3xl sm:text-5xl font-semibold text-slate-950">
                {proposalDoc.projectName}
              </h1>
              <p className="sans text-sm text-slate-600">
                Prepared for {proposalDoc.clientName} · {proposalDoc.clientCompany}
              </p>
            </div>

            <div className="text-right tabular-nums">
              <span className="mono text-[10px] text-[var(--ink-muted)] block">
                TOTAL CLIENT INVESTMENT
              </span>
              <span className="serif text-4xl font-semibold text-[var(--accent)]">
                {formatCurrency(proposalDoc.clientPricing.totalClientInvoice)}
              </span>
              <span className="sans text-xs text-slate-500 block mt-0.5">
                {proposalDoc.venueName} · {proposalDoc.city}, {proposalDoc.state}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block">SHOW DATES</span>
              <span className="font-semibold text-slate-900">
                {proposalDoc.startDate} – {proposalDoc.endDate}
              </span>
            </div>
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block">ACTIVE SHOW DAYS</span>
              <span className="font-semibold text-slate-900 tabular-nums">{proposalDoc.showDays} Days</span>
            </div>
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block">ATTENDEES</span>
              <span className="font-semibold text-slate-900 tabular-nums">{proposalDoc.attendeeCount} Pax</span>
            </div>
            <div>
              <span className="mono text-[10px] text-[var(--ink-muted)] block">PRODUCER</span>
              <span className="font-semibold text-slate-900">{proposalDoc.companyInfo.contactName}</span>
            </div>
          </div>
        </div>

        {/* Proposal Sections */}
        {[
          { title: '01. Letter of Intent', body: proposalDoc.proposal.letterOfIntent },
          { title: '02. Executive Summary', body: proposalDoc.proposal.executiveSummary },
          { title: '03. Qualifications & References', body: proposalDoc.proposal.qualificationsAndReferences },
          { title: '04. Technical Proposal & Scope', body: proposalDoc.proposal.technicalProposal },
          { title: '05. Conclusion & Payment Terms', body: `${proposalDoc.proposal.conclusion}\n\n${proposalDoc.proposal.paymentTerms}` },
        ].map((sec, idx) => (
          <section key={idx} className="luxury-card p-8 sm:p-10 bg-white space-y-4">
            <h2 className="serif text-2xl sm:text-3xl font-semibold text-slate-950 border-b border-[var(--ink-faint)] pb-3">
              {sec.title}
            </h2>
            <div className="sans text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
              {sec.body}
            </div>
          </section>
        ))}

        {/* Appendix: Sanitized Client Investment Schedule (Zero internal cost leakage) */}
        <section className="luxury-card p-8 sm:p-10 bg-white space-y-6">
          <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-3">
            <h2 className="serif text-2xl sm:text-3xl font-semibold text-slate-950">
              Appendix A: Final Cost Proposal & Schedule
            </h2>
            <ShieldCheck className="w-5 h-5 text-[var(--accent)]" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--ink-faint)] text-[var(--ink-muted)] mono text-[10px]">
                  <th className="py-2.5 pr-4">CATEGORY</th>
                  <th className="py-2.5 pr-4">ITEM / ROLE</th>
                  <th className="py-2.5 px-3 text-right">QTY</th>
                  <th className="py-2.5 px-3 text-right">DAYS</th>
                  <th className="py-2.5 pl-3 text-right">INVESTMENT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ink-faint)]">
                {proposalDoc.lineItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="py-3 pr-4 mono text-[10px] uppercase text-[var(--accent)]">
                      {item.category.replace('_', ' ')}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-950">{item.name}</p>
                      {item.description && (
                        <p className="text-slate-500 text-[11px]">{item.description}</p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right tabular-nums">{item.quantity}</td>
                    <td className="py-3 px-3 text-right tabular-nums">{item.days}</td>
                    <td className="py-3 pl-3 text-right font-mono font-semibold text-slate-950 tabular-nums">
                      {formatCurrency(item.clientSubtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Summary */}
          <div className="pt-6 border-t-2 border-[var(--ink)] flex flex-col items-end space-y-2 text-xs tabular-nums">
            <div className="w-full max-w-xs flex justify-between">
              <span className="text-slate-600">Equipment Package Total</span>
              <span className="font-mono font-semibold">{formatCurrency(proposalDoc.clientPricing.equipmentClientRevenue)}</span>
            </div>
            <div className="w-full max-w-xs flex justify-between">
              <span className="text-slate-600">Production Crew & Engineering</span>
              <span className="font-mono font-semibold">{formatCurrency(proposalDoc.clientPricing.laborClientRevenue)}</span>
            </div>
            <div className="w-full max-w-xs flex justify-between">
              <span className="text-slate-600">Travel, Per Diem & Freight</span>
              <span className="font-mono font-semibold">{formatCurrency(proposalDoc.clientPricing.travelClientRevenue)}</span>
            </div>
            <div className="w-full max-w-xs flex justify-between pt-2 border-t border-[var(--ink-faint)]">
              <span className="text-slate-700 font-semibold">Pre-Tax Subtotal</span>
              <span className="font-mono font-bold">{formatCurrency(proposalDoc.clientPricing.subtotalBeforeTax)}</span>
            </div>
            <div className="w-full max-w-xs flex justify-between">
              <span className="text-slate-600">
                State & Local Tax ({proposalDoc.clientPricing.effectiveTaxRatePercent.toFixed(2)}%)
              </span>
              <span className="font-mono font-semibold">{formatCurrency(proposalDoc.clientPricing.totalStateAndLocalTaxes)}</span>
            </div>
            <div className="w-full max-w-xs flex justify-between pt-3 border-t border-[var(--ink)] text-base">
              <span className="serif font-bold text-slate-950">Total Client Investment</span>
              <span className="mono font-bold text-[var(--accent)]">
                {formatCurrency(proposalDoc.clientPricing.totalClientInvoice)}
              </span>
            </div>
          </div>
        </section>

        {/* Client Approval / Sign-Off Section */}
        <section className="no-print luxury-card p-8 bg-white space-y-5">
          <h2 className="serif text-2xl font-semibold text-slate-950">
            Proposal Acceptance & Review
          </h2>

          {proposalDoc.status === 'approved' ? (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded flex items-center gap-3 text-emerald-900 text-sm">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
              <div>
                <strong>Approved</strong> by <strong>{proposalDoc.clientSignedBy}</strong>. Thank you—your production dates are queued for confirmation.
              </div>
            </div>
          ) : !currentUser ? (
            <div className="p-4 bg-[var(--bg)] border border-[var(--ink-faint)] rounded flex flex-wrap items-center justify-between gap-4">
              <p className="sans text-xs text-slate-700">
                Verify your identity with Google to digitally sign off or request revisions on this proposal.
              </p>
              <button onClick={onSignIn} className="accent-btn text-xs">
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In to Approve</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                    AUTHORIZED SIGNATORY NAME
                  </label>
                  <input
                    type="text"
                    value={signatoryName}
                    onChange={(e) => setSignatoryName(e.target.value)}
                    placeholder="Full Name & Title"
                    className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2"
                  />
                </div>
                <div className="space-y-1">
                  <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                    NOTES OR REVISION REQUESTS (OPTIONAL)
                  </label>
                  <input
                    type="text"
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    placeholder="Add schedule notes or requested line item changes"
                    className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={() => handleDecision('approved')}
                  disabled={submitting}
                  className="accent-btn"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{submitting ? 'Submitting...' : 'Approve & Accept Proposal'}</span>
                </button>
                <button
                  onClick={() => handleDecision('revision_requested')}
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-full border border-slate-300 text-slate-800 mono text-xs font-bold hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                >
                  <MessageSquareWarning className="w-4 h-4 text-amber-600" />
                  <span>Request Revision</span>
                </button>
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
};
