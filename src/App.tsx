/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  FileText,
  Layers,
  Users,
  Truck,
  PieChart,
  Calculator,
  Menu,
  X,
  Plus,
  History,
  Calendar as CalendarIcon,
  Building2,
  Wrench,
} from 'lucide-react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { EquipmentBundle, EventProject, ProjectSnapshot, CompanyInfo } from './types/project';
import {
  BillingCycle,
  Organization,
  OrganizationInvite,
  OrganizationMember,
  OrgRole,
  PlanId,
  StripeBillingMetadata,
  UserMembership,
} from './types/saas';
import { createBlankProject } from './data/presets';
import { SAAS_PLANS } from './data/plans';
import { calculateProjectFinancials, formatCurrency, formatPercent } from './utils/calculator';
import { auth, googleProvider } from './lib/firebase';
import {
  acceptOrgInvite,
  clearOrganizationWorkspaceData,
  createNewOrganization,
  createProjectInCloud,
  deleteEquipmentBundleInCloud,
  deleteProjectInCloud,
  ensureUserAndWorkspaces,
  incrementOrganizationAiUsage,
  inviteOrgMember,
  loadOrganizationWorkspace,
  publishClientProposalPortal,
  removeOrgMember,
  revokeOrgInvite,
  saveEquipmentBundleInCloud,
  saveSnapshotInCloud,
  setActiveOrganizationForUser,
  updateOrganizationBranding,
  updateOrganizationPlan,
  updateOrgMemberRole,
  updateProjectInCloud,
} from './services/saasStore';
import { Header } from './components/Header';
import { ProjectOverviewTab } from './components/ProjectOverviewTab';
import { EquipmentTab } from './components/EquipmentTab';
import { LaborTab } from './components/LaborTab';
import { TravelTab } from './components/TravelTab';
import { FinancialSummaryTab } from './components/FinancialSummaryTab';
import { ProposalStudioTab } from './components/ProposalStudioTab';
import { VersionsTab } from './components/VersionsTab';
import { ResourceCalendarTab } from './components/ResourceCalendarTab';
import { WorkspaceBillingTab } from './components/WorkspaceBillingTab';
import { ToolsTab } from './components/ToolsTab';
import { SaaSLandingView } from './components/SaaSLandingView';
import { ClientProposalPortal } from './components/ClientProposalPortal';
import { SaveSnapshotModal } from './components/SaveSnapshotModal';
import { PrintProposalView } from './components/PrintProposalView';
import { AIAdvisorDrawer } from './components/AIAdvisorDrawer';

type ActiveTab =
  | 'overview'
  | 'equipment'
  | 'labor'
  | 'travel'
  | 'financial'
  | 'proposal'
  | 'versions'
  | 'calendar'
  | 'workspace'
  | 'tools';

const LOCAL_STORAGE_KEY = 'av_studio_projects_v1';
const LEGACY_LOCAL_STORAGE_KEY = 'in_the_wind_av_projects_v1';

export default function App() {
  // Check URL for shared client proposal portal (?proposal=...)
  const [sharedProposalId, setSharedProposalId] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get('proposal');
    } catch {
      return null;
    }
  });

  // Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Multi-Tenant SaaS Organization State
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [memberships, setMemberships] = useState<UserMembership[]>([]);
  const [members, setMembers] = useState<OrganizationMember[]>([]);
  const [invites, setInvites] = useState<OrganizationInvite[]>([]);
  const [pendingUserInvites, setPendingUserInvites] = useState<OrganizationInvite[]>([]);
  const [customBundles, setCustomBundles] = useState<EquipmentBundle[]>([]);

  // Projects State (Firestore-backed cloud workspace)
  const [projects, setProjects] = useState<EventProject[]>(() => {
    try {
      localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // Ignore storage cleanup failures
    }
    return [createBlankProject()];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    return projects[0]?.id || '';
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [showAIAdvisor, setShowAIAdvisor] = useState<boolean>(false);
  const [showSaveSnapshotModal, setShowSaveSnapshotModal] = useState<boolean>(false);
  const [advisorInitialQuery, setAdvisorInitialQuery] = useState<string>('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [pendingStripeReturn, setPendingStripeReturn] = useState<{
    status: 'success' | 'cancel' | 'portal_return';
    sessionId: string | null;
    orgId: string | null;
  } | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const status = params.get('stripe_status');
      if (status === 'success' || status === 'cancel' || status === 'portal_return') {
        return {
          status,
          sessionId: params.get('session_id'),
          orgId: params.get('org_id'),
        };
      }
    } catch {
      // Ignore query parse failures
    }
    return null;
  });

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      if (user) {
        setAuthError(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Load multi-tenant workspace when signed in
  const uid = currentUser?.uid || '';
  useEffect(() => {
    if (!authReady || !uid || !currentUser) return;
    let active = true;

    const initWorkspace = async () => {
      setWorkspaceLoading(true);
      try {
        const { profile, memberships: userMems, pendingInvites } =
          await ensureUserAndWorkspaces(currentUser);
        if (!active) return;

        setMemberships(userMems);
        setPendingUserInvites(pendingInvites);

        const targetOrgId =
          profile.activeOrgId && userMems.some((m) => m.orgId === profile.activeOrgId)
            ? profile.activeOrgId
            : userMems[0]?.orgId;

        if (targetOrgId) {
          const ws = await loadOrganizationWorkspace(targetOrgId);
          if (!active) return;
          setOrganization(ws.organization);
          setMembers(ws.members);
          setInvites(ws.invites);
          setCustomBundles(ws.equipmentBundles);
          if (ws.projects.length > 0) {
            setProjects(ws.projects);
            setActiveProjectId(ws.projects[0].id);
          } else {
            const starterProj = createBlankProject(ws.organization.companyInfo);
            starterProj.orgId = ws.organization.id;
            await createProjectInCloud(ws.organization.id, starterProj, uid);
            if (!active) return;
            setProjects([starterProj]);
            setActiveProjectId(starterProj.id);
          }
        }
      } catch (err: any) {
        console.error('Failed to initialize workspace:', err);
        if (active) {
          setBannerMessage(err.message || 'Unable to load workspace from cloud.');
        }
      } finally {
        if (active) setWorkspaceLoading(false);
      }
    };

    initWorkspace();
    return () => {
      active = false;
    };
  }, [authReady, uid]);

  useEffect(() => {
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, []);

  // Process Stripe Checkout / Billing Portal redirect parameters once authenticated workspace loads
  useEffect(() => {
    if (!authReady || !currentUser || !organization || !pendingStripeReturn) return;
    const ret = pendingStripeReturn;
    setPendingStripeReturn(null);
    setActiveTab('workspace');

    try {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete('stripe_status');
      cleanUrl.searchParams.delete('session_id');
      cleanUrl.searchParams.delete('org_id');
      window.history.replaceState({}, '', cleanUrl.toString());
    } catch {
      // Ignore URL cleanup errors
    }

    const runReturnSync = async () => {
      const targetOrgId = ret.orgId || organization.id;
      if (ret.status === 'cancel') {
        setBannerMessage('Stripe Checkout was canceled. Your workspace subscription remains unchanged.');
        return;
      }

      if (ret.status === 'success' && ret.sessionId) {
        try {
          const idToken = await currentUser.getIdToken();
          const res = await fetch('/api/stripe/verify-session', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              sessionId: ret.sessionId,
              orgId: targetOrgId,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) {
            throw new Error(data.error || 'Could not verify completed Stripe Checkout session.');
          }
          await handleUpdatePlan(data.planId, data.billingCycle, {
            subscriptionStatus: data.subscriptionStatus,
            stripeCustomerId: data.stripeCustomerId,
            stripeSubscriptionId: data.stripeSubscriptionId,
            stripeCheckoutSessionId: data.stripeCheckoutSessionId,
            currentPeriodEnd: data.currentPeriodEnd,
          });
          setBannerMessage(
            `Subscription activated: ${SAAS_PLANS[data.planId as PlanId]?.name || data.planId} (${data.billingCycle}).`
          );
        } catch (err: any) {
          setBannerMessage(err.message || 'Unable to confirm Stripe payment.');
        }
        return;
      }

      if (ret.status === 'portal_return' && organization.stripeSubscriptionId) {
        try {
          const idToken = await currentUser.getIdToken();
          const res = await fetch('/api/stripe/sync-subscription', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              orgId: targetOrgId,
              stripeSubscriptionId: organization.stripeSubscriptionId,
            }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            await handleUpdatePlan(data.planId, data.billingCycle, {
              subscriptionStatus: data.subscriptionStatus,
              stripeCustomerId: data.stripeCustomerId,
              stripeSubscriptionId: data.stripeSubscriptionId,
              currentPeriodEnd: data.currentPeriodEnd,
            });
            setBannerMessage(
              `Billing updated: ${SAAS_PLANS[data.planId as PlanId]?.name || data.planId} (${data.subscriptionStatus}).`
            );
          }
        } catch {
          // Non-fatal on portal return
        }
      }
    };

    runReturnSync();
  }, [authReady, currentUser, organization, pendingStripeReturn]);

  const currentProject =
    projects.find((p) => p.id === activeProjectId) || projects[0] || createBlankProject();

  const currentUserRole: OrgRole =
    members.find((m) => m.uid === uid)?.role ||
    (organization?.ownerId === uid ? 'owner' : 'producer');

  const isReadOnlyRole = Boolean(currentUser && organization && currentUserRole === 'viewer');

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      console.error('Google sign-in error:', err);
      setAuthError(err.message || 'Sign-in was cancelled or blocked.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setOrganization(null);
    setMemberships([]);
    setMembers([]);
    setInvites([]);
    setPendingUserInvites([]);
  };

  const handleSwitchOrg = async (orgId: string) => {
    if (!currentUser) return;
    setWorkspaceLoading(true);
    try {
      await setActiveOrganizationForUser(currentUser.uid, orgId);
      const ws = await loadOrganizationWorkspace(orgId);
      setOrganization(ws.organization);
      setMembers(ws.members);
      setInvites(ws.invites);
      setCustomBundles(ws.equipmentBundles);
      if (ws.projects.length > 0) {
        setProjects(ws.projects);
        setActiveProjectId(ws.projects[0].id);
      } else {
        const fresh = createBlankProject(ws.organization.companyInfo);
        fresh.orgId = ws.organization.id;
        await createProjectInCloud(ws.organization.id, fresh, currentUser.uid);
        setProjects([fresh]);
        setActiveProjectId(fresh.id);
      }
    } catch (err: any) {
      setBannerMessage(err.message || 'Unable to switch workspace.');
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const handleCreateOrg = async (orgName: string) => {
    if (!currentUser) return;
    const newMembership = await createNewOrganization(currentUser, orgName);
    setMemberships((prev) => [...prev, newMembership]);
    await handleSwitchOrg(newMembership.orgId);
  };

  const handleUpdateProject = (updated: EventProject) => {
    if (isReadOnlyRole) {
      setBannerMessage('Viewer role has read-only access. Ask a workspace owner to upgrade your role.');
      return;
    }

    const recalculatedFinancials = calculateProjectFinancials(
      updated.equipment,
      updated.labor,
      updated.travel,
      updated.commissions,
      updated.taxes,
      updated.showDays
    );

    const projectWithRecalculated: EventProject = {
      ...updated,
      financialSummary: recalculatedFinancials,
      updatedAt: new Date().toISOString(),
    };

    setProjects((prev) =>
      prev.map((p) => (p.id === updated.id ? projectWithRecalculated : p))
    );

    // Debounced Firestore persistence (avoids per-keystroke write amplification)
    if (currentUser && organization) {
      setSyncState('saving');
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      const orgIdSnapshot = organization.id;
      const ownerSnapshot = projectWithRecalculated.ownerId || currentUser.uid;
      saveTimeoutRef.current = setTimeout(() => {
        updateProjectInCloud(orgIdSnapshot, projectWithRecalculated, ownerSnapshot)
          .then(() => setSyncState('saved'))
          .catch((err) => {
            console.error('Cloud save failed:', err);
            setBannerMessage(err.message || 'Failed to sync changes to cloud.');
          });
      }, 1400);
    }
  };

  const handleCreateNewProject = async () => {
    if (isReadOnlyRole) {
      setBannerMessage('Viewer role cannot create new projects.');
      return;
    }

    if (currentUser && organization && projects.length >= organization.maxProjects) {
      setBannerMessage(
        `Project limit reached (${organization.maxProjects} active projects on your plan). Upgrade in Workspace & Billing to add more.`
      );
      setActiveTab('workspace');
      return;
    }

    const newProject = createBlankProject(organization?.companyInfo);
    if (organization) {
      newProject.orgId = organization.id;
    }

    if (currentUser && organization) {
      try {
        await createProjectInCloud(organization.id, newProject, currentUser.uid);
      } catch (err: any) {
        setBannerMessage(err.message || 'Could not create project in cloud.');
        return;
      }
    }

    setProjects((prev) => [newProject, ...prev]);
    setActiveProjectId(newProject.id);
    setActiveTab('overview');
  };

  const handleDeleteProject = async (projectId: string) => {
    if (isReadOnlyRole) {
      setBannerMessage('Viewer role cannot delete projects.');
      return;
    }

    const target = projects.find((p) => p.id === projectId);
    if (!target) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    if (currentUser && organization) {
      try {
        await deleteProjectInCloud(organization.id, projectId, target.shareId);
      } catch (err: any) {
        setBannerMessage(err.message || 'Could not delete project from cloud.');
        return;
      }
    }

    const remaining = projects.filter((p) => p.id !== projectId);
    if (remaining.length > 0) {
      setProjects(remaining);
      setActiveProjectId(remaining[0].id);
    } else {
      const freshBlank = createBlankProject(organization?.companyInfo);
      if (organization) {
        freshBlank.orgId = organization.id;
      }
      if (currentUser && organization) {
        try {
          await createProjectInCloud(organization.id, freshBlank, currentUser.uid);
        } catch (err: any) {
          setBannerMessage(err.message || 'Could not initialize blank project in cloud.');
        }
      }
      setProjects([freshBlank]);
      setActiveProjectId(freshBlank.id);
    }
    setBannerMessage(`Removed "${target.name || 'Untitled Project'}".`);
  };

  const handleClearWorkspaceData = async () => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
      saveTimeoutRef.current = null;
    }

    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      localStorage.removeItem(LEGACY_LOCAL_STORAGE_KEY);
    } catch {
      // Ignore storage failures
    }

    if (currentUser && organization) {
      if (currentUserRole !== 'owner') {
        setBannerMessage('Only workspace owners can reset organization data.');
        return;
      }
      const res = await clearOrganizationWorkspaceData(organization.id, currentUser.uid);
      setOrganization((prev) =>
        prev ? { ...prev, name: res.orgName, companyInfo: res.companyInfo } : prev
      );
      setMemberships((prev) =>
        prev.map((m) => (m.orgId === organization.id ? { ...m, orgName: res.orgName } : m))
      );
      setProjects([res.starterProject]);
      setActiveProjectId(res.starterProject.id);
      setCustomBundles([]);
      setBannerMessage('All cloud projects, snapshots, bundles, shared portals, and branding have been reset.');
    }
  };

  const handleSaveSnapshot = async (name: string, notes: string) => {
    if (isReadOnlyRole) {
      setBannerMessage('Viewer role cannot capture snapshots.');
      return;
    }

    const currentPlan = organization ? SAAS_PLANS[organization.planId] : null;
    if (
      currentPlan &&
      (currentProject.versions?.length || 0) >= currentPlan.maxSnapshotsPerProject
    ) {
      setBannerMessage(
        `Snapshot limit reached (${currentPlan.maxSnapshotsPerProject} snapshots per project on ${currentPlan.name}). Upgrade your plan for more iterations.`
      );
      setActiveTab('workspace');
      return;
    }

    const nextVer = (currentProject.versions?.length || 0) + 1;
    const newSnapshot: ProjectSnapshot = {
      id: `snap_${Date.now()}`,
      versionNumber: nextVer,
      name,
      notes,
      createdAt: new Date().toISOString(),
      equipment: JSON.parse(JSON.stringify(currentProject.equipment)),
      labor: JSON.parse(JSON.stringify(currentProject.labor)),
      travel: JSON.parse(JSON.stringify(currentProject.travel)),
      commissions: JSON.parse(JSON.stringify(currentProject.commissions)),
      taxes: JSON.parse(JSON.stringify(currentProject.taxes)),
      proposal: JSON.parse(JSON.stringify(currentProject.proposal)),
      financialSummary: JSON.parse(JSON.stringify(currentProject.financialSummary)),
      showDays: currentProject.showDays,
      loadInDays: currentProject.loadInDays,
      attendeeCount: currentProject.attendeeCount,
      targetMargin: currentProject.targetMargin,
    };

    if (currentUser && organization) {
      try {
        await saveSnapshotInCloud(organization.id, currentProject.id, newSnapshot, currentUser.uid);
      } catch (err: any) {
        setBannerMessage(err.message || 'Could not save snapshot to cloud.');
        return;
      }
    }

    const updated = {
      ...currentProject,
      versions: [newSnapshot, ...(currentProject.versions || [])],
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleOpenAdvisorWithQuery = (query: string) => {
    setAdvisorInitialQuery(query);
    setShowAIAdvisor(true);
  };

  const handleAiConsumed = async () => {
    if (!currentUser || !organization) return;
    try {
      await incrementOrganizationAiUsage(organization.id);
      setOrganization((prev) =>
        prev ? { ...prev, aiGenerationsUsed: prev.aiGenerationsUsed + 1 } : prev
      );
    } catch (err) {
      console.warn('Could not increment AI usage counter:', err);
    }
  };

  const handlePublishClientPortal = async (): Promise<string | null> => {
    if (!currentUser || !organization) return null;
    const shareId = await publishClientProposalPortal(
      organization.id,
      currentProject,
      currentUser.uid
    );
    const updatedProj: EventProject = {
      ...currentProject,
      shareId,
      proposalStatus: 'sent',
    };
    setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
    return shareId;
  };

  const handleOpenClientPortal = (shareId: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('proposal', shareId);
    window.history.pushState({}, '', url.toString());
    setSharedProposalId(shareId);
  };

  const handleExitClientPortal = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('proposal');
    window.history.pushState({}, '', url.toString());
    setSharedProposalId(null);
  };

  const handleExportJSON = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' +
      encodeURIComponent(JSON.stringify(currentProject, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `${currentProject.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_quote.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        if (imported && imported.name && Array.isArray(imported.equipment)) {
          imported.id = `proj_imported_${Date.now()}`;
          imported.financialSummary = calculateProjectFinancials(
            imported.equipment,
            imported.labor,
            imported.travel,
            imported.commissions,
            imported.taxes,
            imported.showDays
          );
          if (organization) {
            imported.companyInfo = organization.companyInfo;
          }
          if (currentUser && organization) {
            await createProjectInCloud(organization.id, imported, currentUser.uid);
          }
          setProjects((prev) => [imported, ...prev]);
          setActiveProjectId(imported.id);
        } else {
          setBannerMessage('Invalid project JSON file format.');
        }
      } catch {
        setBannerMessage('Could not parse imported JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // SaaS Plan & Stripe Subscription handlers
  const handleUpdatePlan = async (
    planId: PlanId,
    cycle: BillingCycle,
    billingMeta?: StripeBillingMetadata
  ) => {
    if (!organization) return;
    await updateOrganizationPlan(organization.id, planId, cycle, billingMeta);
    const plan = SAAS_PLANS[planId];
    setOrganization((prev) =>
      prev
        ? {
            ...prev,
            planId,
            billingCycle: cycle,
            subscriptionStatus: billingMeta?.subscriptionStatus || 'active',
            aiGenerationsLimit: plan.aiGenerationsLimit,
            maxProjects: plan.maxProjects,
            maxSeats: plan.maxSeats,
            stripeCustomerId: billingMeta?.stripeCustomerId ?? prev.stripeCustomerId,
            stripeSubscriptionId: billingMeta?.stripeSubscriptionId ?? prev.stripeSubscriptionId,
            stripeCheckoutSessionId:
              billingMeta?.stripeCheckoutSessionId ?? prev.stripeCheckoutSessionId,
            currentPeriodEnd: billingMeta?.currentPeriodEnd ?? prev.currentPeriodEnd,
          }
        : prev
    );
  };

  const handleStartStripeCheckout = async (
    planId: PlanId,
    cycle: BillingCycle,
    uiMode: 'elements' | 'hosted' = 'elements'
  ): Promise<{
    sessionId: string;
    uiMode: 'elements' | 'hosted';
    clientSecret?: string;
    url?: string;
  }> => {
    if (!currentUser || !organization) {
      throw new Error('Sign in with your Google workspace account before starting checkout.');
    }
    const idToken = await currentUser.getIdToken();
    const res = await fetch('/api/stripe/create-checkout-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        orgId: organization.id,
        planId,
        billingCycle: cycle,
        customerId: organization.stripeCustomerId,
        uiMode,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.sessionId || (!data.clientSecret && !data.url)) {
      throw new Error(data.error || 'Could not start Stripe Checkout session.');
    }
    return {
      sessionId: data.sessionId,
      uiMode: data.uiMode === 'elements' && data.clientSecret ? 'elements' : 'hosted',
      clientSecret: data.clientSecret,
      url: data.url,
    };
  };

  const handleVerifyStripeSession = async (sessionId: string): Promise<void> => {
    if (!currentUser || !organization) {
      throw new Error('Sign in to verify your Stripe Checkout session.');
    }
    const idToken = await currentUser.getIdToken();
    const res = await fetch('/api/stripe/verify-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        sessionId,
        orgId: organization.id,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Unable to verify Stripe Checkout session.');
    }
    await handleUpdatePlan(data.planId, data.billingCycle, {
      subscriptionStatus: data.subscriptionStatus,
      stripeCustomerId: data.stripeCustomerId,
      stripeSubscriptionId: data.stripeSubscriptionId,
      stripeCheckoutSessionId: data.stripeCheckoutSessionId,
      currentPeriodEnd: data.currentPeriodEnd,
    });
  };

  const handleSyncStripeSubscription = async (): Promise<void> => {
    if (!currentUser || !organization) {
      throw new Error('Sign in to sync your Stripe subscription.');
    }
    const idToken = await currentUser.getIdToken();
    const res = await fetch('/api/stripe/sync-subscription', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        orgId: organization.id,
        stripeSubscriptionId: organization.stripeSubscriptionId,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || 'Could not sync subscription status from Stripe.');
    }
    await handleUpdatePlan(data.planId, data.billingCycle, {
      subscriptionStatus: data.subscriptionStatus,
      stripeCustomerId: data.stripeCustomerId,
      stripeSubscriptionId: data.stripeSubscriptionId,
      currentPeriodEnd: data.currentPeriodEnd,
    });
  };

  const handleCreateStripePortal = async (): Promise<{ url: string }> => {
    if (!currentUser || !organization || !organization.stripeCustomerId) {
      throw new Error('Complete a Stripe subscription checkout before opening the billing portal.');
    }
    const idToken = await currentUser.getIdToken();
    const res = await fetch('/api/stripe/create-portal-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        orgId: organization.id,
        stripeCustomerId: organization.stripeCustomerId,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.url) {
      throw new Error(data.error || 'Could not create Stripe Billing Portal session.');
    }
    return { url: data.url };
  };

  const handleUpdateBranding = async (orgName: string, companyInfo: CompanyInfo) => {
    if (!organization || !currentUser) return;
    await updateOrganizationBranding(organization.id, orgName, companyInfo, currentUser.uid);
    setOrganization((prev) => (prev ? { ...prev, name: orgName, companyInfo } : prev));
    setMemberships((prev) =>
      prev.map((m) => (m.orgId === organization.id ? { ...m, orgName } : m))
    );
    setProjects((prev) => prev.map((p) => ({ ...p, companyInfo })));
  };

  const handleInviteMember = async (email: string, role: Exclude<OrgRole, 'owner'>) => {
    if (!organization || !currentUser) return;
    const inv = await inviteOrgMember(
      organization.id,
      organization.name,
      email,
      role,
      currentUser.uid
    );
    setInvites((prev) => [inv, ...prev]);
  };

  const handleRevokeInvite = async (inviteId: string) => {
    if (!organization) return;
    await revokeOrgInvite(organization.id, inviteId);
    setInvites((prev) =>
      prev.map((i) => (i.id === inviteId ? { ...i, status: 'revoked' } : i))
    );
  };

  const handleAcceptInvite = async (invite: OrganizationInvite) => {
    if (!currentUser) return;
    await acceptOrgInvite(currentUser, invite);
    setPendingUserInvites((prev) => prev.filter((i) => i.id !== invite.id));
    setMemberships((prev) => [
      ...prev,
      { orgId: invite.orgId, orgName: invite.orgName, role: invite.role },
    ]);
    await handleSwitchOrg(invite.orgId);
  };

  const handleUpdateMemberRole = async (memberId: string, role: OrgRole) => {
    if (!organization) return;
    await updateOrgMemberRole(organization.id, memberId, role);
    setMembers((prev) => prev.map((m) => (m.uid === memberId ? { ...m, role } : m)));
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!organization) return;
    await removeOrgMember(organization.id, memberId);
    setMembers((prev) => prev.filter((m) => m.uid !== memberId));
  };

  const handleSaveEquipmentBundle = async (bundle: EquipmentBundle, isNew: boolean) => {
    if (!organization || !currentUser || isReadOnlyRole) return;
    const saved = await saveEquipmentBundleInCloud(organization.id, bundle, currentUser.uid, isNew);
    setCustomBundles((prev) => {
      const exists = prev.some((b) => b.id === saved.id);
      return exists ? prev.map((b) => (b.id === saved.id ? saved : b)) : [saved, ...prev];
    });
  };

  const handleDeleteEquipmentBundle = async (bundleId: string) => {
    if (!organization || isReadOnlyRole) return;
    await deleteEquipmentBundleInCloud(organization.id, bundleId);
    setCustomBundles((prev) => prev.filter((b) => b.id !== bundleId));
  };

  // 1. Client Portal Standalone View
  if (sharedProposalId) {
    return (
      <ClientProposalPortal
        shareId={sharedProposalId}
        currentUser={currentUser}
        onSignIn={handleSignIn}
        onExitPortal={handleExitClientPortal}
      />
    );
  }

  // 2. Auth Initializing Skeleton
  if (!authReady || (currentUser && workspaceLoading && !organization)) {
    return (
      <div className="h-screen w-screen bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center p-6">
        <div className="luxury-card p-10 bg-white text-center space-y-2 max-w-md w-full">
          <p className="mono text-xs font-bold text-[var(--accent)] tracking-widest">
            PREPARING STUDIO
          </p>
          <p className="serif text-2xl font-medium text-slate-950">
            Loading your workspace...
          </p>
        </div>
      </div>
    );
  }

  // 3. Public SaaS Landing & Pricing Gateway (when unauthenticated)
  if (!currentUser) {
    return (
      <SaaSLandingView
        onSignIn={handleSignIn}
        isSigningIn={isSigningIn}
        authError={authError}
      />
    );
  }

  const brandName = organization?.name || currentProject.companyInfo?.companyName || 'STAGELEDGER';

  const navLinks: Array<{ id: ActiveTab; num: string; label: string; icon: any; count?: number }> = [
    { id: 'overview', num: '01.', label: 'Setup', icon: Calculator },
    { id: 'equipment', num: '02.', label: 'Inventory', icon: Layers },
    { id: 'labor', num: '03.', label: 'Personnel', icon: Users },
    { id: 'travel', num: '04.', label: 'Logistics', icon: Truck },
    { id: 'financial', num: '05.', label: 'Analysis', icon: PieChart },
    { id: 'proposal', num: '06.', label: 'Proposal', icon: FileText },
    {
      id: 'versions',
      num: '07.',
      label: 'Iterations',
      icon: History,
      count: currentProject.versions?.length || 0,
    },
    { id: 'calendar', num: '08.', label: 'Calendar', icon: CalendarIcon },
    { id: 'workspace', num: '09.', label: 'Workspace', icon: Building2 },
    { id: 'tools', num: '10.', label: 'Tools', icon: Wrench },
  ];

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col md:grid md:grid-cols-[280px_1fr] bg-[var(--bg)] text-[var(--ink)] font-sans antialiased">
      {/* Mobile Header Bar */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-[var(--ink-faint)]">
        <div className="min-w-0">
          <h2 className="serif text-xl font-semibold tracking-tight truncate">{brandName}</h2>
          <p className="mono text-[10px] opacity-60">AV STUDIO PRO</p>
        </div>
        <button
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          className="p-2 text-slate-700"
        >
          {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar Navigation */}
      <nav
        className={`${
          mobileSidebarOpen ? 'fixed inset-0 z-50 flex' : 'hidden'
        } md:flex flex-col bg-white border-r border-[var(--ink-faint)] py-6 h-full overflow-y-auto z-40`}
      >
        {/* Logo & Workspace Area */}
        <div className="px-7 pb-6 border-b border-[var(--ink-faint)] mb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="serif text-2xl font-bold tracking-tight text-slate-950 truncate">
                {brandName}
              </h2>
              <p className="mono text-[10px] text-slate-500 tracking-wider">
                {`${organization?.planId?.toUpperCase() || 'PRO'} WORKSPACE`}
              </p>
            </div>
            {mobileSidebarOpen && (
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="md:hidden p-1 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Quick Project Switcher */}
          <div className="mt-4 pt-4 border-t border-[var(--ink-faint)]">
            <span className="mono text-[9px] text-[var(--ink-muted)] block mb-1">
              ACTIVE PROJECT ({projects.length})
            </span>
            <div className="flex items-center gap-1.5">
              <select
                value={activeProjectId}
                onChange={(e) => setActiveProjectId(e.target.value)}
                className="mono text-xs w-full bg-[var(--bg)] border border-[var(--ink-faint)] rounded py-1 px-2 focus:outline-none cursor-pointer truncate"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleCreateNewProject}
                className="p-1 hover:bg-slate-100 rounded text-slate-600 transition cursor-pointer"
                title="Create New Project"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Numbered Navigation Links */}
        <div className="flex flex-col space-y-0.5">
          {navLinks.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                onClick={() => {
                  setActiveTab(link.id);
                  setMobileSidebarOpen(false);
                }}
                className={`px-7 py-3 text-left text-sm transition flex items-center justify-between cursor-pointer ${
                  isActive
                    ? 'text-[var(--ink)] bg-[var(--bg)] font-semibold border-r-2 border-[var(--accent)]'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="mono text-xs font-bold text-[var(--accent)]">
                    {link.num}
                  </span>
                  <span className="sans text-xs uppercase tracking-wider font-semibold">
                    {link.label}
                  </span>
                </div>
                {typeof link.count === 'number' && (
                  <span className="mono text-[10px] font-bold text-[var(--ink-muted)] tabular-nums">
                    {link.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Bottom Sidebar Widget: Project Margin */}
        <div className="mt-auto px-6 pt-5">
          <div className="luxury-card p-4 space-y-1">
            <p className="mono text-[10px] font-bold text-[var(--ink-muted)]">
              PROJECT MARGIN
            </p>
            <p className="serif text-3xl font-normal text-slate-950 tabular-nums">
              {formatPercent(currentProject.financialSummary.netMarginPercent)}
            </p>
            <div className="flex justify-between items-center pt-2 border-t border-[var(--ink-faint)] mono text-[10px] tabular-nums">
              <span className="text-[var(--ink-muted)]">Net Profit:</span>
              <span className="font-bold text-emerald-700">
                {formatCurrency(currentProject.financialSummary.netProfit)}
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex flex-col h-full overflow-hidden">
        {/* Top Header */}
        <Header
          project={currentProject}
          projectsList={projects.map((p) => ({
            id: p.id,
            name: p.name,
            client: p.clientName,
            updatedAt: p.updatedAt,
          }))}
          activeProjectId={activeProjectId}
          onSelectProject={(id) => setActiveProjectId(id)}
          onNewProject={handleCreateNewProject}
          onDeleteProject={!isReadOnlyRole ? () => handleDeleteProject(currentProject.id) : undefined}
          onOpenAIAdvisor={() => {
            setAdvisorInitialQuery('');
            setShowAIAdvisor(true);
          }}
          onPrintPreview={() => setShowPrintModal(true)}
          onExportJSON={handleExportJSON}
          onImportJSON={handleImportJSON}
          onOpenSaveModal={() => setShowSaveSnapshotModal(true)}
          onNavigateToVersions={() => setActiveTab('versions')}
          isSandbox={false}
          organization={organization}
          userEmail={currentUser?.email}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          onNavigateToWorkspace={() => setActiveTab('workspace')}
        />

        {/* Workspace Notifications */}
        {bannerMessage && (
          <div className="no-print px-8 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between text-xs text-amber-900">
            <span>{bannerMessage}</span>
            <button
              onClick={() => setBannerMessage(null)}
              className="p-1 hover:text-amber-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto px-6 sm:px-12 py-10">
          {activeTab === 'overview' && (
            <ProjectOverviewTab
              project={currentProject}
              onChange={handleUpdateProject}
            />
          )}

          {activeTab === 'equipment' && (
            <EquipmentTab
              project={currentProject}
              onChange={handleUpdateProject}
              onOpenAdvisor={handleOpenAdvisorWithQuery}
              customBundles={customBundles}
              onSaveBundle={handleSaveEquipmentBundle}
              onDeleteBundle={handleDeleteEquipmentBundle}
              isReadOnly={isReadOnlyRole}
            />
          )}

          {activeTab === 'labor' && (
            <LaborTab
              project={currentProject}
              onChange={handleUpdateProject}
              onOpenAdvisor={handleOpenAdvisorWithQuery}
            />
          )}

          {activeTab === 'travel' && (
            <TravelTab
              project={currentProject}
              onChange={handleUpdateProject}
            />
          )}

          {activeTab === 'financial' && (
            <FinancialSummaryTab
              project={currentProject}
              onOpenAdvisor={handleOpenAdvisorWithQuery}
            />
          )}

          {activeTab === 'proposal' && (
            <ProposalStudioTab
              project={currentProject}
              onChange={handleUpdateProject}
              onPrintPreview={() => setShowPrintModal(true)}
              isAuthenticated={Boolean(currentUser)}
              onSignIn={handleSignIn}
              onPublishClientPortal={currentUser && organization ? handlePublishClientPortal : undefined}
              onOpenClientPortal={handleOpenClientPortal}
              onAiConsumed={handleAiConsumed}
            />
          )}

          {activeTab === 'versions' && (
            <VersionsTab
              project={currentProject}
              onChange={handleUpdateProject}
              onOpenAdvisor={handleOpenAdvisorWithQuery}
              onOpenSaveModal={() => setShowSaveSnapshotModal(true)}
            />
          )}

          {activeTab === 'calendar' && (
            <ResourceCalendarTab
              projects={projects}
              activeProjectId={activeProjectId}
              onSelectProject={(id) => setActiveProjectId(id)}
              onOpenAdvisor={handleOpenAdvisorWithQuery}
            />
          )}

          {activeTab === 'workspace' && (
            <WorkspaceBillingTab
              isSandbox={false}
              organization={organization}
              memberships={memberships}
              members={members}
              invites={invites}
              pendingUserInvites={pendingUserInvites}
              projectsCount={projects.length}
              currentUserId={uid}
              currentUserRole={currentUserRole}
              onSignIn={handleSignIn}
              onSwitchOrg={handleSwitchOrg}
              onCreateOrg={handleCreateOrg}
              onStartStripeCheckout={handleStartStripeCheckout}
              onVerifyStripeSession={handleVerifyStripeSession}
              onSyncStripeSubscription={handleSyncStripeSubscription}
              onCreateStripePortal={handleCreateStripePortal}
              onUpdateBranding={handleUpdateBranding}
              onInviteMember={handleInviteMember}
              onRevokeInvite={handleRevokeInvite}
              onAcceptInvite={handleAcceptInvite}
              onUpdateMemberRole={handleUpdateMemberRole}
              onRemoveMember={handleRemoveMember}
              onClearWorkspaceData={handleClearWorkspaceData}
            />
          )}

          {activeTab === 'tools' && (
            <ToolsTab
              project={currentProject}
              onChange={handleUpdateProject}
              isReadOnly={isReadOnlyRole}
              onNavigateToInventory={() => setActiveTab('equipment')}
            />
          )}
        </main>

        {/* Quiet Action Footer */}
        <footer className="no-print px-8 py-3 border-t border-[var(--ink-faint)] bg-white/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 text-xs tabular-nums">
          <div className="mono text-[11px] font-bold text-slate-800">
            Invoice Total: {formatCurrency(currentProject.financialSummary.totalClientInvoice)}
          </div>
          <div className="hidden sm:block mono text-[11px] text-slate-600">
            Pre-Tax Subtotal: {formatCurrency(currentProject.financialSummary.subtotalBeforeTax)} · Direct Cost: {formatCurrency(currentProject.financialSummary.totalDirectCosts)}
          </div>
          <div className="mono text-[11px] text-[var(--ink-muted)] flex items-center gap-3">
            <span>
              {syncState === 'saving' ? 'Saving to Cloud...' : syncState === 'saved' ? 'Cloud Synced' : `${brandName}`}
            </span>
          </div>
        </footer>
      </div>

      {/* Save Snapshot Modal */}
      <SaveSnapshotModal
        isOpen={showSaveSnapshotModal}
        onClose={() => setShowSaveSnapshotModal(false)}
        project={currentProject}
        onSave={handleSaveSnapshot}
      />

      {/* AI Production Advisor Drawer */}
      <AIAdvisorDrawer
        isOpen={showAIAdvisor}
        onClose={() => setShowAIAdvisor(false)}
        project={currentProject}
        initialQuery={advisorInitialQuery}
        isAuthenticated={Boolean(currentUser)}
        onSignIn={handleSignIn}
        onAiConsumed={handleAiConsumed}
      />

      {/* Full Presentation Print Modal */}
      {showPrintModal && (
        <PrintProposalView
          project={currentProject}
          onClose={() => setShowPrintModal(false)}
        />
      )}
    </div>
  );
}
