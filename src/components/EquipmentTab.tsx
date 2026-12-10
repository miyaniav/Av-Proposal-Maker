import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  ShoppingCart,
  Boxes,
  TrendingUp,
  Sparkles,
  Layers,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Check,
  X,
  Search,
  PackagePlus,
  Zap,
  Anchor,
  Radio,
} from 'lucide-react';
import {
  EquipmentBundle,
  EquipmentBundleCategory,
  EquipmentCategory,
  EquipmentItem,
  EventProject,
  RfCoordinationPlan,
  SourcingType,
} from '../types/project';
import { BUILT_IN_EQUIPMENT_BUNDLES } from '../data/equipmentBundles';
import { formatCurrency, formatPercent } from '../utils/calculator';
import {
  calculateEquipmentPowerSummary,
  POWER_FEED_LABELS,
  resolveItemPowerSpec,
} from '../utils/powerCalculator';
import {
  calculateFlownWeightSummary,
  resolveItemRiggingSpec,
} from '../utils/weightCalculator';
import { analyzeRfPlan, createDefaultRfPlan } from '../utils/rfCoordinator';
import { EquipmentBundleModal } from './EquipmentBundleModal';
import { PowerDrawPlanner } from './PowerDrawPlanner';
import { FlownWeightPlanner } from './FlownWeightPlanner';
import { RfSpectrumPlanner } from './RfSpectrumPlanner';

interface EquipmentTabProps {
  project: EventProject;
  onChange: (updated: EventProject) => void;
  onOpenAdvisor?: (query: string) => void;
  customBundles?: EquipmentBundle[];
  onSaveBundle?: (bundle: EquipmentBundle, isNew: boolean) => Promise<void>;
  onDeleteBundle?: (bundleId: string) => Promise<void>;
  isReadOnly?: boolean;
}

const CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  audio: 'Audio & Acoustics',
  video: 'Video & LED Walls',
  lighting: 'Lighting & Atmosphere',
  staging: 'Staging & Drapery',
  rigging: 'Rigging & Motors',
  power: 'Power Distribution',
  comms: 'Wireless Intercom',
  misc: 'Production Consumables',
};

const BUNDLE_CATEGORY_LABELS: Record<EquipmentBundleCategory, string> = {
  ...CATEGORY_LABELS,
  mixed: 'Multi-Discipline Setup',
};

type BundleFilter = 'all' | 'audio' | 'video' | 'lighting' | 'mixed' | 'custom';

const BUNDLE_FILTERS: Array<{ id: BundleFilter; label: string }> = [
  { id: 'all', label: 'All Packages' },
  { id: 'audio', label: 'Audio' },
  { id: 'video', label: 'Video & LED' },
  { id: 'lighting', label: 'Lighting & Rigging' },
  { id: 'mixed', label: 'Turnkey Multi' },
  { id: 'custom', label: 'Studio Custom' },
];

function computeBundlePreview(bundle: EquipmentBundle) {
  const discountFactor = 1 - Math.max(0, Math.min(100, bundle.packageDiscountPercent || 0)) / 100;
  let grossDailyClient = 0;
  let netDailyClient = 0;
  let dailyDirectCost = 0;
  let totalUnits = 0;

  for (const item of bundle.items) {
    const qty = Math.max(1, item.quantity || 1);
    totalUnits += qty;
    const clientLine = (item.clientDailyRate || 0) * qty;
    grossDailyClient += clientLine;
    netDailyClient += clientLine * discountFactor;

    if (item.sourcing === 'rent') {
      dailyDirectCost += (item.subrentDailyCost || 0) * qty + (item.subrentShippingPrep || 0);
    } else if (item.sourcing === 'buy') {
      dailyDirectCost += item.allocatedShowCapEx || 0;
    } else {
      dailyDirectCost += (item.inventoryPrepCost || 0) * qty;
    }
  }

  const marginPercent =
    netDailyClient > 0 ? ((netDailyClient - dailyDirectCost) / netDailyClient) * 100 : 0;

  return {
    totalUnits,
    grossDailyClient,
    netDailyClient,
    dailyDirectCost,
    marginPercent,
  };
}

function generateUniqueEquipmentId(idx: number): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `eq-${Date.now().toString(36)}-${idx}-${rand}`;
}

export const EquipmentTab: React.FC<EquipmentTabProps> = ({
  project,
  onChange,
  onOpenAdvisor,
  customBundles = [],
  onSaveBundle,
  onDeleteBundle,
  isReadOnly = false,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showBundleLibrary, setShowBundleLibrary] = useState<boolean>(
    () => project.equipment.length === 0
  );
  const [showPowerPlanner, setShowPowerPlanner] = useState<boolean>(true);
  const [showWeightPlanner, setShowWeightPlanner] = useState<boolean>(true);
  const [showRfPlanner, setShowRfPlanner] = useState<boolean>(true);
  const [bundleFilter, setBundleFilter] = useState<BundleFilter>('all');
  const [bundleSearch, setBundleSearch] = useState('');
  const [expandedBundleId, setExpandedBundleId] = useState<string | null>(null);
  const [confirmReplaceBundleId, setConfirmReplaceBundleId] = useState<string | null>(null);
  const [confirmDeleteBundleId, setConfirmDeleteBundleId] = useState<string | null>(null);
  const [deletingBundleId, setDeletingBundleId] = useState<string | null>(null);
  const [bundleFeedback, setBundleFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [modalState, setModalState] = useState<{
    bundle: EquipmentBundle;
    isNew: boolean;
  } | null>(null);

  const items = project.equipment;
  const filteredItems =
    selectedCategory === 'all'
      ? items
      : items.filter((item) => item.category === selectedCategory);

  const powerQuickSummary = useMemo(
    () => calculateEquipmentPowerSummary(items, 'nameplate'),
    [items]
  );

  const weightQuickSummary = useMemo(
    () => calculateFlownWeightSummary(items, 4, 1000, 'bridle_allowance'),
    [items]
  );

  const rfQuickSummary = useMemo(
    () => analyzeRfPlan(project.rfPlan || createDefaultRfPlan(items)),
    [project.rfPlan, items]
  );

  const allBundles = useMemo<EquipmentBundle[]>(
    () => [
      ...customBundles.map((b) => ({ ...b, isBuiltIn: false })),
      ...BUILT_IN_EQUIPMENT_BUNDLES,
    ],
    [customBundles]
  );

  const filteredBundles = useMemo(() => {
    const q = bundleSearch.trim().toLowerCase();
    return allBundles.filter((bundle) => {
      if (bundleFilter === 'custom' && bundle.isBuiltIn) return false;
      if (bundleFilter === 'audio' && bundle.category !== 'audio') return false;
      if (bundleFilter === 'video' && bundle.category !== 'video') return false;
      if (
        bundleFilter === 'lighting' &&
        bundle.category !== 'lighting' &&
        bundle.category !== 'rigging' &&
        bundle.category !== 'power'
      ) {
        return false;
      }
      if (
        bundleFilter === 'mixed' &&
        bundle.category !== 'mixed' &&
        bundle.category !== 'staging' &&
        bundle.category !== 'comms'
      ) {
        return false;
      }

      if (!q) return true;
      const matchesMeta =
        bundle.name.toLowerCase().includes(q) ||
        (bundle.description || '').toLowerCase().includes(q) ||
        bundle.category.toLowerCase().includes(q);
      const matchesItems = bundle.items.some((it) => it.name.toLowerCase().includes(q));
      return matchesMeta || matchesItems;
    });
  }, [allBundles, bundleFilter, bundleSearch]);

  const handleUpdateItem = (updated: EquipmentItem) => {
    if (isReadOnly) return;
    const updatedList = items.map((i) => (i.id === updated.id ? updated : i));
    onChange({
      ...project,
      equipment: updatedList,
    });
  };

  const handleUpdateRfPlan = (rfPlan: RfCoordinationPlan) => {
    if (isReadOnly) return;
    onChange({
      ...project,
      rfPlan,
    });
  };

  const handleDeleteItem = (id: string) => {
    if (isReadOnly) return;
    const updatedList = items.filter((i) => i.id !== id);
    onChange({
      ...project,
      equipment: updatedList,
    });
  };

  const handleAddItem = (category: EquipmentCategory = 'video') => {
    if (isReadOnly) return;
    if (items.length >= 150) {
      setBundleFeedback({
        type: 'error',
        message: 'Project equipment list is capped at 150 items.',
      });
      return;
    }

    const newItem: EquipmentItem = {
      id: generateUniqueEquipmentId(items.length),
      name: 'Custom Equipment Package',
      category,
      description: 'Technical production hardware',
      quantity: 1,
      showDays: project.showDays || 1,
      sourcing: 'inventory',
      subrentDailyCost: 450,
      subrentVendorDays: project.showDays || 1,
      subrentShippingPrep: 75,
      purchasePrice: 8500,
      estimatedUsefulLifeShows: 20,
      residualValuePercent: 30,
      allocatedShowCapEx: 300,
      inventoryPrepCost: 50,
      inventoryStandardBookRate: 500,
      clientDailyRate: 650,
      clientPackageDiscountPercent: 0,
    };

    onChange({
      ...project,
      equipment: [...items, newItem],
    });
  };

  const handleToggleSourcing = (item: EquipmentItem, newSource: SourcingType) => {
    if (isReadOnly) return;
    handleUpdateItem({
      ...item,
      sourcing: newSource,
    });
  };

  const materializeBundleItems = (bundle: EquipmentBundle): EquipmentItem[] => {
    const activeShowDays = Math.max(1, project.showDays || 1);
    const discount = Math.max(0, Math.min(100, bundle.packageDiscountPercent || 0));

    return bundle.items.map((template, idx) => ({
      ...template,
      id: generateUniqueEquipmentId(idx),
      showDays: activeShowDays,
      subrentVendorDays:
        template.sourcing === 'rent' ? activeShowDays : template.subrentVendorDays || 1,
      clientPackageDiscountPercent: discount,
    }));
  };

  const handleApplyBundle = (bundle: EquipmentBundle, mode: 'append' | 'replace') => {
    if (isReadOnly) return;
    const generated = materializeBundleItems(bundle);

    if (mode === 'append' && items.length + generated.length > 150) {
      setBundleFeedback({
        type: 'error',
        message: `Cannot append ${generated.length} items because a project is limited to 150 equipment items.`,
      });
      return;
    }

    const nextEquipment = mode === 'replace' ? generated : [...items, ...generated];
    onChange({
      ...project,
      equipment: nextEquipment,
    });
    setConfirmReplaceBundleId(null);
    setBundleFeedback({
      type: 'success',
      message:
        mode === 'replace'
          ? `Replaced gear list with "${bundle.name}" (${generated.length} items synced to ${project.showDays || 1} show days).`
          : `Added "${bundle.name}" (${generated.length} items) to this project.`,
    });
  };

  const handleOpenNewBundleModal = () => {
    if (isReadOnly) return;
    const starterCategory: EquipmentBundleCategory = 'audio';
    setModalState({
      isNew: true,
      bundle: {
        id: `bundle_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: '',
        category: starterCategory,
        description: '',
        packageDiscountPercent: 10,
        items: [
          {
            name: 'Line Array / Speaker Package',
            category: 'audio',
            description: 'Turnkey PA system',
            quantity: 1,
            showDays: 1,
            sourcing: 'inventory',
            subrentDailyCost: 650,
            subrentVendorDays: 1,
            subrentShippingPrep: 75,
            purchasePrice: 18000,
            estimatedUsefulLifeShows: 30,
            residualValuePercent: 35,
            allocatedShowCapEx: 390,
            inventoryPrepCost: 65,
            inventoryStandardBookRate: 850,
            clientDailyRate: 1100,
            clientPackageDiscountPercent: 10,
          },
        ],
        isBuiltIn: false,
      },
    });
  };

  const handleOpenSaveFromCurrentModal = () => {
    if (isReadOnly || items.length === 0) return;
    const cats = new Set(items.map((it) => it.category));
    const inferredCategory: EquipmentBundleCategory =
      cats.size === 1 ? items[0].category : 'mixed';
    const avgDiscount =
      items.reduce((acc, it) => acc + (it.clientPackageDiscountPercent || 0), 0) / items.length;

    setModalState({
      isNew: true,
      bundle: {
        id: `bundle_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: `${project.name || 'Custom Show'} Gear Package`.slice(0, 140),
        category: inferredCategory,
        description: `Saved from ${project.name || 'project'} (${Math.min(items.length, 60)} items).`,
        packageDiscountPercent: Math.round(avgDiscount),
        items: items.slice(0, 60).map(({ id: _ignored, ...rest }) => ({
          ...rest,
          showDays: 1,
          subrentVendorDays: 1,
        })),
        isBuiltIn: false,
      },
    });
  };

  const handleOpenCustomizeCopy = (sourceBundle: EquipmentBundle) => {
    if (isReadOnly) return;
    setModalState({
      isNew: true,
      bundle: {
        ...sourceBundle,
        id: `bundle_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        name: `${sourceBundle.name} (Custom)`.slice(0, 140),
        isBuiltIn: false,
        items: sourceBundle.items.map((it) => ({ ...it })),
      },
    });
  };

  const handleOpenEditCustomBundle = (bundle: EquipmentBundle) => {
    if (isReadOnly || bundle.isBuiltIn) return;
    setModalState({
      isNew: false,
      bundle: {
        ...bundle,
        items: bundle.items.map((it) => ({ ...it })),
      },
    });
  };

  const handleSaveBundleFromModal = async (bundle: EquipmentBundle, isNew: boolean) => {
    if (!onSaveBundle) {
      throw new Error('Cloud bundle storage is currently unavailable.');
    }
    await onSaveBundle(bundle, isNew);
    setShowBundleLibrary(true);
    setBundleFilter('all');
    setBundleFeedback({
      type: 'success',
      message: isNew
        ? `Saved custom package "${bundle.name}" to your studio library.`
        : `Updated package "${bundle.name}".`,
    });
  };

  const handleConfirmDeleteBundle = async (bundle: EquipmentBundle) => {
    if (!onDeleteBundle || isReadOnly || bundle.isBuiltIn) return;
    setDeletingBundleId(bundle.id);
    try {
      await onDeleteBundle(bundle.id);
      setConfirmDeleteBundleId(null);
      setBundleFeedback({
        type: 'success',
        message: `Deleted custom package "${bundle.name}".`,
      });
    } catch (err: any) {
      setBundleFeedback({
        type: 'error',
        message: err?.message || 'Failed to delete equipment bundle.',
      });
    } finally {
      setDeletingBundleId(null);
    }
  };

  const rentCount = items.filter((i) => i.sourcing === 'rent').length;
  const buyCount = items.filter((i) => i.sourcing === 'buy').length;
  const inventoryCount = items.filter((i) => i.sourcing === 'inventory').length;

  return (
    <div className="container max-w-5xl mx-auto space-y-10">
      {/* Editorial Title & Actions */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 02 / Gear Sourcing & Inventory
        </p>
        <div className="flex flex-col lg:flex-row lg:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
            Rent vs. Buy vs. Owned Inventory
          </h1>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowPowerPlanner((prev) => !prev)}
              className={`mono text-[11px] font-bold px-3.5 py-1.5 rounded-full border transition inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
                showPowerPlanner
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-white text-[var(--ink)] border-[var(--ink-faint)] hover:border-[var(--accent)]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>
                {items.length > 0
                  ? `Power · ${powerQuickSummary.balancedThreePhaseAmpsPerLeg.toFixed(1)}A 3Φ`
                  : 'Power Draw'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowWeightPlanner((prev) => !prev)}
              className={`mono text-[11px] font-bold px-3.5 py-1.5 rounded-full border transition inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
                showWeightPlanner
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-white text-[var(--ink)] border-[var(--ink-faint)] hover:border-[var(--accent)]'
              }`}
            >
              <Anchor className="w-3.5 h-3.5" />
              <span>
                {items.length > 0
                  ? `Weight · ${Math.round(weightQuickSummary.totalInventoryLbs).toLocaleString()} lbs`
                  : 'Weight & Rigging'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowRfPlanner((prev) => !prev)}
              className={`mono text-[11px] font-bold px-3.5 py-1.5 rounded-full border transition inline-flex items-center gap-1.5 cursor-pointer tabular-nums ${
                showRfPlanner
                  ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                  : 'bg-white text-[var(--ink)] border-[var(--ink-faint)] hover:border-[var(--accent)]'
              }`}
            >
              <Radio className="w-3.5 h-3.5" />
              <span>
                {`RF · ${rfQuickSummary.cleanCount}/${rfQuickSummary.channels.length} ch`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowBundleLibrary((prev) => !prev)}
              className={`mono text-[11px] font-bold px-3.5 py-1.5 rounded-full border transition inline-flex items-center gap-1.5 cursor-pointer ${
                showBundleLibrary
                  ? 'bg-[var(--ink)] text-white border-[var(--ink)]'
                  : 'bg-white text-[var(--ink)] border-[var(--ink-faint)] hover:border-[var(--ink)]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Bundles ({allBundles.length})</span>
            </button>

            {!isReadOnly && items.length > 0 && onSaveBundle && (
              <button
                type="button"
                onClick={handleOpenSaveFromCurrentModal}
                className="mono text-[11px] font-bold px-3.5 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                <span>Save Gear as Bundle</span>
              </button>
            )}

            {onOpenAdvisor && (
              <button
                type="button"
                onClick={() =>
                  onOpenAdvisor('Analyze our Rent vs Buy vs Inventory sourcing mix for gear ROI.')
                }
                className="accent-btn-dark py-1.5 px-3"
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span>AI Sourcing Audit</span>
              </button>
            )}

            {!isReadOnly && (
              <button
                type="button"
                onClick={() => handleAddItem()}
                className="accent-btn py-1.5 px-3"
              >
                <Plus className="w-3 h-3" />
                <span>Add Equipment</span>
              </button>
            )}
          </div>
        </div>
        {isReadOnly && (
          <p className="sans text-xs text-[var(--ink-muted)] mt-2">
            View-only studio role: you can inspect equipment packages and margins, while editing is disabled.
          </p>
        )}
      </div>

      {/* Inline Feedback Banner */}
      {bundleFeedback && (
        <div
          className={`px-4 py-3 rounded-md border flex items-center justify-between gap-3 text-xs ${
            bundleFeedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <span className="flex items-center gap-2 font-medium">
            {bundleFeedback.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <X className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            {bundleFeedback.message}
          </span>
          <button
            type="button"
            onClick={() => setBundleFeedback(null)}
            className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer p-1"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Equipment Bundles & Packages Library */}
      {showBundleLibrary && (
        <section className="luxury-card p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[var(--ink-faint)] pb-4">
            <div>
              <p className="mono text-[10px] font-bold text-[var(--accent)] tracking-widest mb-1">
                STUDIO PACKAGE LIBRARY
              </p>
              <h2 className="serif text-2xl sm:text-3xl font-medium text-[var(--ink)]">
                Turnkey Event Bundles & Custom Packages
              </h2>
              <p className="sans text-xs text-[var(--ink-muted)] mt-1">
                Apply pre-built concert audio, corporate projection, or LED packages in one click, or build reusable studio bundles.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isReadOnly && onSaveBundle && (
                <button
                  type="button"
                  onClick={handleOpenNewBundleModal}
                  className="accent-btn py-1.5 px-3.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Bundle</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowBundleLibrary(false)}
                className="mono text-[10px] px-3 py-1.5 rounded-full border border-[var(--ink-faint)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition cursor-pointer"
              >
                Hide Library
              </button>
            </div>
          </div>

          {/* Filter & Search Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {BUNDLE_FILTERS.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setBundleFilter(filter.id)}
                  className={`mono text-[10px] px-3 py-1 rounded-full transition cursor-pointer ${
                    bundleFilter === filter.id
                      ? 'bg-[var(--ink)] text-white font-bold'
                      : 'bg-[var(--bg)] text-[var(--ink-muted)] hover:text-[var(--ink)] border border-[var(--ink-faint)]'
                  }`}
                >
                  {filter.label}
                  {filter.id === 'custom' ? ` (${customBundles.length})` : ''}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={bundleSearch}
                onChange={(e) => setBundleSearch(e.target.value)}
                placeholder="Search bundles or gear..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[var(--bg)] border border-[var(--ink-faint)] rounded-full focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {/* Bundle Cards */}
          {filteredBundles.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-[var(--ink-faint)] rounded-md">
              <p className="serif text-xl text-[var(--ink)] mb-1">No matching packages</p>
              <p className="sans text-xs text-[var(--ink-muted)] mb-4">
                {bundleFilter === 'custom'
                  ? 'Save your current show gear or create a custom bundle for repeat setups.'
                  : 'Try another category filter or search term.'}
              </p>
              {!isReadOnly && onSaveBundle && (
                <button
                  type="button"
                  onClick={handleOpenNewBundleModal}
                  className="accent-btn py-1.5 px-4 inline-flex"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Custom Bundle</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredBundles.map((bundle) => {
                const metrics = computeBundlePreview(bundle);
                const isExpanded = expandedBundleId === bundle.id;
                const isConfirmingReplace = confirmReplaceBundleId === bundle.id;
                const isConfirmingDelete = confirmDeleteBundleId === bundle.id;

                return (
                  <div
                    key={bundle.id}
                    className="p-5 rounded-md border border-[var(--ink-faint)] bg-[var(--bg)]/45 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="mono text-[10px] text-[var(--ink-muted)] tracking-wider">
                            {BUNDLE_CATEGORY_LABELS[bundle.category]} ·{' '}
                            <span
                              className={
                                bundle.isBuiltIn
                                  ? 'text-[var(--ink-muted)]'
                                  : 'text-[var(--accent)] font-bold'
                              }
                            >
                              {bundle.isBuiltIn ? 'Standard Package' : 'Studio Custom'}
                            </span>
                            {bundle.packageDiscountPercent > 0 && (
                              <> · {bundle.packageDiscountPercent}% Pkg Discount</>
                            )}
                          </div>
                          <h3 className="serif text-xl font-medium text-[var(--ink)] mt-0.5">
                            {bundle.name}
                          </h3>
                        </div>

                        {/* Secondary Actions: Edit / Customize / Delete */}
                        {!isReadOnly && (
                          <div className="flex items-center gap-1 shrink-0">
                            {bundle.isBuiltIn
                              ? onSaveBundle && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenCustomizeCopy(bundle)}
                                    title="Duplicate as editable studio bundle"
                                    className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--accent)] transition cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                )
                              : (
                                <>
                                  {onSaveBundle && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditCustomBundle(bundle)}
                                      title="Edit custom bundle"
                                      className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--accent)] transition cursor-pointer"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {onDeleteBundle && !isConfirmingDelete && (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteBundleId(bundle.id)}
                                      title="Delete custom bundle"
                                      className="p-1.5 text-[var(--ink-muted)] hover:text-rose-600 transition cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </>
                              )}
                          </div>
                        )}
                      </div>

                      {isConfirmingDelete && (
                        <div className="p-2.5 rounded bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs">
                          <span className="text-rose-900 font-medium">
                            Delete this custom bundle?
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingBundleId === bundle.id}
                              onClick={() => handleConfirmDeleteBundle(bundle)}
                              className="mono text-[10px] px-2.5 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer disabled:opacity-50"
                            >
                              {deletingBundleId === bundle.id ? 'Deleting...' : 'Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBundleId(null)}
                              className="mono text-[10px] px-2.5 py-1 rounded bg-white border border-rose-200 text-rose-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {bundle.description && (
                        <p className="sans text-xs text-[var(--ink-muted)] leading-relaxed">
                          {bundle.description}
                        </p>
                      )}

                      {/* Unboxed Metrics Row */}
                      <div className="pt-2 border-t border-[var(--ink-faint)] grid grid-cols-3 gap-3 tabular-nums">
                        <div>
                          <span className="mono text-[9px] text-[var(--ink-muted)] block">
                            COMPONENTS
                          </span>
                          <span className="mono text-xs font-bold text-[var(--ink)]">
                            {bundle.items.length} Lines ({metrics.totalUnits}u)
                          </span>
                        </div>
                        <div>
                          <span className="mono text-[9px] text-[var(--ink-muted)] block">
                            CLIENT / DAY
                          </span>
                          <span className="mono text-xs font-bold text-[var(--ink)]">
                            {formatCurrency(metrics.netDailyClient)}
                          </span>
                        </div>
                        <div>
                          <span className="mono text-[9px] text-[var(--ink-muted)] block">
                            EST. MARGIN
                          </span>
                          <span className="mono text-xs font-bold text-[var(--accent)]">
                            {formatPercent(metrics.marginPercent)}
                          </span>
                        </div>
                      </div>

                      {/* Expandable Line Items Preview */}
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedBundleId(isExpanded ? null : bundle.id)
                          }
                          className="mono text-[10px] text-[var(--ink-muted)] hover:text-[var(--ink)] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                          <span>{isExpanded ? 'Hide gear breakdown' : 'Preview gear list'}</span>
                        </button>

                        {isExpanded && (
                          <ul className="mt-2 space-y-1.5 border-t border-[var(--ink-faint)] pt-2">
                            {bundle.items.map((it, i) => (
                              <li
                                key={i}
                                className="flex items-baseline justify-between gap-2 text-[11px]"
                              >
                                <span className="sans text-[var(--ink)] truncate">
                                  <span className="mono text-[10px] font-bold text-[var(--ink-muted)] mr-1.5 tabular-nums">
                                    {it.quantity}×
                                  </span>
                                  {it.name}
                                </span>
                                <span className="mono text-[10px] text-[var(--ink-muted)] shrink-0 tabular-nums">
                                  {it.sourcing.toUpperCase()} · {formatCurrency(it.clientDailyRate)}/d
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    {/* Apply Actions */}
                    {!isReadOnly && (
                      <div className="pt-2 border-t border-[var(--ink-faint)] flex flex-wrap items-center justify-between gap-2">
                        {isConfirmingReplace ? (
                          <div className="w-full flex items-center justify-between gap-2 text-xs">
                            <span className="text-amber-900 font-medium">
                              Replace all {items.length} current gear items?
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleApplyBundle(bundle, 'replace')}
                                className="mono text-[10px] px-3 py-1 rounded-full bg-[var(--ink)] text-white font-bold cursor-pointer"
                              >
                                Confirm Replace
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmReplaceBundleId(null)}
                                className="mono text-[10px] px-2.5 py-1 rounded-full bg-white border border-[var(--ink-faint)] text-[var(--ink)] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApplyBundle(bundle, 'append')}
                              className="accent-btn py-1.5 px-3.5"
                            >
                              <Plus className="w-3 h-3" />
                              <span>Append to Show</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                items.length === 0
                                  ? handleApplyBundle(bundle, 'replace')
                                  : setConfirmReplaceBundleId(bundle.id)
                              }
                              className="mono text-[10px] font-bold px-3 py-1.5 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--ink)] transition cursor-pointer"
                            >
                              Replace Gear
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 3 Strategy Pillar Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Sub-Rent Card */}
        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-amber-600 flex items-center gap-1.5">
              <ShoppingCart className="w-3.5 h-3.5" /> SUB-RENTAL (VENDOR)
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 tabular-nums">
              {rentCount} Items
            </span>
          </div>
          <div className="serif text-3xl font-medium text-[var(--ink)] tabular-nums">
            {formatCurrency(project.financialSummary.equipmentSubrentalCost)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            External sub-rentals, vendor freight, and prep fees. Zero CapEx lockup.
          </p>
        </div>

        {/* Purchase Card */}
        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-blue-600 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" /> PURCHASE (CAPEX)
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 tabular-nums">
              {buyCount} Items
            </span>
          </div>
          <div className="serif text-3xl font-medium text-[var(--ink)] tabular-nums">
            {formatCurrency(project.financialSummary.equipmentPurchaseCapEx)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            Direct CapEx charged to this show amortized over useful show life.
          </p>
        </div>

        {/* Owned Inventory Card */}
        <div className="luxury-card p-6 space-y-3">
          <div className="flex items-center justify-between">
            <span className="mono text-xs font-bold text-emerald-600 flex items-center gap-1.5">
              <Boxes className="w-3.5 h-3.5" /> OWNED INVENTORY
            </span>
            <span className="mono text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
              {inventoryCount} Items
            </span>
          </div>
          <div className="serif text-3xl font-medium text-[var(--ink)] tabular-nums">
            {formatCurrency(project.financialSummary.equipmentInventoryPrepCost)}
          </div>
          <p className="sans text-xs text-[var(--ink-muted)]">
            Warehouse QC, testing, prep and wear fee. Maximum profit capture.
          </p>
        </div>
      </div>

      {/* Equipment Financial Bar */}
      <div className="luxury-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center divide-x divide-[var(--ink-faint)] tabular-nums">
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">TOTAL BILLED</span>
          <span className="mono text-sm font-bold text-[var(--ink)]">
            {formatCurrency(project.financialSummary.equipmentClientRevenue)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">DIRECT GEAR COST</span>
          <span className="mono text-sm font-bold text-[var(--ink)]">
            {formatCurrency(project.financialSummary.equipmentDirectCost)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">GROSS GEAR PROFIT</span>
          <span className="mono text-sm font-bold text-emerald-700">
            {formatCurrency(project.financialSummary.equipmentGrossProfit)}
          </span>
        </div>
        <div>
          <span className="mono text-[10px] text-[var(--ink-muted)] block">EQUIPMENT MARGIN</span>
          <span className="mono text-sm font-bold text-[var(--accent)]">
            {formatPercent(project.financialSummary.equipmentMarginPercent)}
          </span>
        </div>
      </div>

      {/* Venue Electrical Power Draw & Distro Calculator */}
      {showPowerPlanner && (
        <PowerDrawPlanner
          projectName={project.name}
          venueName={project.venueName}
          equipment={items}
          onUpdateItem={handleUpdateItem}
          onClose={() => setShowPowerPlanner(false)}
          isReadOnly={isReadOnly}
        />
      )}

      {/* Inventory & Flown Weight Calculator */}
      {showWeightPlanner && (
        <FlownWeightPlanner
          projectName={project.name}
          venueName={project.venueName}
          equipment={items}
          onUpdateItem={handleUpdateItem}
          onClose={() => setShowWeightPlanner(false)}
          isReadOnly={isReadOnly}
        />
      )}

      {/* Wireless Microphone & RF Spectrum Coordinator */}
      {showRfPlanner && (
        <RfSpectrumPlanner
          projectName={project.name}
          venueName={project.venueName}
          city={project.city}
          equipment={items}
          rfPlan={project.rfPlan}
          onUpdateRfPlan={handleUpdateRfPlan}
          onClose={() => setShowRfPlanner(false)}
          isReadOnly={isReadOnly}
        />
      )}

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--ink-faint)] pb-3">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`mono text-[11px] px-3 py-1 rounded-full transition cursor-pointer ${
            selectedCategory === 'all'
              ? 'bg-[var(--ink)] text-white font-bold'
              : 'text-[var(--ink-muted)] hover:text-[var(--ink)] bg-white border border-[var(--ink-faint)]'
          }`}
        >
          All Items ({items.length})
        </button>
        {Object.entries(CATEGORY_LABELS).map(([catKey, label]) => {
          const count = items.filter((i) => i.category === catKey).length;
          if (count === 0 && selectedCategory !== catKey) return null;
          return (
            <button
              key={catKey}
              type="button"
              onClick={() => setSelectedCategory(catKey)}
              className={`mono text-[11px] px-3 py-1 rounded-full transition cursor-pointer ${
                selectedCategory === catKey
                  ? 'bg-[var(--accent)] text-white font-bold'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)] bg-white border border-[var(--ink-faint)]'
              }`}
            >
              {label.split(' ')[0]} ({count})
            </button>
          );
        })}
      </div>

      {/* Equipment Table */}
      <div className="luxury-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--bg)] text-[10px] font-bold text-[var(--ink-muted)] mono border-b border-[var(--ink-faint)]">
                <th className="py-3 px-4">Item & Specifications</th>
                <th className="py-3 px-2 text-center">Qty</th>
                <th className="py-3 px-2 text-center">Days</th>
                <th className="py-3 px-3 text-center">Sourcing Strategy</th>
                <th className="py-3 px-3 text-right">Direct Cost</th>
                <th className="py-3 px-3 text-right">Client Rate/Day</th>
                <th className="py-3 px-3 text-right">Total Invoiced</th>
                <th className="py-3 px-3 text-right">Margin</th>
                <th className="py-3 px-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--ink-faint)] text-xs">
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 px-6 text-center">
                    <p className="serif text-2xl text-slate-900 mb-1">No equipment items added yet</p>
                    <p className="sans text-xs text-slate-500 mb-4">
                      Apply a turnkey concert or corporate AV bundle, or add individual gear items to model margins.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowBundleLibrary(true)}
                        className="mono text-[11px] font-bold px-4 py-2 rounded-full border border-[var(--ink-faint)] bg-white text-[var(--ink)] hover:border-[var(--ink)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Browse Equipment Bundles</span>
                      </button>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => handleAddItem()}
                          className="accent-btn py-2 px-4 inline-flex"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add First Equipment Item</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
              {filteredItems.map((item) => {
                const days = item.showDays || project.showDays || 1;
                const qty = item.quantity || 1;

                let itemCost = 0;
                if (item.sourcing === 'rent') {
                  itemCost =
                    item.subrentDailyCost * (item.subrentVendorDays || days) * qty +
                    (item.subrentShippingPrep || 0);
                } else if (item.sourcing === 'buy') {
                  itemCost = item.allocatedShowCapEx || 0;
                  if (!itemCost && item.purchasePrice > 0) {
                    const useful = item.estimatedUsefulLifeShows || 10;
                    itemCost =
                      ((item.purchasePrice * (1 - (item.residualValuePercent || 0) / 100)) / useful) *
                      qty;
                  }
                } else {
                  itemCost = (item.inventoryPrepCost || 25) * qty;
                }

                const discount = (item.clientPackageDiscountPercent || 0) / 100;
                const itemRev = item.clientDailyRate * qty * days * (1 - discount);
                const itemProfit = itemRev - itemCost;
                const itemMargin = itemRev > 0 ? (itemProfit / itemRev) * 100 : 0;
                const powerSpec = resolveItemPowerSpec(item);
                const riggingSpec = resolveItemRiggingSpec(item);

                return (
                  <tr key={item.id} className="hover:bg-slate-50 transition">
                    <td className="py-3 px-4">
                      <input
                        type="text"
                        disabled={isReadOnly}
                        value={item.name}
                        onChange={(e) => handleUpdateItem({ ...item, name: e.target.value })}
                        className="font-semibold text-slate-900 bg-transparent w-full border-b border-transparent hover:border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)] disabled:opacity-80"
                      />
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="mono text-[9px] text-[var(--ink-muted)] shrink-0 tabular-nums">
                          {item.category} · {POWER_FEED_LABELS[powerSpec.feed].split(' ')[0]}{' '}
                          {POWER_FEED_LABELS[powerSpec.feed].split(' ')[1]} ·{' '}
                          {(powerSpec.ampsPerUnit * qty).toFixed(1)}A ·{' '}
                          {riggingSpec.isFlown ? 'Flown ' : ''}
                          {Math.round(riggingSpec.weightLbsPerUnit * qty).toLocaleString()} lbs
                        </span>
                        <input
                          type="text"
                          disabled={isReadOnly}
                          value={item.description || ''}
                          onChange={(e) =>
                            handleUpdateItem({ ...item, description: e.target.value })
                          }
                          className="sans text-[11px] text-[var(--ink-muted)] bg-transparent w-full border-b border-transparent hover:border-[var(--ink-faint)] focus:outline-none disabled:opacity-80"
                          placeholder="Technical notes..."
                        />
                      </div>
                    </td>

                    <td className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min="1"
                        disabled={isReadOnly}
                        value={item.quantity}
                        onChange={(e) =>
                          handleUpdateItem({
                            ...item,
                            quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                          })
                        }
                        className="mono tabular-nums text-xs font-bold text-center w-12 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-2 text-center">
                      <input
                        type="number"
                        min="1"
                        disabled={isReadOnly}
                        value={item.showDays}
                        onChange={(e) =>
                          handleUpdateItem({
                            ...item,
                            showDays: Math.max(1, parseInt(e.target.value, 10) || 1),
                          })
                        }
                        className="mono tabular-nums text-xs text-center w-10 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    {/* Sourcing Strategy */}
                    <td className="py-3 px-3 text-center">
                      <div className="inline-flex rounded-full bg-[var(--bg)] p-0.5 border border-[var(--ink-faint)]">
                        <button
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => handleToggleSourcing(item, 'rent')}
                          className={`mono text-[9px] px-2 py-0.5 rounded-full transition ${
                            item.sourcing === 'rent'
                              ? 'bg-amber-600 text-white font-bold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          Rent
                        </button>
                        <button
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => handleToggleSourcing(item, 'buy')}
                          className={`mono text-[9px] px-2 py-0.5 rounded-full transition ${
                            item.sourcing === 'buy'
                              ? 'bg-blue-600 text-white font-bold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          Buy
                        </button>
                        <button
                          type="button"
                          disabled={isReadOnly}
                          onClick={() => handleToggleSourcing(item, 'inventory')}
                          className={`mono text-[9px] px-2 py-0.5 rounded-full transition ${
                            item.sourcing === 'inventory'
                              ? 'bg-emerald-600 text-white font-bold'
                              : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                          }`}
                        >
                          Owned
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-right mono tabular-nums font-semibold text-slate-800">
                      {formatCurrency(itemCost)}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <input
                        type="number"
                        min="0"
                        disabled={isReadOnly}
                        value={item.clientDailyRate}
                        onChange={(e) =>
                          handleUpdateItem({
                            ...item,
                            clientDailyRate: Math.max(0, parseFloat(e.target.value) || 0),
                          })
                        }
                        className="mono tabular-nums text-xs font-bold text-right w-16 bg-transparent border-b border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
                      />
                    </td>

                    <td className="py-3 px-3 text-right mono tabular-nums font-bold text-slate-900">
                      {formatCurrency(itemRev)}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <span className="mono tabular-nums text-[10px] font-bold text-[var(--accent)]">
                        {formatPercent(itemMargin)}
                      </span>
                    </td>

                    <td className="py-3 px-2 text-center">
                      <button
                        type="button"
                        disabled={isReadOnly}
                        onClick={() => handleDeleteItem(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 transition disabled:opacity-40 cursor-pointer"
                        aria-label={`Remove ${item.name}`}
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

      {/* Create / Edit Bundle Modal */}
      {modalState && (
        <EquipmentBundleModal
          initialBundle={modalState.bundle}
          isNew={modalState.isNew}
          projectEquipment={items}
          onClose={() => setModalState(null)}
          onSave={handleSaveBundleFromModal}
        />
      )}
    </div>
  );
};
