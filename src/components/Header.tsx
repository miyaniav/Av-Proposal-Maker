import React from 'react';
import {
  Sparkles,
  Printer,
  Download,
  Upload,
  PlusCircle,
  Camera,
  History,
  LogOut,
  LogIn,
  CreditCard,
  Trash2,
} from 'lucide-react';
import { EventProject } from '../types/project';
import { Organization } from '../types/saas';
import { formatCurrency } from '../utils/calculator';

interface HeaderProps {
  project: EventProject;
  projectsList: Array<{ id: string; name: string; client: string; updatedAt: string }>;
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onNewProject: () => void;
  onDeleteProject?: () => void;
  onOpenAIAdvisor: () => void;
  onPrintPreview: () => void;
  onExportJSON: () => void;
  onImportJSON: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenSaveModal: () => void;
  onNavigateToVersions: () => void;
  isAiGenerating?: boolean;
  isSandbox?: boolean;
  organization?: Organization | null;
  userEmail?: string | null;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onNavigateToWorkspace?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  project,
  projectsList,
  activeProjectId,
  onSelectProject,
  onNewProject,
  onDeleteProject,
  onOpenAIAdvisor,
  onPrintPreview,
  onExportJSON,
  onImportJSON,
  onOpenSaveModal,
  onNavigateToVersions,
  isAiGenerating = false,
  isSandbox = false,
  organization,
  userEmail,
  onSignIn,
  onSignOut,
  onNavigateToWorkspace,
}) => {
  const versionsCount = project.versions?.length || 0;
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  React.useEffect(() => {
    setConfirmDelete(false);
  }, [activeProjectId]);

  return (
    <header className="no-print px-6 lg:px-8 py-4 border-b border-[var(--ink-faint)] flex flex-wrap items-center justify-between gap-4 bg-white/80 backdrop-blur-md sticky top-0 z-30">
      {/* Left: Project Switcher & Quick Snapshots */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 text-xs">
          <select
            value={activeProjectId}
            onChange={(e) => onSelectProject(e.target.value)}
            className="mono text-[11px] max-w-[240px] truncate bg-[var(--bg)] text-[var(--ink)] rounded px-2.5 py-1.5 border border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] cursor-pointer font-bold"
          >
            {projectsList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span className="hidden sm:inline mono text-[10px] text-[var(--ink-muted)]">
            {project.city ? `${project.city}, ${project.state}` : project.state}
          </span>
        </div>

        <button
          onClick={onNewProject}
          title="Create New Project"
          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
        </button>

        {onDeleteProject && (
          confirmDelete ? (
            <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded px-2 py-0.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  onDeleteProject();
                }}
                className="mono text-[10px] font-bold text-rose-700 hover:text-rose-900 cursor-pointer"
              >
                Delete
              </button>
              <span className="text-rose-300 text-[10px]">|</span>
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="mono text-[10px] text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              title="Delete Current Project"
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )
        )}

        {/* Version Snapshots Quick Button */}
        <div className="flex items-center gap-1 pl-2 border-l border-[var(--ink-faint)]">
          <button
            onClick={onNavigateToVersions}
            className="mono text-[11px] text-slate-700 bg-[var(--bg)] hover:bg-slate-100 px-2.5 py-1 rounded border border-[var(--ink-faint)] flex items-center gap-1.5 transition whitespace-nowrap cursor-pointer"
            title="View budget iterations and comparison"
          >
            <History className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Iterations ({versionsCount})</span>
          </button>

          <button
            onClick={onOpenSaveModal}
            className="p-1.5 text-[var(--accent)] hover:bg-indigo-50 rounded transition cursor-pointer"
            title="Capture snapshot of current budget state"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Right Actions: Financials, Plan Status & Buttons */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Quick Metric Preview */}
        <div className="hidden xl:flex items-center gap-4 text-xs pr-3 border-r border-[var(--ink-faint)] tabular-nums">
          <div className="text-right">
            <span className="mono text-[10px] text-[var(--ink-muted)] block">INVOICE</span>
            <span className="mono font-bold text-slate-900">
              {formatCurrency(project.financialSummary.totalClientInvoice)}
            </span>
          </div>
          <div className="text-right">
            <span className="mono text-[10px] text-[var(--ink-muted)] block">NET PROFIT</span>
            <span className="mono font-bold text-emerald-700">
              {formatCurrency(project.financialSummary.netProfit)}
            </span>
          </div>
        </div>

        {/* AI Advisor Button */}
        <button
          onClick={onOpenAIAdvisor}
          className="accent-btn-dark py-2 px-4 whitespace-nowrap shrink-0"
          title="Open AI Production Advisor with Gemini Thinking"
        >
          <Sparkles className={`w-3.5 h-3.5 text-amber-300 ${isAiGenerating ? 'animate-spin' : ''}`} />
          <span>AI Advisor</span>
        </button>

        {/* Print Proposal Button */}
        <button
          onClick={onPrintPreview}
          className="accent-btn py-2 px-4 whitespace-nowrap shrink-0"
          title="Print or view finalized proposal"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print Proposal</span>
        </button>

        {/* Export / Import */}
        <div className="flex items-center gap-1 pl-2 border-l border-[var(--ink-faint)]">
          <button
            onClick={onExportJSON}
            title="Export Project JSON"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>

          <label
            title="Import Project JSON"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded transition cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <input
              type="file"
              accept=".json"
              onChange={onImportJSON}
              className="hidden"
            />
          </label>
        </div>

        {/* Account / Plan Control */}
        <div className="flex items-center gap-2 pl-2 border-l border-[var(--ink-faint)]">
          {isSandbox ? (
            onSignIn && (
              <button
                onClick={onSignIn}
                className="mono text-[10px] font-bold text-[var(--accent)] hover:underline flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
            )
          ) : (
            <div className="flex items-center gap-2">
              {onNavigateToWorkspace && (
                <button
                  onClick={onNavigateToWorkspace}
                  className="hidden md:flex items-center gap-1.5 text-xs text-slate-700 hover:text-slate-950 cursor-pointer"
                  title={userEmail || 'Workspace & Plan'}
                >
                  <CreditCard className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="mono text-[10px] font-bold uppercase">
                    {organization?.planId || 'pro'}
                  </span>
                </button>
              )}
              {onSignOut && (
                <button
                  onClick={onSignOut}
                  title={`Sign out (${userEmail || ''})`}
                  className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
