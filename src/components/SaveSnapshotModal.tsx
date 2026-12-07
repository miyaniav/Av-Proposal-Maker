import React, { useState } from 'react';
import {
  Camera,
  X,
  Check,
  FileText,
  DollarSign,
  TrendingUp,
  Layers,
  Users,
} from 'lucide-react';
import { EventProject } from '../types/project';
import { formatCurrency, formatPercent } from '../utils/calculator';

interface SaveSnapshotModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: EventProject;
  onSave: (name: string, notes: string) => void;
}

export const SaveSnapshotModal: React.FC<SaveSnapshotModalProps> = ({
  isOpen,
  onClose,
  project,
  onSave,
}) => {
  const existingCount = project.versions?.length || 0;
  const defaultVersionNum = existingCount + 1;
  const [versionName, setVersionName] = useState(
    `v${defaultVersionNum}.0 - Proposal Revision`
  );
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!versionName.trim()) return;
    onSave(versionName.trim(), notes.trim());
    onClose();
  };

  const fin = project.financialSummary;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="luxury-card w-full max-w-lg p-8 space-y-6 shadow-2xl relative bg-white">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--ink-faint)] pb-4">
          <div>
            <div className="mono text-[10px] text-[var(--accent)] font-bold tracking-wider mb-1 flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" />
              VERSION CONTROL & ITERATIONS
            </div>
            <h3 className="serif text-2xl font-semibold text-[var(--ink)]">
              Save Proposal Snapshot
            </h3>
            <p className="sans text-xs text-[var(--ink-muted)] mt-0.5">
              Freeze the current budget, gear sourcing, and labor state into an immutable iteration.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 rounded-full transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Snapshot Summary Chips */}
        <div className="p-4 bg-[var(--bg)] border border-[var(--ink-faint)] rounded-lg grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div>
            <span className="mono text-[9px] text-[var(--ink-muted)] block">INVOICE</span>
            <span className="mono text-xs font-bold text-[var(--ink)]">
              {formatCurrency(fin.totalClientInvoice)}
            </span>
          </div>
          <div>
            <span className="mono text-[9px] text-[var(--ink-muted)] block">NET MARGIN</span>
            <span className="mono text-xs font-bold text-[var(--accent)]">
              {formatPercent(fin.netMarginPercent)}
            </span>
          </div>
          <div>
            <span className="mono text-[9px] text-[var(--ink-muted)] block">EQUIPMENT</span>
            <span className="mono text-xs font-bold text-slate-700">
              {project.equipment.length} items
            </span>
          </div>
          <div>
            <span className="mono text-[9px] text-[var(--ink-muted)] block">CREW</span>
            <span className="mono text-xs font-bold text-slate-700">
              {project.labor.reduce((a, c) => a + c.crewCount, 0)} pax
            </span>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="field-group flex flex-col gap-1.5">
            <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
              SNAPSHOT NAME / ITERATION LABEL *
            </label>
            <input
              type="text"
              required
              value={versionName}
              onChange={(e) => setVersionName(e.target.value)}
              placeholder="e.g. v2.1 - Client 15% Budget Cut or Added 2nd LED Wall"
              className="sans text-sm text-[var(--ink)] bg-[var(--bg)] rounded px-3 py-2 border border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="field-group flex flex-col gap-1.5">
            <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
              ITERATION NOTES & RATIONALE (OPTIONAL)
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe what changed in this version (e.g. Swapped moving lights from Buy to Rent, reduced rehearsal days from 2 to 1)..."
              className="sans text-xs text-[var(--ink)] bg-[var(--bg)] rounded p-3 border border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] resize-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-4 border-t border-[var(--ink-faint)] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="mono text-xs px-4 py-2 text-[var(--ink-muted)] hover:text-[var(--ink)] transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="accent-btn py-2 px-5 text-xs flex items-center gap-2"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Capture Snapshot</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
