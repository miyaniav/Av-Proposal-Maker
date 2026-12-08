import React, { useState, useMemo } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Filter,
  Users,
  Layers,
  AlertTriangle,
  Clock,
  Sparkles,
  MapPin,
  Building,
  CheckCircle2,
  Info,
  DollarSign,
  Maximize2,
  X,
  Plus,
} from 'lucide-react';
import { EventProject, EquipmentItem, LaborItem, SourcingType } from '../types/project';
import { formatCurrency } from '../utils/calculator';

interface ResourceCalendarTabProps {
  projects: EventProject[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onOpenAdvisor?: (query: string) => void;
}

interface TimelineAssignment {
  projectId: string;
  projectName: string;
  venueName: string;
  city: string;
  state: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  resourceName: string;
  resourceCategory: string;
  resourceType: 'equipment' | 'personnel';
  sourcingOrType?: string; // 'rent' | 'buy' | 'inventory' | 'w2' | '1099'
  quantityOrCrew: number;
  rate: number;
}

export const ResourceCalendarTab: React.FC<ResourceCalendarTabProps> = ({
  projects,
  activeProjectId,
  onSelectProject,
  onOpenAdvisor,
}) => {
  // Default calendar view to the active project's start month or current month
  const initialDate = (() => {
    const active = projects.find((p) => p.id === activeProjectId) || projects.find((p) => p.startDate);
    if (active?.startDate) {
      const [y, m] = active.startDate.split('-').map(Number);
      if (y && m) return { year: y, month: m - 1 };
    }
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  })();

  const [currentYear, setCurrentYear] = useState<number>(initialDate.year);
  const [currentMonth, setCurrentMonth] = useState<number>(initialDate.month);

  // Filters
  const [resourceFilter, setResourceFilter] = useState<'all' | 'personnel' | 'equipment'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [showConflictsOnly, setShowConflictsOnly] = useState<boolean>(false);

  // Selected item modal flyout
  const [selectedAssignment, setSelectedAssignment] = useState<TimelineAssignment | null>(null);

  // Helper date utilities
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const monthName = new Date(currentYear, currentMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const handleJumpToEvents = () => {
    const target = projects.find((p) => p.id === activeProjectId && p.startDate) || projects.find((p) => p.startDate);
    if (target?.startDate) {
      const [y, m] = target.startDate.split('-').map(Number);
      if (y && m) {
        setCurrentYear(y);
        setCurrentMonth(m - 1);
        return;
      }
    }
    const now = new Date();
    setCurrentYear(now.getFullYear());
    setCurrentMonth(now.getMonth());
  };

  // Compile all assignments from all projects
  const { allAssignments, uniqueEquipment, uniquePersonnel, conflictMap } = useMemo(() => {
    const assignments: TimelineAssignment[] = [];
    const eqSet = new Map<string, { name: string; category: string; sourcing: string; defaultQty: number }>();
    const laborSet = new Map<string, { role: string; category: string; type: string; defaultCrew: number }>();

    // Mapping to track date overlaps: key: resourceName + "::" + dateString -> count of projects
    const resourceDateCommitments: Record<string, Array<{ projectId: string; projectName: string }>> = {};

    for (const proj of projects) {
      if (projectFilter !== 'all' && proj.id !== projectFilter) continue;

      const pStart = proj.startDate;
      const pEnd = proj.endDate;
      if (!pStart || !pEnd) continue;

      // Equipment
      for (const eq of proj.equipment) {
        assignments.push({
          projectId: proj.id,
          projectName: proj.name,
          venueName: proj.venueName,
          city: proj.city,
          state: proj.state,
          startDate: pStart,
          endDate: pEnd,
          resourceName: eq.name,
          resourceCategory: eq.category,
          resourceType: 'equipment',
          sourcingOrType: eq.sourcing,
          quantityOrCrew: eq.quantity || 1,
          rate: eq.clientDailyRate,
        });

        if (!eqSet.has(eq.name)) {
          eqSet.set(eq.name, {
            name: eq.name,
            category: eq.category,
            sourcing: eq.sourcing,
            defaultQty: eq.quantity,
          });
        }

        // Check date overlap for owned inventory
        if (eq.sourcing === 'inventory') {
          const s = new Date(pStart);
          const e = new Date(pEnd);
          for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
            const dateKey = `${eq.name}::${d.toISOString().slice(0, 10)}`;
            if (!resourceDateCommitments[dateKey]) {
              resourceDateCommitments[dateKey] = [];
            }
            resourceDateCommitments[dateKey].push({ projectId: proj.id, projectName: proj.name });
          }
        }
      }

      // Personnel
      for (const lab of proj.labor) {
        assignments.push({
          projectId: proj.id,
          projectName: proj.name,
          venueName: proj.venueName,
          city: proj.city,
          state: proj.state,
          startDate: pStart,
          endDate: pEnd,
          resourceName: lab.role,
          resourceCategory: lab.category,
          resourceType: 'personnel',
          sourcingOrType: lab.type,
          quantityOrCrew: lab.crewCount || 1,
          rate: lab.baseRate,
        });

        if (!laborSet.has(lab.role)) {
          laborSet.set(lab.role, {
            role: lab.role,
            category: lab.category,
            type: lab.type,
            defaultCrew: lab.crewCount,
          });
        }

        // Check date overlap for lead roles (Technical Director, Lead Audio A1, Lead Video V1)
        if (lab.role.includes('Technical Director') || lab.role.includes('Lead') || lab.type === 'w2') {
          const s = new Date(pStart);
          const e = new Date(pEnd);
          for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
            const dateKey = `${lab.role}::${d.toISOString().slice(0, 10)}`;
            if (!resourceDateCommitments[dateKey]) {
              resourceDateCommitments[dateKey] = [];
            }
            resourceDateCommitments[dateKey].push({ projectId: proj.id, projectName: proj.name });
          }
        }
      }
    }

    // Identify conflicts (where > 1 project is booked on same date)
    const conflicts: Record<string, string[]> = {};
    for (const [key, projs] of Object.entries(resourceDateCommitments)) {
      if (projs.length > 1) {
        const [resourceName, dateStr] = key.split('::');
        if (!conflicts[resourceName]) {
          conflicts[resourceName] = [];
        }
        conflicts[resourceName].push(dateStr);
      }
    }

    return {
      allAssignments: assignments,
      uniqueEquipment: Array.from(eqSet.values()),
      uniquePersonnel: Array.from(laborSet.values()),
      conflictMap: conflicts,
    };
  }, [projects, projectFilter]);

  // Conflict count
  const conflictResourceNames = Object.keys(conflictMap);
  const totalConflicts = conflictResourceNames.length;

  // Filter resources based on user selection
  const filteredEquipment = uniqueEquipment.filter((eq) => {
    if (resourceFilter === 'personnel') return false;
    if (categoryFilter !== 'all' && eq.category !== categoryFilter) return false;
    if (showConflictsOnly && !conflictMap[eq.name]) return false;
    return true;
  });

  const filteredPersonnel = uniquePersonnel.filter((lab) => {
    if (resourceFilter === 'equipment') return false;
    if (categoryFilter !== 'all' && lab.category !== categoryFilter) return false;
    if (showConflictsOnly && !conflictMap[lab.role]) return false;
    return true;
  });

  // Calculate day position percentages (1 to daysInMonth)
  const getTimelineBarStyles = (startDate: string, endDate: string) => {
    const start = new Date(startDate);
    const end = new Date(endDate);

    const monthStart = new Date(currentYear, currentMonth, 1);
    const monthEnd = new Date(currentYear, currentMonth, daysInMonth);

    // If assignment is completely outside this month
    if (end < monthStart || start > monthEnd) {
      return null;
    }

    // Clamp to current month boundaries
    const visibleStart = start < monthStart ? 1 : start.getDate();
    const visibleEnd = end > monthEnd ? daysInMonth : end.getDate();

    const leftPercent = ((visibleStart - 1) / daysInMonth) * 100;
    const widthPercent = ((visibleEnd - visibleStart + 1) / daysInMonth) * 100;

    return {
      left: `${leftPercent}%`,
      width: `${Math.max(widthPercent, 3)}%`,
    };
  };

  // Dynamic color generator for projects
  const getProjectColor = (projId: string) => {
    const palette = [
      { bg: 'bg-indigo-600', border: 'border-indigo-700', text: 'text-white' },
      { bg: 'bg-amber-600', border: 'border-amber-700', text: 'text-white' },
      { bg: 'bg-emerald-600', border: 'border-emerald-700', text: 'text-white' },
      { bg: 'bg-blue-600', border: 'border-blue-700', text: 'text-white' },
      { bg: 'bg-rose-600', border: 'border-rose-700', text: 'text-white' },
      { bg: 'bg-slate-700', border: 'border-slate-800', text: 'text-white' },
    ];
    const idx = Math.max(0, projects.findIndex((p) => p.id === projId));
    return palette[idx % palette.length];
  };

  const handleAskScheduleAdvisor = () => {
    if (!onOpenAdvisor) return;
    const conflictDetails = conflictResourceNames
      .map(
        (name) =>
          `- Resource: "${name}" has overlapping dates on ${conflictMap[name].join(', ')}`
      )
      .join('\n');

    const prompt = `Review our master cross-project resource schedule for ${monthName}.
We currently have ${projects.length} events:
${projects.map((p) => `* ${p.name} in ${p.city || 'TBD'}, ${p.state} from ${p.startDate} to ${p.endDate} (${p.attendeeCount} pax)`).join('\n')}

Identified Scheduling Conflicts & Over-Allocations:
${conflictDetails || 'No direct conflicts detected, but assess fleet capacity and technician turnaround times.'}

Please recommend an optimal dispatch strategy:
1. Sourcing resolution: Which show should sub-rent gear vs use owned inventory to maximize company profit?
2. Personnel logistics: How should lead technicians be routed between cities to minimize travel fatigue and overtime burden?
3. Turnaround buffer: Minimum warehouse prep window needed between strikes.`;

    onOpenAdvisor(prompt);
  };

  // Generate days array for table header
  const today = new Date();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => {
    const dayNum = i + 1;
    const dateObj = new Date(currentYear, currentMonth, dayNum);
    const dayOfWeek = dateObj.toLocaleDateString('en-US', { weekday: 'narrow' });
    const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;
    const isCurrentDate =
      currentYear === today.getFullYear() &&
      currentMonth === today.getMonth() &&
      dayNum === today.getDate();

    return { dayNum, dayOfWeek, isWeekend, isCurrentDate };
  });

  return (
    <div className="container max-w-7xl mx-auto space-y-8">
      {/* Editorial Title & Navigation */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 08 / Master Schedule & Fleet Logistics
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
              Cross-Project Resource Calendar
            </h1>
            <p className="sans text-xs text-[var(--ink-muted)] mt-1">
              Timeline visualization of technical equipment and personnel commitments across all production projects.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onOpenAdvisor && (
              <button
                onClick={handleAskScheduleAdvisor}
                className="accent-btn-dark py-1.5 px-3 text-xs flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>AI Schedule Optimizer</span>
              </button>
            )}

            <button
              onClick={handleJumpToEvents}
              className="accent-btn py-1.5 px-3 text-xs"
            >
              <CalendarIcon className="w-3 h-3" />
              <span>Jump to Shows</span>
            </button>
          </div>
        </div>
      </div>

      {/* Conflict Warning Alert Banner (if any) */}
      {totalConflicts > 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-lg flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="mono text-xs font-bold text-amber-900 tracking-wide block">
                {totalConflicts} SCHEDULING CONFLICT{totalConflicts > 1 ? 'S' : ''} DETECTED ACROSS OVERLAPPING SHOWS
              </span>
              <p className="sans text-xs text-amber-800 leading-relaxed">
                The following resources are double-booked on concurrent dates:{' '}
                <strong>{conflictResourceNames.join(', ')}</strong>. Consider sub-renting a second rig or assigning alternate crew.
              </p>
            </div>
          </div>

          <button
            onClick={() => setShowConflictsOnly(!showConflictsOnly)}
            className="mono text-[10px] font-bold text-amber-900 bg-amber-200/70 hover:bg-amber-200 px-3 py-1 rounded transition shrink-0"
          >
            {showConflictsOnly ? 'Show All Resources' : 'Filter to Conflicts'}
          </button>
        </div>
      )}

      {/* Month Selector & Filter Controls Bar */}
      <div className="luxury-card p-4 flex flex-wrap items-center justify-between gap-4 bg-white">
        {/* Month Navigation */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevMonth}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="serif text-xl font-semibold text-slate-950 min-w-[160px] text-center">
            {monthName}
          </span>
          <button
            onClick={handleNextMonth}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100 transition"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {/* Resource Type */}
          <div className="flex items-center rounded-full bg-[var(--bg)] p-0.5 border border-[var(--ink-faint)]">
            <button
              onClick={() => setResourceFilter('all')}
              className={`mono text-[10px] px-3 py-1 rounded-full transition ${
                resourceFilter === 'all'
                  ? 'bg-[var(--ink)] text-white font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              All Resources
            </button>
            <button
              onClick={() => setResourceFilter('personnel')}
              className={`mono text-[10px] px-3 py-1 rounded-full transition ${
                resourceFilter === 'personnel'
                  ? 'bg-[var(--accent)] text-white font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              Crew Only
            </button>
            <button
              onClick={() => setResourceFilter('equipment')}
              className={`mono text-[10px] px-3 py-1 rounded-full transition ${
                resourceFilter === 'equipment'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              Gear Only
            </button>
          </div>

          {/* Project Filter */}
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="mono text-[10px] bg-[var(--bg)] border border-[var(--ink-faint)] rounded py-1 px-2.5 focus:outline-none cursor-pointer"
          >
            <option value="all">All Projects ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Conflict Toggle */}
          <label className="flex items-center gap-1.5 cursor-pointer bg-[var(--bg)] border border-[var(--ink-faint)] px-2.5 py-1 rounded-full">
            <input
              type="checkbox"
              checked={showConflictsOnly}
              onChange={(e) => setShowConflictsOnly(e.target.checked)}
              className="rounded text-[var(--accent)] text-xs"
            />
            <span className="mono text-[10px] text-[var(--ink)]">Conflicts Only</span>
          </label>
        </div>
      </div>

      {/* Projects Overview Timeline Ribbon */}
      <div className="luxury-card p-5 bg-white space-y-3">
        <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-2">
          <span className="mono text-[10px] font-bold text-[var(--ink-muted)] tracking-wider">
            PROJECT OVERVIEW TIMELINE ({projects.length} EVENTS)
          </span>
          <span className="mono text-[10px] text-[var(--ink-muted)]">
            Click any project to switch active quote
          </span>
        </div>

        {/* Project Master Track */}
        <div className="space-y-2">
          {projects.map((p) => {
            const styles = getTimelineBarStyles(p.startDate, p.endDate);
            const color = getProjectColor(p.id);
            const isSelected = p.id === activeProjectId;

            return (
              <div key={p.id} className="relative h-8 flex items-center bg-slate-50 rounded border border-slate-200">
                {styles ? (
                  <div
                    onClick={() => onSelectProject(p.id)}
                    style={styles}
                    className={`absolute h-7 ${color.bg} ${color.border} text-white rounded px-2.5 flex items-center justify-between cursor-pointer shadow-sm hover:brightness-110 transition overflow-hidden text-xs ${
                      isSelected ? 'ring-2 ring-indigo-400' : ''
                    }`}
                    title={`${p.name} (${p.city}, ${p.state}): ${p.startDate} to ${p.endDate}`}
                  >
                    <span className="font-bold truncate text-[11px]">
                      {p.name}
                    </span>
                    <span className="mono text-[9px] opacity-80 shrink-0 ml-2">
                      {p.city} • {formatCurrency(p.financialSummary.totalClientInvoice)}
                    </span>
                  </div>
                ) : (
                  <span className="sans text-[10px] text-slate-400 px-3 italic">
                    {p.name} ({p.startDate} to {p.endDate}) — Not active in {monthName}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Master Timeline Grid Table */}
      <div className="luxury-card overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <div className="min-w-[900px]">
            {/* Header: Resource Info (left 300px) + 30 Days Columns */}
            <div className="grid grid-cols-[300px_1fr] bg-[var(--bg)] border-b border-[var(--ink-faint)] text-[10px] mono font-bold text-[var(--ink-muted)] sticky top-0 z-20">
              <div className="p-3 border-r border-[var(--ink-faint)]">
                RESOURCE SPECIFICATION
              </div>

              {/* Days Header */}
              <div className="grid" style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))` }}>
                {daysArray.map(({ dayNum, dayOfWeek, isWeekend, isCurrentDate }) => (
                  <div
                    key={dayNum}
                    className={`text-center py-2 border-r border-[var(--ink-faint)] last:border-r-0 ${
                      isCurrentDate
                        ? 'bg-indigo-100 text-indigo-900 font-black'
                        : isWeekend
                        ? 'bg-slate-100/50'
                        : ''
                    }`}
                  >
                    <span className="text-[9px] block opacity-60">{dayOfWeek}</span>
                    <span className="text-[11px] block">{dayNum}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 1: PERSONNEL (CREW) */}
            {(resourceFilter === 'all' || resourceFilter === 'personnel') && filteredPersonnel.length > 0 && (
              <div>
                <div className="bg-slate-100/70 px-4 py-2 border-b border-[var(--ink-faint)] mono text-[10px] font-bold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[var(--accent)]" />
                    TECHNICAL PRODUCTION CREW & PERSONNEL ({filteredPersonnel.length})
                  </span>
                  <span className="text-slate-500">Scheduled by Show Calls</span>
                </div>

                <div className="divide-y divide-[var(--ink-faint)]">
                  {filteredPersonnel.map((lab) => {
                    const hasConflict = !!conflictMap[lab.role];
                    const assignmentsForResource = allAssignments.filter(
                      (a) => a.resourceType === 'personnel' && a.resourceName === lab.role
                    );

                    return (
                      <div
                        key={lab.role}
                        className={`grid grid-cols-[300px_1fr] text-xs hover:bg-slate-50/70 transition ${
                          hasConflict ? 'bg-amber-50/40' : ''
                        }`}
                      >
                        {/* Resource Info */}
                        <div className="p-3 border-r border-[var(--ink-faint)] flex items-center justify-between gap-2">
                          <div className="overflow-hidden">
                            <span className="font-semibold text-slate-900 block truncate" title={lab.role}>
                              {lab.role}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5 mono text-[9px] text-[var(--ink-muted)]">
                              <span className="uppercase">{lab.category}</span>
                              <span>•</span>
                              <span className="uppercase">{lab.type}</span>
                            </div>
                          </div>

                          {hasConflict && (
                            <span
                              className="mono text-[9px] font-bold text-amber-800 bg-amber-200 px-1.5 py-0.5 rounded shrink-0 flex items-center gap-1"
                              title="Scheduled on overlapping dates in multiple cities"
                            >
                              <AlertTriangle className="w-3 h-3 text-amber-700" />
                              Conflict
                            </span>
                          )}
                        </div>

                        {/* Timeline Canvas with Days Grid Background */}
                        <div className="relative h-12 flex items-center">
                          {/* Background Day Column Grid */}
                          <div
                            className="absolute inset-0 grid pointer-events-none"
                            style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))` }}
                          >
                            {daysArray.map(({ dayNum, isWeekend, isCurrentDate }) => (
                              <div
                                key={dayNum}
                                className={`border-r border-slate-100 last:border-r-0 ${
                                  isCurrentDate
                                    ? 'bg-indigo-50/30'
                                    : isWeekend
                                    ? 'bg-slate-50/50'
                                    : ''
                                }`}
                              />
                            ))}
                          </div>

                          {/* Assignment Bars */}
                          {assignmentsForResource.map((assign, idx) => {
                            const styles = getTimelineBarStyles(assign.startDate, assign.endDate);
                            if (!styles) return null;
                            const color = getProjectColor(assign.projectId);

                            return (
                              <div
                                key={idx}
                                onClick={() => setSelectedAssignment(assign)}
                                style={styles}
                                className={`absolute h-7 ${color.bg} text-white rounded px-2 flex items-center justify-between cursor-pointer shadow-sm hover:scale-[1.02] transition text-[10px] overflow-hidden ${
                                  hasConflict ? 'ring-2 ring-amber-500' : ''
                                }`}
                                title={`${assign.projectName} (${assign.city}): ${assign.startDate} to ${assign.endDate}`}
                              >
                                <span className="font-bold truncate">{assign.projectName.split(' ')[0]}</span>
                                <span className="mono text-[9px] opacity-80 shrink-0 ml-1">
                                  {assign.quantityOrCrew} tech
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SECTION 2: EQUIPMENT (GEAR & LOGISTICS) */}
            {(resourceFilter === 'all' || resourceFilter === 'equipment') && filteredEquipment.length > 0 && (
              <div>
                <div className="bg-slate-100/70 px-4 py-2 border-b border-[var(--ink-faint)] mono text-[10px] font-bold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    TECHNICAL EQUIPMENT & HARDWARE INVENTORY ({filteredEquipment.length})
                  </span>
                  <span className="text-slate-500">Tracked by Show Days & Turnaround</span>
                </div>

                <div className="divide-y divide-[var(--ink-faint)]">
                  {filteredEquipment.map((eq) => {
                    const hasConflict = !!conflictMap[eq.name];
                    const assignmentsForResource = allAssignments.filter(
                      (a) => a.resourceType === 'equipment' && a.resourceName === eq.name
                    );

                    return (
                      <div
                        key={eq.name}
                        className={`grid grid-cols-[300px_1fr] text-xs hover:bg-slate-50/70 transition ${
                          hasConflict ? 'bg-amber-50/40' : ''
                        }`}
                      >
                        {/* Resource Info */}
                        <div className="p-3 border-r border-[var(--ink-faint)] flex items-center justify-between gap-2">
                          <div className="overflow-hidden">
                            <span className="font-semibold text-slate-900 block truncate" title={eq.name}>
                              {eq.name}
                            </span>
                            <div className="flex items-center gap-1.5 mt-0.5 mono text-[9px] text-[var(--ink-muted)]">
                              <span className="uppercase">{eq.category}</span>
                              <span>•</span>
                              <span
                                className={`uppercase font-bold ${
                                  eq.sourcing === 'inventory'
                                    ? 'text-emerald-700'
                                    : eq.sourcing === 'rent'
                                    ? 'text-amber-700'
                                    : 'text-blue-700'
                                }`}
                              >
                                {eq.sourcing}
                              </span>
                            </div>
                          </div>

                          {hasConflict && (
                            <span
                              className="mono text-[9px] font-bold text-amber-800 bg-amber-200 px-1.5 py-0.5 rounded shrink-0 flex items-center gap-1"
                              title="Double-booked on overlapping dates across multiple projects"
                            >
                              <AlertTriangle className="w-3 h-3 text-amber-700" />
                              Conflict
                            </span>
                          )}
                        </div>

                        {/* Timeline Canvas */}
                        <div className="relative h-12 flex items-center">
                          {/* Background Grid */}
                          <div
                            className="absolute inset-0 grid pointer-events-none"
                            style={{ gridTemplateColumns: `repeat(${daysInMonth}, minmax(0, 1fr))` }}
                          >
                            {daysArray.map(({ dayNum, isWeekend, isCurrentDate }) => (
                              <div
                                key={dayNum}
                                className={`border-r border-slate-100 last:border-r-0 ${
                                  isCurrentDate
                                    ? 'bg-indigo-50/30'
                                    : isWeekend
                                    ? 'bg-slate-50/50'
                                    : ''
                                }`}
                              />
                            ))}
                          </div>

                          {/* Assignment Bars */}
                          {assignmentsForResource.map((assign, idx) => {
                            const styles = getTimelineBarStyles(assign.startDate, assign.endDate);
                            if (!styles) return null;
                            const color = getProjectColor(assign.projectId);

                            return (
                              <div
                                key={idx}
                                onClick={() => setSelectedAssignment(assign)}
                                style={styles}
                                className={`absolute h-7 ${color.bg} text-white rounded px-2 flex items-center justify-between cursor-pointer shadow-sm hover:scale-[1.02] transition text-[10px] overflow-hidden ${
                                  hasConflict ? 'ring-2 ring-amber-500' : ''
                                }`}
                                title={`${assign.projectName} (${assign.city}): ${assign.startDate} to ${assign.endDate}`}
                              >
                                <span className="font-bold truncate">{assign.projectName.split(' ')[0]}</span>
                                <span className="mono text-[9px] opacity-80 shrink-0 ml-1">
                                  Qty {assign.quantityOrCrew}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {filteredPersonnel.length === 0 && filteredEquipment.length === 0 && (
              <div className="p-10 text-center space-y-2">
                <p className="serif text-2xl text-slate-900">No Scheduled Resources Yet</p>
                <p className="sans text-xs text-slate-500 max-w-md mx-auto">
                  Add equipment line items in Inventory or technical crew in Personnel to visualize allocations and detect date conflicts across projects.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Resource Assignment Detail Modal */}
      {selectedAssignment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="luxury-card w-full max-w-md p-6 space-y-4 bg-white shadow-2xl relative">
            <div className="flex items-start justify-between border-b border-[var(--ink-faint)] pb-3">
              <div>
                <span className="mono text-[10px] font-bold text-[var(--accent)] tracking-wider block">
                  RESOURCE DEPLOYMENT DETAILS
                </span>
                <h3 className="serif text-2xl font-semibold text-slate-950">
                  {selectedAssignment.resourceName}
                </h3>
              </div>
              <button
                onClick={() => setSelectedAssignment(null)}
                className="p-1 text-slate-400 hover:text-slate-800 rounded-full transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-[var(--bg)] rounded border border-[var(--ink-faint)] space-y-1.5">
                <div className="flex justify-between">
                  <span className="mono text-[10px] text-[var(--ink-muted)]">EVENT PROJECT:</span>
                  <span className="font-bold text-slate-900">{selectedAssignment.projectName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="mono text-[10px] text-[var(--ink-muted)]">LOCATION:</span>
                  <span className="text-slate-700">{selectedAssignment.venueName}, {selectedAssignment.city}, {selectedAssignment.state}</span>
                </div>
                <div className="flex justify-between">
                  <span className="mono text-[10px] text-[var(--ink-muted)]">DATES:</span>
                  <span className="mono font-bold text-slate-900">
                    {selectedAssignment.startDate} to {selectedAssignment.endDate}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                  <span className="mono text-[9px] text-[var(--ink-muted)] block">
                    {selectedAssignment.resourceType === 'personnel' ? 'CREW COUNT' : 'QUANTITY'}
                  </span>
                  <span className="mono text-base font-bold text-slate-900">
                    {selectedAssignment.quantityOrCrew}
                  </span>
                </div>

                <div className="p-2.5 bg-slate-50 rounded border border-slate-200">
                  <span className="mono text-[9px] text-[var(--ink-muted)] block">SOURCING / CLASSIFICATION</span>
                  <span className="mono text-xs font-bold text-[var(--accent)] uppercase">
                    {selectedAssignment.sourcingOrType || 'Standard'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[var(--ink-faint)] flex items-center justify-between">
              <button
                onClick={() => setSelectedAssignment(null)}
                className="mono text-xs text-[var(--ink-muted)] hover:text-slate-900"
              >
                Close
              </button>

              <button
                onClick={() => {
                  onSelectProject(selectedAssignment.projectId);
                  setSelectedAssignment(null);
                }}
                className="accent-btn py-1.5 px-4 text-xs"
              >
                <span>Switch to This Project</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
