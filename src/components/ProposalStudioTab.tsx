import React, { useState } from 'react';
import {
  FileText,
  Sparkles,
  Printer,
  Copy,
  Check,
  Edit3,
  Eye,
  RefreshCw,
  Award,
  Building,
  Wrench,
  Send,
  DollarSign,
  Maximize2,
  Share2,
  ExternalLink,
} from 'lucide-react';
import { EventProject, ProposalSections } from '../types/project';
import { formatCurrency } from '../utils/calculator';
import { auth } from '../lib/firebase';

interface ProposalStudioTabProps {
  project: EventProject;
  onChange: (updated: EventProject) => void;
  onPrintPreview: () => void;
  isAuthenticated?: boolean;
  onSignIn?: () => void;
  onPublishClientPortal?: () => Promise<string | null>;
  onOpenClientPortal?: (shareId: string) => void;
  onAiConsumed?: () => void;
}

export const ProposalStudioTab: React.FC<ProposalStudioTabProps> = ({
  project,
  onChange,
  onPrintPreview,
  isAuthenticated = false,
  onSignIn,
  onPublishClientPortal,
  onOpenClientPortal,
  onAiConsumed,
}) => {
  const [activeSection, setActiveSection] = useState<keyof ProposalSections>('letterOfIntent');
  const [previewMode, setPreviewMode] = useState<boolean>(true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);
  const [shareCopied, setShareCopied] = useState<boolean>(false);
  const [publishingShare, setPublishingShare] = useState<boolean>(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [modelUsedBadge, setModelUsedBadge] = useState<string | null>(null);

  const proposal = project.proposal;

  const handleUpdateSection = (sectionKey: keyof ProposalSections, content: string) => {
    onChange({
      ...project,
      proposal: {
        ...project.proposal,
        [sectionKey]: content,
      },
    });
  };

  const handlePublishPortal = async () => {
    if (!onPublishClientPortal) return;
    setPublishingShare(true);
    setGenerationError(null);
    try {
      const shareId = await onPublishClientPortal();
      if (shareId) {
        const url = `${window.location.origin}${window.location.pathname}?proposal=${shareId}`;
        await navigator.clipboard.writeText(url);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 3000);
      }
    } catch (err: any) {
      setGenerationError(err.message || 'Unable to publish client portal link.');
    } finally {
      setPublishingShare(false);
    }
  };

  const handleGenerateFullProposal = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isAuthenticated) {
      setGenerationError('Please sign in with your Google workspace account to generate AI proposals.');
      return;
    }

    setIsGenerating(true);
    setGenerationError(null);
    try {
      const idToken = await currentUser.getIdToken();
      const response = await fetch('/api/generate-proposal', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          project,
          promptInstruction: customPrompt,
        }),
      });

      const rawText = await response.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { error: rawText || 'Failed to parse proposal generation response.' };
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate proposal.');
      }

      if (data.proposalText) {
        setModelUsedBadge(data.modelUsed || 'gemini-4-argon');
        parseAndApplyGeneratedProposal(data.proposalText);
        if (onAiConsumed) {
          onAiConsumed();
        }
      }
    } catch (err: any) {
      console.error('Error generating proposal:', err);
      setGenerationError(err.message || 'Generation failed.');
    } finally {
      setIsGenerating(false);
    }
  };

  const parseAndApplyGeneratedProposal = (fullText: string) => {
    const lower = fullText.toLowerCase();
    let loi = proposal.letterOfIntent;
    let exec = proposal.executiveSummary;
    let qual = proposal.qualificationsAndReferences;
    let tech = proposal.technicalProposal;
    let concl = proposal.conclusion;

    if (lower.includes('executive summary') && lower.includes('letter of intent')) {
      const parts = fullText.split(/(?=(?:###?\s*(?:1\.|2\.|3\.|4\.|5\.|6\.)|#\s+LETTER OF INTENT|#\s+EXECUTIVE SUMMARY|#\s+INTRODUCTION|#\s+TECHNICAL PROPOSAL|#\s+CONCLUSION|#\s+APPENDIX))/i);
      for (const part of parts) {
        const pLower = part.toLowerCase();
        if (pLower.includes('letter of intent') || pLower.includes('dear ')) {
          loi = part.trim();
        } else if (pLower.includes('executive summary')) {
          exec = part.trim();
        } else if (pLower.includes('qualification') || pLower.includes('references') || pLower.includes('about ')) {
          qual = part.trim();
        } else if (pLower.includes('technical proposal') || pLower.includes('scope of work') || pLower.includes('audio engineering')) {
          tech = part.trim();
        } else if (pLower.includes('conclusion') || pLower.includes('next steps') || pLower.includes('commitments')) {
          concl = part.trim();
        }
      }

      onChange({
        ...project,
        proposal: {
          ...project.proposal,
          letterOfIntent: loi,
          executiveSummary: exec,
          qualificationsAndReferences: qual,
          technicalProposal: tech,
          conclusion: concl,
        },
      });
    } else {
      handleUpdateSection(activeSection, fullText);
    }
  };

  const handleCopyFullProposalMarkdown = () => {
    const fullDoc = `# PROPOSAL FOR LIVE AUDIO-VISUAL PRODUCTION SERVICES
Project: ${project.name}
Client: ${project.clientName} (${project.clientCompany})
Meeting Planner: ${project.meetingPlanner}
Venue: ${project.venueName}, ${project.city}, ${project.state}
Dates: ${project.startDate} to ${project.endDate}
Company: ${project.companyInfo.companyName}

==================================================
1. LETTER OF INTENT
==================================================
${proposal.letterOfIntent}

==================================================
2. EXECUTIVE SUMMARY
==================================================
${proposal.executiveSummary}

==================================================
3. COMPANY QUALIFICATIONS & REFERENCES
==================================================
${proposal.qualificationsAndReferences}

==================================================
4. TECHNICAL PROPOSAL & SCOPE OF WORK
==================================================
${proposal.technicalProposal}

==================================================
5. CONCLUSION & COMMITMENTS
==================================================
${proposal.conclusion}

==================================================
APPENDIX A: FINAL COST PROPOSAL & SCHEDULE OF CHARGES
==================================================
Gross Production Equipment Package: ${formatCurrency(project.financialSummary.equipmentClientRevenue)}
Technical Engineering & Labor: ${formatCurrency(project.financialSummary.laborClientRevenue)}
Travel, Per Diem & Trucking Logistics: ${formatCurrency(project.financialSummary.travelClientRevenue)}
--------------------------------------------------
Subtotal (Pre-Tax): ${formatCurrency(project.financialSummary.subtotalBeforeTax)}
${project.state} State & Local Sales Tax: ${formatCurrency(project.financialSummary.totalStateAndLocalTaxes)}
--------------------------------------------------
TOTAL INVESTMENT: ${formatCurrency(project.financialSummary.totalClientInvoice)}

PAYMENT SCHEDULE & TERMS:
${proposal.paymentTerms}

AUTHORIZATION & SIGNATURES:
${proposal.signatureBlock}
`;

    navigator.clipboard.writeText(fullDoc);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const sectionsList: Array<{
    id: keyof ProposalSections;
    number: string;
    title: string;
    subtitle: string;
    icon: any;
  }> = [
    {
      id: 'letterOfIntent',
      number: '01.',
      title: 'Letter of Intent (LOI)',
      subtitle: 'Formal executive cover letter addressed to client & planner',
      icon: FileText,
    },
    {
      id: 'executiveSummary',
      number: '02.',
      title: 'Executive Summary',
      subtitle: 'Vision, event scope, turnkey technology, and business impact',
      icon: Award,
    },
    {
      id: 'qualificationsAndReferences',
      number: '03.',
      title: 'Qualifications & References',
      subtitle: `${project.companyInfo.companyName} credentials & verified references`,
      icon: Building,
    },
    {
      id: 'technicalProposal',
      number: '04.',
      title: 'Technical Scope of Work',
      subtitle: 'Acoustics, 3.9mm LED wall, theatrical lighting, power & run of show',
      icon: Wrench,
    },
    {
      id: 'conclusion',
      number: '05.',
      title: 'Conclusion & Commitments',
      subtitle: 'Quality assurance, safety protocols, dedicated onsite leadership',
      icon: Send,
    },
    {
      id: 'paymentTerms',
      number: '06.',
      title: 'Appendix: Cost Schedule',
      subtitle: 'Itemized financial schedule, deposit milestones & terms',
      icon: DollarSign,
    },
    {
      id: 'signatureBlock',
      number: '07.',
      title: 'Appendix: Authorization',
      subtitle: 'Legal acceptance blocks for client, planner, and producer',
      icon: Check,
    },
  ];

  return (
    <div className="container max-w-5xl mx-auto space-y-10">
      {/* Editorial Title & Actions */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 06 / Proposal & Final Bid
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
            Proposal Studio & Executive Bid
          </h1>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => setPreviewMode(!previewMode)}
              className="accent-btn-dark py-1.5 px-3 text-xs"
            >
              {previewMode ? <Edit3 className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{previewMode ? 'Edit Mode' : 'Preview Mode'}</span>
            </button>

            <button
              onClick={handleCopyFullProposalMarkdown}
              className="accent-btn-dark py-1.5 px-3 text-xs"
            >
              {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
              <span>{copied ? 'Copied!' : 'Copy Doc'}</span>
            </button>

            {isAuthenticated && onPublishClientPortal && (
              <button
                onClick={handlePublishPortal}
                disabled={publishingShare}
                className="accent-btn-dark py-1.5 px-3 text-xs"
              >
                {shareCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Share2 className="w-3 h-3" />}
                <span>
                  {publishingShare ? 'Publishing...' : shareCopied ? 'Link Copied' : 'Share Client Portal'}
                </span>
              </button>
            )}

            <button
              onClick={onPrintPreview}
              className="accent-btn py-1.5 px-3 text-xs"
            >
              <Printer className="w-3 h-3" />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Published Client Portal Banner */}
      {project.shareId && onOpenClientPortal && (
        <div className="p-4 bg-white border border-[var(--ink-faint)] rounded-md flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span className="mono text-[10px] font-bold text-[var(--accent)] block">
              CLIENT PORTAL LINK PUBLISHED ({project.proposalStatus || 'sent'})
            </span>
            <span className="sans text-slate-600">
              Internal costs and profit margins are automatically hidden from the client view.
            </span>
          </div>
          <button
            onClick={() => onOpenClientPortal(project.shareId!)}
            className="mono text-xs font-bold text-[var(--accent)] hover:underline flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Preview Client Portal</span>
          </button>
        </div>
      )}

      {/* AI Proposal Generator Bar */}
      <div className="luxury-card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <span className="mono text-xs font-bold text-[var(--ink)] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            GEMINI HIGH THINKING PROPOSAL ENGINE
          </span>
          {modelUsedBadge && (
            <span className="mono text-[10px] text-[var(--accent)]">
              Model: {modelUsedBadge}
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Special prompt instructions (e.g. 'Emphasize our redundant Barco E2 4K screen switching and CEO teleprompters')..."
            className="flex-1 sans text-sm text-[var(--ink)] bg-[var(--bg)] rounded px-4 py-2 border border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
          />
          {!isAuthenticated && onSignIn ? (
            <button onClick={onSignIn} className="accent-btn">
              <span>Sign In to Generate</span>
            </button>
          ) : (
            <button
              onClick={handleGenerateFullProposal}
              disabled={isGenerating}
              className="accent-btn"
            >
              <Sparkles className={`w-3.5 h-3.5 text-amber-300 ${isGenerating ? 'animate-spin' : ''}`} />
              <span>{isGenerating ? 'Thinking & Generating...' : 'Generate with Gemini'}</span>
            </button>
          )}
        </div>

        {isGenerating && (
          <div className="p-3 bg-indigo-50 rounded border border-indigo-200 flex items-center gap-2.5 text-xs text-indigo-900">
            <RefreshCw className="w-4 h-4 animate-spin text-[var(--accent)] shrink-0" />
            <span className="sans">
              Gemini 4 Argon is applying <strong>High Thinking</strong>: Analyzing attendee sightlines, audio line arrays, union rules, and commission schedules to draft an executive proposal...
            </span>
          </div>
        )}

        {generationError && (
          <div className="p-3 bg-rose-50 rounded border border-rose-200 text-xs text-rose-800">
            {generationError}
          </div>
        )}
      </div>

      {/* 2-Column Document Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Navigation Sidebar */}
        <div className="space-y-1.5 lg:col-span-1">
          <span className="mono text-[10px] font-bold text-[var(--ink-muted)] block mb-2 px-1">
            SECTIONS
          </span>
          {sectionsList.map((sec) => {
            const isActive = activeSection === sec.id;
            return (
              <button
                key={sec.id}
                onClick={() => setActiveSection(sec.id)}
                className={`w-full text-left p-3 rounded transition flex items-start gap-2.5 cursor-pointer ${
                  isActive
                    ? 'bg-white border border-[var(--accent)] text-[var(--ink)] shadow-sm font-semibold'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-white/50'
                }`}
              >
                <span className="mono text-xs font-bold text-[var(--accent)] mt-0.5">
                  {sec.number}
                </span>
                <div className="overflow-hidden">
                  <span className="sans text-xs font-semibold block text-[var(--ink)] truncate">
                    {sec.title}
                  </span>
                  <span className="sans text-[10px] text-[var(--ink-muted)] block truncate mt-0.5">
                    {sec.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Document Editor / Preview */}
        <div className="lg:col-span-3 luxury-card p-8 sm:p-10 min-h-[500px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-4 mb-6">
              <div>
                <span className="mono text-[10px] text-[var(--accent)] block">
                  {sectionsList.find((s) => s.id === activeSection)?.number} SECTION
                </span>
                <h3 className="serif text-2xl font-semibold text-[var(--ink)]">
                  {sectionsList.find((s) => s.id === activeSection)?.title}
                </h3>
              </div>
              <button
                onClick={() => setPreviewMode(!previewMode)}
                className="mono text-xs text-[var(--accent)] font-bold hover:underline"
              >
                {previewMode ? 'Edit Raw Text' : 'View Formatted Preview'}
              </button>
            </div>

            {previewMode ? (
              <div className="prose max-w-none text-slate-800 text-sm leading-relaxed whitespace-pre-wrap sans">
                {proposal[activeSection] ? (
                  proposal[activeSection]
                ) : (
                  <p className="text-slate-400 italic">
                    No content drafted for this section yet. Click "Edit Raw Text" to write custom copy or use "Generate with Gemini" above.
                  </p>
                )}

                {activeSection === 'paymentTerms' && (
                  <div className="mt-8 pt-6 border-t border-[var(--ink-faint)] not-prose">
                    <h4 className="serif text-xl font-semibold text-[var(--ink)] mb-4">
                      APPENDIX A: FINAL COST SCHEDULE & INVESTMENT
                    </h4>
                    <div className="border border-[var(--ink-faint)] rounded overflow-hidden text-xs">
                      <table className="w-full text-left">
                        <thead>
                          <tr className="bg-[var(--bg)] mono font-bold text-[var(--ink-muted)] border-b border-[var(--ink-faint)]">
                            <th className="py-2.5 px-4">Production Component</th>
                            <th className="py-2.5 px-4 text-right">Investment</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--ink-faint)] mono tabular-nums">
                          <tr>
                            <td className="py-2.5 px-4 text-slate-800">Production Equipment Package</td>
                            <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                              {formatCurrency(project.financialSummary.equipmentClientRevenue)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 px-4 text-slate-800">Technical Production Crew & Engineering</td>
                            <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                              {formatCurrency(project.financialSummary.laborClientRevenue)}
                            </td>
                          </tr>
                          {project.travel.isTravelRequired && (
                            <tr>
                              <td className="py-2.5 px-4 text-slate-800">Travel, Per Diem & Trucking Logistics</td>
                              <td className="py-2.5 px-4 text-right font-bold text-slate-900">
                                {formatCurrency(project.financialSummary.travelClientRevenue)}
                              </td>
                            </tr>
                          )}
                          <tr className="bg-[var(--bg)] font-bold">
                            <td className="py-2.5 px-4 text-slate-900">Gross Subtotal (Pre-Tax)</td>
                            <td className="py-2.5 px-4 text-right text-[var(--accent)]">
                              {formatCurrency(project.financialSummary.subtotalBeforeTax)}
                            </td>
                          </tr>
                          <tr>
                            <td className="py-2.5 px-4 text-slate-600">
                              {project.state} Sales Tax ({project.financialSummary.effectiveTaxRatePercent.toFixed(2)}%)
                            </td>
                            <td className="py-2.5 px-4 text-right text-slate-800">
                              {formatCurrency(project.financialSummary.totalStateAndLocalTaxes)}
                            </td>
                          </tr>
                          <tr className="bg-slate-900 text-white font-bold text-sm">
                            <td className="py-3 px-4">TOTAL EVENT INVESTMENT</td>
                            <td className="py-3 px-4 text-right text-emerald-400">
                              {formatCurrency(project.financialSummary.totalClientInvoice)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <textarea
                value={proposal[activeSection] || ''}
                onChange={(e) => handleUpdateSection(activeSection, e.target.value)}
                rows={16}
                className="w-full bg-[var(--bg)] text-slate-900 text-sm mono p-4 rounded border border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] resize-y leading-relaxed"
                placeholder="Enter section text..."
              />
            )}
          </div>

          <div className="pt-6 border-t border-[var(--ink-faint)] flex items-center justify-between text-xs text-[var(--ink-muted)]">
            <span className="mono">Client: {project.clientName}</span>
            <button
              onClick={onPrintPreview}
              className="mono font-bold text-[var(--accent)] hover:underline flex items-center gap-1"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Full Print Document</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
