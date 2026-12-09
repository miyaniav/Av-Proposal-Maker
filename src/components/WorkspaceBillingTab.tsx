import React, { useState } from 'react';
import {
  Building2,
  CreditCard,
  Users,
  Check,
  UserPlus,
  Trash2,
  ShieldCheck,
  Plus,
  Mail,
  X,
  Save,
  Sparkles,
  RotateCcw,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
  Lock,
} from 'lucide-react';
import {
  BillingCycle,
  Organization,
  OrganizationInvite,
  OrganizationMember,
  OrgRole,
  PlanId,
  UserMembership,
} from '../types/saas';
import { CompanyInfo } from '../types/project';
import { SAAS_PLANS, SAAS_PLANS_LIST } from '../data/plans';
import { StripeCheckoutModal, StripeCheckoutModalData } from './StripeCheckoutModal';

interface WorkspaceBillingTabProps {
  isSandbox: boolean;
  organization: Organization | null;
  memberships: UserMembership[];
  members: OrganizationMember[];
  invites: OrganizationInvite[];
  pendingUserInvites: OrganizationInvite[];
  projectsCount: number;
  currentUserId: string;
  currentUserRole: OrgRole;
  onSignIn: () => void;
  onSwitchOrg: (orgId: string) => void;
  onCreateOrg: (name: string) => Promise<void>;
  onStartStripeCheckout: (
    planId: PlanId,
    cycle: BillingCycle,
    uiMode?: 'elements' | 'hosted'
  ) => Promise<{
    sessionId: string;
    uiMode: 'elements' | 'hosted';
    clientSecret?: string;
    url?: string;
  }>;
  onVerifyStripeSession: (sessionId: string) => Promise<void>;
  onSyncStripeSubscription: () => Promise<void>;
  onCreateStripePortal: () => Promise<{ url: string }>;
  onUpdateBranding: (orgName: string, companyInfo: CompanyInfo) => Promise<void>;
  onInviteMember: (email: string, role: Exclude<OrgRole, 'owner'>) => Promise<void>;
  onRevokeInvite: (inviteId: string) => Promise<void>;
  onAcceptInvite: (invite: OrganizationInvite) => Promise<void>;
  onUpdateMemberRole: (memberId: string, role: OrgRole) => Promise<void>;
  onRemoveMember: (memberId: string) => Promise<void>;
  onClearWorkspaceData?: () => Promise<void>;
}

export const WorkspaceBillingTab: React.FC<WorkspaceBillingTabProps> = ({
  isSandbox,
  organization,
  memberships,
  members,
  invites,
  pendingUserInvites,
  projectsCount,
  currentUserId,
  currentUserRole,
  onSignIn,
  onSwitchOrg,
  onCreateOrg,
  onStartStripeCheckout,
  onVerifyStripeSession,
  onSyncStripeSubscription,
  onCreateStripePortal,
  onUpdateBranding,
  onInviteMember,
  onRevokeInvite,
  onAcceptInvite,
  onUpdateMemberRole,
  onRemoveMember,
  onClearWorkspaceData,
}) => {
  const [billingCycle, setBillingCycle] = useState<BillingCycle>(
    organization?.billingCycle || 'monthly'
  );
  const [newOrgName, setNewOrgName] = useState('');
  const [showCreateOrgModal, setShowCreateOrgModal] = useState(false);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<Exclude<OrgRole, 'owner'>>('producer');
  const [inviteBusy, setInviteBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const [stripeConfig, setStripeConfig] = useState<{
    configured: boolean;
    mode: 'live' | 'test' | 'unconfigured';
    secretKeyMode?: string;
    publishableKeyMode?: string;
    keyModeMismatch?: boolean;
    publishableKey: string;
    customCheckoutEnabled: boolean;
    webhookConfigured: boolean;
    stripeApiReachable?: boolean;
    stripeApiError?: string | null;
    configuredPrices?: {
      starterMonthly: boolean;
      proMonthly: boolean;
      proAnnual: boolean;
      enterpriseMonthly: boolean;
      enterpriseAnnual: boolean;
    };
  } | null>(null);
  const [checkoutBusyPlanId, setCheckoutBusyPlanId] = useState<PlanId | null>(null);
  const [checkoutModal, setCheckoutModal] = useState<StripeCheckoutModalData | null>(null);
  const [verifyingSession, setVerifyingSession] = useState(false);
  const [syncingSubscription, setSyncingSubscription] = useState(false);
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalUrl, setPortalUrl] = useState<string | null>(null);

  const [orgNameDraft, setOrgNameDraft] = useState(organization?.name || 'My Production Studio');
  const [brandingDraft, setBrandingDraft] = useState<CompanyInfo>(
    organization?.companyInfo || {
      companyName: 'My Production Studio',
      tagline: '',
      contactName: '',
      contactEmail: '',
      contactPhone: '',
      website: '',
      address: '',
      certifications: [],
      references: [],
    }
  );
  const [savingBranding, setSavingBranding] = useState(false);

  React.useEffect(() => {
    if (organization) {
      setOrgNameDraft(organization.name);
      setBrandingDraft(organization.companyInfo);
      setBillingCycle(organization.billingCycle);
    }
  }, [organization]);

  React.useEffect(() => {
    let mounted = true;
    fetch('/api/stripe/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data) {
          setStripeConfig({
            configured: Boolean(data.configured),
            mode: data.mode || 'unconfigured',
            secretKeyMode: data.secretKeyMode,
            publishableKeyMode: data.publishableKeyMode,
            keyModeMismatch: Boolean(data.keyModeMismatch),
            publishableKey: String(data.publishableKey || ''),
            customCheckoutEnabled: Boolean(data.customCheckoutEnabled),
            webhookConfigured: Boolean(data.webhookConfigured),
            stripeApiReachable: Boolean(data.stripeApiReachable),
            stripeApiError: data.stripeApiError || null,
            configuredPrices: data.configuredPrices,
          });
        }
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleConfirmResetWorkspace = async () => {
    if (!onClearWorkspaceData) return;
    setResetBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onClearWorkspaceData();
      setConfirmReset(false);
      setStatusMessage('All workspace projects, snapshots, and branding were cleared to a clean slate.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to clear workspace data.');
    } finally {
      setResetBusy(false);
    }
  };

  if (isSandbox || !organization) {
    return (
      <div className="container max-w-5xl mx-auto space-y-8">
        <div>
          <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
            Phase 09 / Cloud Workspace & SaaS Billing
          </p>
          <div className="border-b-2 border-[var(--ink)] pb-4">
            <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
              Workspace, Team & Subscription
            </h1>
          </div>
        </div>

        <div className="luxury-card p-10 space-y-6 bg-white">
          <div className="space-y-2 max-w-2xl">
            <span className="mono text-xs font-bold text-[var(--accent)]">
              CLOUD WORKSPACE REQUIRED
            </span>
            <h2 className="serif text-3xl font-semibold text-slate-950">
              Connect your Google workspace account to manage teams and billing.
            </h2>
            <p className="sans text-sm text-slate-600 leading-relaxed">
              Sign in with Google to initialize your multi-tenant Firestore organization, invite estimators and producers with role-based permissions, publish white-label client proposal portals, and manage your Stripe subscription plan.
            </p>
          </div>

          <button onClick={onSignIn} className="accent-btn">
            <Sparkles className="w-4 h-4" />
            <span>Connect Google Account & Sync Cloud</span>
          </button>
        </div>

        {onClearWorkspaceData && (
          <div className="luxury-card p-8 bg-white border border-rose-200/70 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="serif text-2xl font-semibold text-slate-950">
                  Reset Local Workspace Cache
                </h3>
                <p className="sans text-xs text-slate-600 leading-relaxed">
                  Clear locally cached browser state before reconnecting to your cloud studio.
                </p>
              </div>
            </div>

            {statusMessage && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800">
                {statusMessage}
              </div>
            )}

            {confirmReset ? (
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={resetBusy}
                  onClick={handleConfirmResetWorkspace}
                  className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white mono text-xs font-bold transition cursor-pointer"
                >
                  {resetBusy ? 'Clearing...' : 'Confirm Clear Local Cache'}
                </button>
                <button
                  type="button"
                  disabled={resetBusy}
                  onClick={() => setConfirmReset(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:text-slate-950 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-5 py-2.5 rounded-full border border-rose-300 text-rose-700 hover:bg-rose-50 mono text-xs font-bold transition inline-flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear Local Cache</span>
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  const canManage = currentUserRole === 'owner';
  const currentPlan = SAAS_PLANS[organization.planId] || SAAS_PLANS.starter;

  const projectPct = Math.min(100, Math.round((projectsCount / Math.max(1, organization.maxProjects)) * 100));
  const seatsPct = Math.min(100, Math.round((members.length / Math.max(1, organization.maxSeats)) * 100));
  const aiPct = Math.min(
    100,
    Math.round((organization.aiGenerationsUsed / Math.max(1, organization.aiGenerationsLimit)) * 100)
  );

  const handleSaveBranding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSavingBranding(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onUpdateBranding(orgNameDraft, {
        ...brandingDraft,
        companyName: orgNameDraft,
      });
      setStatusMessage('Organization branding updated and synced to all proposals.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save branding.');
    } finally {
      setSavingBranding(false);
    }
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !inviteEmail.trim()) return;
    if (members.length + invites.filter((i) => i.status === 'pending').length >= organization.maxSeats) {
      setErrorMessage(`Seat limit reached (${organization.maxSeats} seats on ${currentPlan.name}). Upgrade your plan to invite additional team members.`);
      return;
    }
    setInviteBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onInviteMember(inviteEmail.trim(), inviteRole);
      setInviteEmail('');
      setStatusMessage('Team invitation created. The colleague can accept it upon signing in with their Google email.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create invite.');
    } finally {
      setInviteBusy(false);
    }
  };

  const handlePlanChange = async (planId: PlanId) => {
    if (!canManage) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setCheckoutBusyPlanId(planId);
    try {
      const preferredMode: 'elements' | 'hosted' =
        stripeConfig?.customCheckoutEnabled &&
        (stripeConfig?.publishableKey || import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY)
          ? 'elements'
          : 'hosted';
      const session = await onStartStripeCheckout(planId, billingCycle, preferredMode);
      setCheckoutModal({
        planId,
        cycle: billingCycle,
        sessionId: session.sessionId,
        uiMode: session.uiMode,
        clientSecret: session.clientSecret,
        url: session.url,
        publishableKey: stripeConfig?.publishableKey || '',
      });
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to initiate Stripe Checkout.');
    } finally {
      setCheckoutBusyPlanId(null);
    }
  };

  const handleVerifyCheckoutModal = async (sessionId: string) => {
    if (!checkoutModal) return;
    setVerifyingSession(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onVerifyStripeSession(sessionId);
      const activatedPlan = SAAS_PLANS[checkoutModal.planId];
      setStatusMessage(
        `Payment verified! Subscription activated on ${activatedPlan.name} (${checkoutModal.cycle}).`
      );
      setCheckoutModal(null);
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not verify Stripe payment status yet.');
    } finally {
      setVerifyingSession(false);
    }
  };

  const handleSyncSubscriptionClick = async () => {
    setSyncingSubscription(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await onSyncStripeSubscription();
      setStatusMessage('Subscription status synced from Stripe.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to sync subscription from Stripe.');
    } finally {
      setSyncingSubscription(false);
    }
  };

  const handlePreparePortalClick = async () => {
    setPortalBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const { url } = await onCreateStripePortal();
      setPortalUrl(url);
      setStatusMessage('Stripe Billing Portal link ready below.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not generate Stripe Billing Portal link.');
    } finally {
      setPortalBusy(false);
    }
  };

  const handleCreateOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    try {
      await onCreateOrg(newOrgName.trim());
      setNewOrgName('');
      setShowCreateOrgModal(false);
      setStatusMessage('New studio workspace created.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to create workspace.');
    }
  };

  return (
    <div className="container max-w-6xl mx-auto space-y-10">
      {/* Header */}
      <div>
        <p className="mono text-xs font-bold text-[var(--accent)] mb-2 tracking-widest">
          Phase 09 / Multi-Tenant SaaS Administration
        </p>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] pb-4">
          <div>
            <h1 className="serif text-3xl sm:text-5xl font-medium text-[var(--ink)]">
              {organization.name}
            </h1>
            <p className="sans text-xs text-[var(--ink-muted)] mt-1">
              Workspace Plan: <strong className="text-slate-900">{currentPlan.name}</strong> · Role: <strong className="uppercase text-[var(--accent)]">{currentUserRole}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {memberships.length > 1 && (
              <select
                value={organization.id}
                onChange={(e) => onSwitchOrg(e.target.value)}
                className="mono text-xs bg-white border border-[var(--ink-faint)] rounded px-3 py-1.5 cursor-pointer"
              >
                {memberships.map((m) => (
                  <option key={m.orgId} value={m.orgId}>
                    {m.orgName} ({m.role})
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowCreateOrgModal(true)}
              className="accent-btn-dark py-2 px-4 text-xs whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Studio</span>
            </button>
          </div>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded text-xs text-emerald-800 flex items-center justify-between">
          <span>{statusMessage}</span>
          <button onClick={() => setStatusMessage(null)} className="text-emerald-700 hover:text-emerald-950">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800 flex items-center justify-between">
          <span>{errorMessage}</span>
          <button onClick={() => setErrorMessage(null)} className="text-rose-700 hover:text-rose-950">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Pending Invites for Current User */}
      {pendingUserInvites.length > 0 && (
        <div className="luxury-card p-6 bg-indigo-50/60 border border-indigo-200 space-y-3">
          <span className="mono text-xs font-bold text-[var(--accent)] block">
            PENDING WORKSPACE INVITATIONS ({pendingUserInvites.length})
          </span>
          <div className="space-y-2">
            {pendingUserInvites.map((inv) => (
              <div
                key={inv.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3 bg-white rounded border border-indigo-100"
              >
                <div className="text-xs">
                  <strong className="text-slate-900">{inv.orgName}</strong> invited you as{' '}
                  <span className="mono font-bold text-[var(--accent)]">{inv.role}</span>
                </div>
                <button
                  onClick={() => onAcceptInvite(inv)}
                  className="accent-btn py-1.5 px-4 text-xs"
                >
                  Accept & Switch Workspace
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Usage & Quota Telemetry Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="luxury-card p-6 space-y-3 bg-white">
          <div className="flex justify-between items-baseline">
            <span className="mono text-[10px] font-bold text-[var(--ink-muted)]">ACTIVE PROJECTS</span>
            <span className="mono text-xs font-bold tabular-nums text-slate-900">
              {projectsCount} / {organization.maxProjects}
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-[var(--accent)]" style={{ width: `${projectPct}%` }} />
          </div>
          <p className="sans text-xs text-slate-600">Cloud-synced budgets & schedules</p>
        </div>

        <div className="luxury-card p-6 space-y-3 bg-white">
          <div className="flex justify-between items-baseline">
            <span className="mono text-[10px] font-bold text-[var(--ink-muted)]">TEAM SEATS</span>
            <span className="mono text-xs font-bold tabular-nums text-slate-900">
              {members.length} / {organization.maxSeats}
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-600" style={{ width: `${seatsPct}%` }} />
          </div>
          <p className="sans text-xs text-slate-600">Producers, estimators & viewers</p>
        </div>

        <div className="luxury-card p-6 space-y-3 bg-white">
          <div className="flex justify-between items-baseline">
            <span className="mono text-[10px] font-bold text-[var(--ink-muted)]">AI GENERATION QUOTA</span>
            <span className="mono text-xs font-bold tabular-nums text-slate-900">
              {organization.aiGenerationsUsed} / {organization.aiGenerationsLimit}
            </span>
          </div>
          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-amber-600" style={{ width: `${aiPct}%` }} />
          </div>
          <p className="sans text-xs text-slate-600">Gemini Thinking proposals & audits</p>
        </div>
      </div>

      {/* Subscription Plan Management (Stripe Checkout) */}
      <div className="luxury-card p-8 bg-white space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--ink-faint)] pb-4">
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="serif text-2xl font-semibold text-slate-950">Subscription & Plan Tiers</h2>
                {stripeConfig && (
                  <span
                    className={`mono text-[10px] font-bold px-2 py-0.5 rounded ${
                      stripeConfig.configured
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {stripeConfig.configured
                      ? `STRIPE ${stripeConfig.mode.toUpperCase()} CHECKOUT`
                      : 'STRIPE KEY REQUIRED'}
                  </span>
                )}
              </div>
              <p className="sans text-xs text-slate-600 mt-0.5">
                Status:{' '}
                <strong
                  className={`uppercase ${
                    organization.subscriptionStatus === 'active'
                      ? 'text-emerald-700'
                      : organization.subscriptionStatus === 'past_due' ||
                        organization.subscriptionStatus === 'canceled'
                      ? 'text-rose-700'
                      : 'text-[var(--accent)]'
                  }`}
                >
                  {organization.subscriptionStatus}
                </strong>
                {organization.currentPeriodEnd && (
                  <span>
                    {' '}
                    · Renews {new Date(organization.currentPeriodEnd).toLocaleDateString()}
                  </span>
                )}{' '}
                · Hosted Stripe Checkout subscriptions.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {canManage && organization.stripeSubscriptionId && (
              <button
                type="button"
                disabled={syncingSubscription}
                onClick={handleSyncSubscriptionClick}
                className="px-3 py-1.5 rounded border border-[var(--ink-faint)] bg-[var(--bg)] hover:bg-white mono text-[10px] font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${syncingSubscription ? 'animate-spin' : ''}`} />
                <span>{syncingSubscription ? 'Syncing...' : 'Sync Status'}</span>
              </button>
            )}

            {canManage && organization.stripeCustomerId && !portalUrl && (
              <button
                type="button"
                disabled={portalBusy}
                onClick={handlePreparePortalClick}
                className="px-3 py-1.5 rounded border border-[var(--ink-faint)] bg-[var(--bg)] hover:bg-white mono text-[10px] font-bold text-[var(--accent)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ExternalLink className="w-3 h-3" />
                <span>{portalBusy ? 'Preparing...' : 'Manage Billing'}</span>
              </button>
            )}

            {portalUrl && (
              <a
                href={portalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded bg-[var(--accent)] text-white mono text-[10px] font-bold inline-flex items-center gap-1.5 hover:opacity-90"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Open Stripe Portal</span>
              </a>
            )}

            <div className="flex items-center gap-1 p-1 bg-[var(--bg)] border border-[var(--ink-faint)] rounded-lg">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`px-3 py-1 text-xs rounded transition cursor-pointer ${
                  billingCycle === 'monthly' ? 'bg-white font-semibold shadow-sm' : 'text-slate-600'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`px-3 py-1 text-xs rounded transition cursor-pointer ${
                  billingCycle === 'annual' ? 'bg-white font-semibold shadow-sm' : 'text-slate-600'
                }`}
              >
                Annual billing
              </button>
            </div>
          </div>
        </div>

        {stripeConfig && !stripeConfig.configured && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Stripe Checkout configuration required:</strong> Add{' '}
              <code className="mono bg-amber-100 px-1 rounded">STRIPE_SECRET_KEY</code> (and{' '}
              <code className="mono bg-amber-100 px-1 rounded">STRIPE_WEBHOOK_SECRET</code> for automatic webhook renewals) in{' '}
              <strong>Settings → Secrets</strong> to process live or test subscription payments.
            </div>
          </div>
        )}

        {stripeConfig && stripeConfig.configured && (stripeConfig.keyModeMismatch || stripeConfig.stripeApiError) && (
          <div className="p-3.5 bg-rose-50 border border-rose-200 rounded text-xs text-rose-900 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              {stripeConfig.keyModeMismatch && (
                <div>
                  <strong className="font-semibold">Stripe key mode mismatch:</strong>{' '}
                  <code className="mono bg-rose-100 px-1 rounded">STRIPE_SECRET_KEY</code> is in{' '}
                  <strong>{stripeConfig.secretKeyMode}</strong> mode while{' '}
                  <code className="mono bg-rose-100 px-1 rounded">STRIPE_PUBLISHABLE_KEY</code> is in{' '}
                  <strong>{stripeConfig.publishableKeyMode}</strong> mode. Both keys must match (both{' '}
                  <code className="mono">live</code> or both <code className="mono">test</code>) for Checkout Elements to work.
                </div>
              )}
              {stripeConfig.stripeApiError && (
                <div>
                  <strong className="font-semibold">Stripe API error:</strong> {stripeConfig.stripeApiError}
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAAS_PLANS_LIST.map((plan) => {
            const isCurrentActive =
              organization.planId === plan.id &&
              organization.billingCycle === billingCycle &&
              organization.subscriptionStatus === 'active' &&
              Boolean(organization.stripeSubscriptionId);
            const annualUnavailable = billingCycle === 'annual' && plan.annualAvailable === false;
            const price = billingCycle === 'annual' ? plan.annualPricePerMonth : plan.monthlyPrice;
            const annualTotal = plan.annualPricePerMonth * 12;
            const isBusy = checkoutBusyPlanId === plan.id;

            return (
              <div
                key={plan.id}
                className={`p-6 rounded border flex flex-col justify-between space-y-5 ${
                  organization.planId === plan.id
                    ? 'border-[var(--accent)] bg-[var(--bg)]'
                    : 'border-[var(--ink-faint)] bg-white'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="serif text-2xl font-semibold text-slate-950">{plan.name}</h3>
                    {organization.planId === plan.id && (
                      <span className="mono text-[10px] font-bold text-[var(--accent)]">
                        {organization.stripeSubscriptionId ? 'SUBSCRIBED' : 'CURRENT TIER'}
                      </span>
                    )}
                  </div>
                  <div className="serif text-4xl font-semibold text-slate-950 tabular-nums">
                    {annualUnavailable ? 'Not available' : `$${price}`}
                    {!annualUnavailable && <span className="sans text-xs font-normal text-slate-600"> / mo</span>}
                  </div>
                  {billingCycle === 'annual' && (
                    <p className="mono text-[10px] text-slate-500">
                      {annualUnavailable ? 'Annual billing is not available for this tier.' : `Billed $${annualTotal} annually via Stripe`}
                    </p>
                  )}
                  <div className="space-y-1.5 pt-2 border-t border-[var(--ink-faint)] text-xs text-slate-700">
                    {plan.features.slice(0, 4).map((f, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-[var(--accent)] shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canManage || isCurrentActive || isBusy || annualUnavailable}
                  onClick={() => handlePlanChange(plan.id)}
                  className={
                    isCurrentActive
                      ? 'px-4 py-2 rounded-full bg-slate-200 text-slate-600 mono text-[11px] font-bold w-full cursor-default'
                      : 'accent-btn w-full justify-center'
                  }
                >
                  {annualUnavailable
                    ? 'Monthly billing only'
                    : isBusy
                    ? 'Creating Checkout...'
                    : isCurrentActive
                    ? 'Active Subscription'
                    : !canManage
                    ? 'Owner Required'
                    : organization.stripeSubscriptionId
                    ? `Switch to ${plan.name}`
                    : `Subscribe to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Team Members & RBAC + White-Label Branding Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Team Members & Invites */}
        <div className="luxury-card p-8 bg-white space-y-6">
          <div className="flex items-center gap-2.5 border-b border-[var(--ink-faint)] pb-4">
            <Users className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="serif text-2xl font-semibold text-slate-950">Team & Role Permissions</h2>
              <p className="sans text-xs text-slate-600">
                Invite producers, estimators, or read-only stakeholders.
              </p>
            </div>
          </div>

          {/* Invite Form */}
          {canManage && (
            <form onSubmit={handleSendInvite} className="flex flex-wrap gap-2">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@company.com"
                className="flex-1 min-w-[180px] text-xs bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2 focus:outline-none focus:border-[var(--accent)]"
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as Exclude<OrgRole, 'owner'>)}
                className="mono text-[11px] bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-2.5 py-2"
              >
                <option value="producer">Producer (Full Edit)</option>
                <option value="estimator">Estimator (Quotes)</option>
                <option value="viewer">Viewer (Read Only)</option>
              </select>
              <button
                type="submit"
                disabled={inviteBusy}
                className="accent-btn py-2 px-4 text-xs"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>{inviteBusy ? 'Inviting...' : 'Invite'}</span>
              </button>
            </form>
          )}

          {/* Active Members Table */}
          <div className="divide-y divide-[var(--ink-faint)]">
            {members.map((m) => (
              <div key={m.uid} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-950 truncate">{m.displayName}</p>
                  <p className="text-slate-500 truncate">{m.email}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {canManage && m.uid !== currentUserId ? (
                    <>
                      <select
                        value={m.role}
                        onChange={(e) => onUpdateMemberRole(m.uid, e.target.value as OrgRole)}
                        className="mono text-[10px] bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-2 py-1"
                      >
                        <option value="owner">Owner</option>
                        <option value="producer">Producer</option>
                        <option value="estimator">Estimator</option>
                        <option value="viewer">Viewer</option>
                      </select>
                      <button
                        onClick={() => onRemoveMember(m.uid)}
                        title="Remove member"
                        className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <span className="mono text-[10px] font-bold text-[var(--accent)] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {m.role}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pending Invites List */}
          {invites.filter((i) => i.status === 'pending').length > 0 && (
            <div className="pt-4 border-t border-[var(--ink-faint)] space-y-2">
              <span className="mono text-[10px] font-bold text-[var(--ink-muted)] block">
                PENDING INVITATIONS
              </span>
              {invites
                .filter((i) => i.status === 'pending')
                .map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between gap-2 text-xs py-1.5"
                  >
                    <div className="flex items-center gap-2 text-slate-700 truncate">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{inv.email}</span>
                      <span className="text-slate-400">·</span>
                      <span className="mono text-[10px]">{inv.role}</span>
                    </div>
                    {canManage && (
                      <button
                        onClick={() => onRevokeInvite(inv.id)}
                        className="mono text-[10px] text-rose-700 hover:underline shrink-0"
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>

        {/* White-Label Company Branding */}
        <form onSubmit={handleSaveBranding} className="luxury-card p-8 bg-white space-y-5">
          <div className="flex items-center gap-2.5 border-b border-[var(--ink-faint)] pb-4">
            <Building2 className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="serif text-2xl font-semibold text-slate-950">White-Label Proposal Profile</h2>
              <p className="sans text-xs text-slate-600">
                Appears on client cover pages, LOIs, and shared portal links.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2 space-y-1">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                PRODUCTION COMPANY NAME
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={orgNameDraft}
                onChange={(e) => setOrgNameDraft(e.target.value)}
                className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                TAGLINE / POSITIONING
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={brandingDraft.tagline}
                onChange={(e) => setBrandingDraft({ ...brandingDraft, tagline: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                PRIMARY PRODUCER NAME
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={brandingDraft.contactName}
                onChange={(e) => setBrandingDraft({ ...brandingDraft, contactName: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                CONTACT EMAIL
              </label>
              <input
                type="email"
                disabled={!canManage}
                value={brandingDraft.contactEmail}
                onChange={(e) => setBrandingDraft({ ...brandingDraft, contactEmail: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                PHONE NUMBER
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={brandingDraft.contactPhone}
                onChange={(e) => setBrandingDraft({ ...brandingDraft, contactPhone: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="space-y-1">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                WEBSITE
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={brandingDraft.website}
                onChange={(e) => setBrandingDraft({ ...brandingDraft, website: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                HEADQUARTERS ADDRESS
              </label>
              <input
                type="text"
                disabled={!canManage}
                value={brandingDraft.address}
                onChange={(e) => setBrandingDraft({ ...brandingDraft, address: e.target.value })}
                className="w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          {canManage && (
            <div className="pt-2 flex justify-end">
              <button type="submit" disabled={savingBranding} className="accent-btn">
                <Save className="w-3.5 h-3.5" />
                <span>{savingBranding ? 'Saving...' : 'Save Studio Profile'}</span>
              </button>
            </div>
          )}
        </form>
      </div>

      {/* Data Hygiene & Workspace Reset */}
      {canManage && onClearWorkspaceData && (
        <div className="luxury-card p-8 bg-white border border-rose-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-start gap-3 max-w-2xl">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="serif text-2xl font-semibold text-slate-950">
                Reset Workspace & Clear All Cloud Data
              </h3>
              <p className="sans text-xs text-slate-600 leading-relaxed">
                Permanently delete all projects, budget snapshots, and published client proposal links in this workspace, clear browser cache, and restore neutral white-label defaults for clean handoff.
              </p>
            </div>
          </div>

          <div className="shrink-0">
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={resetBusy}
                  onClick={handleConfirmResetWorkspace}
                  className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white mono text-xs font-bold transition cursor-pointer whitespace-nowrap"
                >
                  {resetBusy ? 'Resetting...' : 'Confirm Permanent Wipe'}
                </button>
                <button
                  type="button"
                  disabled={resetBusy}
                  onClick={() => setConfirmReset(false)}
                  className="px-4 py-2 text-xs text-slate-600 hover:text-slate-950 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="px-5 py-2.5 rounded-full border border-rose-300 text-rose-700 hover:bg-rose-50 mono text-xs font-bold transition inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear All Workspace Data</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Create New Organization Modal */}
      {showCreateOrgModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateOrgSubmit}
            className="luxury-card w-full max-w-md p-6 bg-white space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-3">
              <h3 className="serif text-2xl font-semibold text-slate-950">
                Create New Studio Workspace
              </h3>
              <button
                type="button"
                onClick={() => setShowCreateOrgModal(false)}
                className="p-1 text-slate-400 hover:text-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              <label className="mono text-[10px] font-bold text-[var(--ink-muted)]">
                PRODUCTION COMPANY / DIVISION NAME
              </label>
              <input
                type="text"
                required
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="e.g., West Coast Touring Division"
                className="w-full text-sm bg-[var(--bg)] border border-[var(--ink-faint)] rounded px-3 py-2.5 focus:outline-none focus:border-[var(--accent)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateOrgModal(false)}
                className="px-4 py-2 text-xs text-slate-600 hover:text-slate-950"
              >
                Cancel
              </button>
              <button type="submit" className="accent-btn">
                Create Workspace
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stripe Checkout Modal (CheckoutElementsProvider or Hosted Link Fallback) */}
      {checkoutModal && (
        <StripeCheckoutModal
          checkoutData={checkoutModal}
          verifyingSession={verifyingSession}
          onClose={() => setCheckoutModal(null)}
          onVerifySession={handleVerifyCheckoutModal}
        />
      )}
    </div>
  );
};
