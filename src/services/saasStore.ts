import {
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  orderBy,
  writeBatch,
  serverTimestamp,
  increment,
  Timestamp,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  BillingCycle,
  Organization,
  OrganizationInvite,
  OrganizationMember,
  OrgRole,
  PlanId,
  SharedProposalDoc,
  SharedProposalLineItem,
  StripeBillingMetadata,
  SubscriptionStatus,
  UserMembership,
  UserProfile,
} from '../types/saas';
import {
  CompanyInfo,
  EquipmentBundle,
  EquipmentBundleCategory,
  EventProject,
  ProjectSnapshot,
} from '../types/project';
import { DEFAULT_COMPANY_INFO, createBlankProject } from '../data/presets';
import { SAAS_PLANS } from '../data/plans';

function safeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_');
  return cleaned.slice(0, 120) || `id_${Date.now()}`;
}

function clampStr(val: string | undefined | null, max: number, fallback = ''): string {
  const s = (val ?? fallback).toString();
  return s.length > max ? s.slice(0, max) : s;
}

function sanitizeProjectForFirestore(
  project: EventProject,
  orgId: string,
  ownerId: string,
  isCreate: boolean
): Record<string, any> {
  const payload: Record<string, any> = {
    id: safeId(project.id),
    orgId: safeId(orgId),
    ownerId: safeId(ownerId),
    name: clampStr(project.name, 200, 'Untitled Production Event') || 'Untitled Production Event',
    clientName: clampStr(project.clientName, 120),
    clientCompany: clampStr(project.clientCompany, 160),
    clientEmail: clampStr(project.clientEmail, 200),
    meetingPlanner: clampStr(project.meetingPlanner, 160),
    venueName: clampStr(project.venueName, 200),
    venueContact: clampStr(project.venueContact, 160),
    city: clampStr(project.city, 100),
    state: clampStr(project.state, 10),
    startDate: clampStr(project.startDate, 20),
    endDate: clampStr(project.endDate, 20),
    showDays: Math.max(0, Math.min(365, Math.round(Number(project.showDays) || 1))),
    loadInDays: Math.max(0, Math.min(365, Math.round(Number(project.loadInDays) || 0))),
    attendeeCount: Math.max(0, Math.min(1000000, Math.round(Number(project.attendeeCount) || 0))),
    targetMargin: Math.max(0, Math.min(100, Number(project.targetMargin) || 0)),
    equipment: (project.equipment || []).slice(0, 150).map((eq) => {
      const cleaned: Record<string, any> = {};
      for (const [k, v] of Object.entries(eq)) {
        if (v !== undefined) cleaned[k] = v;
      }
      return cleaned;
    }),
    labor: (project.labor || []).slice(0, 80),
    travel: project.travel || {},
    commissions: project.commissions || {},
    taxes: project.taxes || {},
    companyInfo: project.companyInfo || DEFAULT_COMPANY_INFO,
    proposal: project.proposal || {},
    financialSummary: project.financialSummary || {},
    proposalStatus: project.proposalStatus || 'draft',
    activeVersionId: project.activeVersionId ?? null,
    updatedAt: serverTimestamp(),
  };

  if (project.rfPlan) {
    payload.rfPlan = {
      bandId: clampStr(project.rfPlan.bandId, 32, 'uhf_full'),
      excludedTvChannels: (project.rfPlan.excludedTvChannels || []).slice(0, 40).map((n) => Number(n) || 0),
      minChannelSpacingKhz: Math.max(100, Math.min(2000, Number(project.rfPlan.minChannelSpacingKhz) || 350)),
      imd2TxGuardKhz: Math.max(50, Math.min(1000, Number(project.rfPlan.imd2TxGuardKhz) || 150)),
      imd3TxGuardKhz: Math.max(25, Math.min(1000, Number(project.rfPlan.imd3TxGuardKhz) || 100)),
      zones: (project.rfPlan.zones || []).slice(0, 16).map((z) => ({
        id: safeId(z.id),
        name: clampStr(z.name, 80, 'Stage Zone'),
        antennaType: clampStr(z.antennaType, 40, 'lpda_directional'),
        isIsolated: Boolean(z.isIsolated),
        stageNotes: clampStr(z.stageNotes || '', 160),
      })),
      channels: (project.rfPlan.channels || []).slice(0, 120).map((c) => {
        const cleaned: Record<string, any> = {
          id: safeId(c.id),
          label: clampStr(c.label, 80, 'RF Channel'),
          zoneId: safeId(c.zoneId),
          deviceType: clampStr(c.deviceType, 40, 'mic_handheld'),
          bandRangeLabel: clampStr(c.bandRangeLabel, 40, '470-608 MHz'),
          frequencyMhz: Number(c.frequencyMhz) || 470.35,
          locked: Boolean(c.locked),
        };
        if (c.sourceEquipmentId) {
          cleaned.sourceEquipmentId = safeId(c.sourceEquipmentId);
        }
        return cleaned;
      }),
    };
  }
  if (project.shareId) {
    payload.shareId = clampStr(project.shareId, 128);
  }
  if (isCreate) {
    payload.createdAt = serverTimestamp();
  }
  return payload;
}

export async function ensureUserAndWorkspaces(user: User): Promise<{
  profile: UserProfile;
  memberships: UserMembership[];
  pendingInvites: OrganizationInvite[];
}> {
  const uid = safeId(user.uid);
  const email = clampStr(user.email, 200, 'producer@studio.local');
  const displayName = clampStr(
    user.displayName?.trim() || email.split('@')[0] || 'Producer',
    120,
    'Producer'
  );

  const userPath = `users/${uid}`;
  let profile: UserProfile;

  try {
    const userSnap = await getDoc(doc(db, 'users', uid));
    if (!userSnap.exists()) {
      const initialOrgId = safeId(`org_${uid.slice(0, 24)}`);
      const newProfileData: Record<string, any> = {
        uid,
        email,
        displayName,
        activeOrgId: initialOrgId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (user.photoURL) {
        newProfileData.photoURL = clampStr(user.photoURL, 500);
      }
      await setDoc(doc(db, 'users', uid), newProfileData);
      profile = {
        uid,
        email,
        displayName,
        photoURL: user.photoURL || undefined,
        activeOrgId: initialOrgId,
      };
    } else {
      profile = userSnap.data() as UserProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }

  // Load user memberships
  const membershipsPath = `users/${uid}/memberships`;
  let memberships: UserMembership[] = [];
  try {
    const memSnap = await getDocs(query(collection(db, 'users', uid, 'memberships'), limit(20)));
    memberships = memSnap.docs.map((d) => d.data() as UserMembership);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, membershipsPath);
  }

  // Check if user has pending organization invites via collectionGroup
  let pendingInvites: OrganizationInvite[] = [];
  try {
    const inviteQuery = query(
      collectionGroup(db, 'invites'),
      where('email', '==', email),
      where('status', '==', 'pending'),
      limit(10)
    );
    const invSnap = await getDocs(inviteQuery);
    pendingInvites = invSnap.docs.map((d) => d.data() as OrganizationInvite);
  } catch (err) {
    // Non-fatal if index not yet queried or empty
    console.warn('Pending invite lookup skipped or empty:', err);
  }

  // If user has zero memberships, bootstrap their clean Organization Workspace + 1 blank starter project
  if (memberships.length === 0) {
    const orgId = safeId(profile.activeOrgId || `org_${uid.slice(0, 24)}`);
    const studioName = clampStr(`${displayName} Production Studio`, 120, 'My Production Studio');

    const companyInfo: CompanyInfo = {
      ...DEFAULT_COMPANY_INFO,
      companyName: studioName,
      contactName: displayName,
      contactEmail: email,
    };

    const plan = SAAS_PLANS.pro;
    const batch = writeBatch(db);

    batch.set(doc(db, 'organizations', orgId), {
      id: orgId,
      name: studioName,
      ownerId: uid,
      planId: 'pro',
      billingCycle: 'monthly',
      subscriptionStatus: 'trialing',
      aiGenerationsUsed: 0,
      aiGenerationsLimit: plan.aiGenerationsLimit,
      maxProjects: plan.maxProjects,
      maxSeats: plan.maxSeats,
      companyInfo,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'organizations', orgId, 'members', uid), {
      uid,
      orgId,
      email,
      displayName,
      role: 'owner',
      addedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(doc(db, 'users', uid, 'memberships', orgId), {
      orgId,
      orgName: studioName,
      role: 'owner',
      joinedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}`);
    }

    const blankStarter = createBlankProject(companyInfo);
    const pid = safeId(blankStarter.id);
    const docPayload = sanitizeProjectForFirestore(
      {
        ...blankStarter,
        id: pid,
        companyInfo,
      },
      orgId,
      uid,
      true
    );

    try {
      await setDoc(doc(db, 'organizations', orgId, 'projects', pid), docPayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}/projects/${pid}`);
    }

    memberships = [
      {
        orgId,
        orgName: studioName,
        role: 'owner',
      },
    ];
    profile.activeOrgId = orgId;
  }

  return { profile, memberships, pendingInvites };
}

export async function createNewOrganization(
  user: User,
  orgName: string
): Promise<UserMembership> {
  const uid = safeId(user.uid);
  const email = clampStr(user.email, 200, 'producer@studio.local');
  const displayName = clampStr(user.displayName || email.split('@')[0], 120, 'Producer');
  const cleanOrgName = clampStr(orgName.trim(), 120, 'New AV Studio');
  const orgId = safeId(`org_${Date.now().toString(36)}_${uid.slice(0, 8)}`);

  const plan = SAAS_PLANS.starter;
  const companyInfo: CompanyInfo = {
    ...DEFAULT_COMPANY_INFO,
    companyName: cleanOrgName,
    contactName: displayName,
    contactEmail: email,
  };

  const batch = writeBatch(db);
  batch.set(doc(db, 'organizations', orgId), {
    id: orgId,
    name: cleanOrgName,
    ownerId: uid,
    planId: 'starter',
    billingCycle: 'monthly',
    subscriptionStatus: 'active',
    aiGenerationsUsed: 0,
    aiGenerationsLimit: plan.aiGenerationsLimit,
    maxProjects: plan.maxProjects,
    maxSeats: plan.maxSeats,
    companyInfo,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'organizations', orgId, 'members', uid), {
    uid,
    orgId,
    email,
    displayName,
    role: 'owner',
    addedBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'users', uid, 'memberships', orgId), {
    orgId,
    orgName: cleanOrgName,
    role: 'owner',
    joinedAt: serverTimestamp(),
  });

  batch.update(doc(db, 'users', uid), {
    activeOrgId: orgId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `organizations/${orgId}`);
  }

  return { orgId, orgName: cleanOrgName, role: 'owner' };
}

export async function setActiveOrganizationForUser(uid: string, orgId: string): Promise<void> {
  const cleanUid = safeId(uid);
  const cleanOrgId = safeId(orgId);
  try {
    await updateDoc(doc(db, 'users', cleanUid), {
      activeOrgId: cleanOrgId,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `users/${cleanUid}`);
  }
}

export async function loadOrganizationWorkspace(orgId: string): Promise<{
  organization: Organization;
  projects: EventProject[];
  members: OrganizationMember[];
  invites: OrganizationInvite[];
  equipmentBundles: EquipmentBundle[];
}> {
  const cleanOrgId = safeId(orgId);
  let organization: Organization;
  try {
    const orgSnap = await getDoc(doc(db, 'organizations', cleanOrgId));
    if (!orgSnap.exists()) {
      throw new Error(`Workspace "${cleanOrgId}" not found.`);
    }
    organization = orgSnap.data() as Organization;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `organizations/${cleanOrgId}`);
  }

  let projects: EventProject[] = [];
  try {
    const projSnap = await getDocs(
      query(collection(db, 'organizations', cleanOrgId, 'projects'), limit(50))
    );
    projects = projSnap.docs.map((d) => {
      const raw = d.data() as any;
      const updatedIso =
        raw.updatedAt instanceof Timestamp
          ? raw.updatedAt.toDate().toISOString()
          : typeof raw.updatedAt === 'string'
          ? raw.updatedAt
          : new Date().toISOString();
      return {
        ...raw,
        updatedAt: updatedIso,
        versions: [],
      } as EventProject;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `organizations/${cleanOrgId}/projects`);
  }

  // Load snapshots for projects (bounded to 20 per project)
  for (const proj of projects) {
    try {
      const snapRes = await getDocs(
        query(
          collection(db, 'organizations', cleanOrgId, 'projects', safeId(proj.id), 'snapshots'),
          orderBy('versionNumber', 'desc'),
          limit(20)
        )
      );
      proj.versions = snapRes.docs.map((s) => {
        const sData = s.data() as any;
        return {
          ...sData,
          createdAt:
            sData.createdAt instanceof Timestamp
              ? sData.createdAt.toDate().toISOString()
              : sData.createdAt || new Date().toISOString(),
        } as ProjectSnapshot;
      });
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.LIST,
        `organizations/${cleanOrgId}/projects/${proj.id}/snapshots`
      );
    }
  }

  let members: OrganizationMember[] = [];
  try {
    const mSnap = await getDocs(
      query(collection(db, 'organizations', cleanOrgId, 'members'), limit(50))
    );
    members = mSnap.docs.map((d) => d.data() as OrganizationMember);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `organizations/${cleanOrgId}/members`);
  }

  let invites: OrganizationInvite[] = [];
  try {
    const iSnap = await getDocs(
      query(collection(db, 'organizations', cleanOrgId, 'invites'), limit(25))
    );
    invites = iSnap.docs.map((d) => d.data() as OrganizationInvite);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `organizations/${cleanOrgId}/invites`);
  }

  let equipmentBundles: EquipmentBundle[] = [];
  try {
    const bSnap = await getDocs(
      query(collection(db, 'organizations', cleanOrgId, 'equipmentBundles'), limit(50))
    );
    equipmentBundles = bSnap.docs.map((d) => {
      const bData = d.data() as any;
      return {
        ...bData,
        isBuiltIn: false,
        createdAt:
          bData.createdAt instanceof Timestamp
            ? bData.createdAt.toDate().toISOString()
            : bData.createdAt,
        updatedAt:
          bData.updatedAt instanceof Timestamp
            ? bData.updatedAt.toDate().toISOString()
            : bData.updatedAt,
      } as EquipmentBundle;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `organizations/${cleanOrgId}/equipmentBundles`);
  }

  return { organization, projects, members, invites, equipmentBundles };
}

export async function createProjectInCloud(
  orgId: string,
  project: EventProject,
  ownerUid: string
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanProjectId = safeId(project.id);
  const payload = sanitizeProjectForFirestore(project, cleanOrgId, ownerUid, true);
  try {
    await setDoc(doc(db, 'organizations', cleanOrgId, 'projects', cleanProjectId), payload);
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `organizations/${cleanOrgId}/projects/${cleanProjectId}`
    );
  }
}

export async function updateProjectInCloud(
  orgId: string,
  project: EventProject,
  ownerUid: string
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanProjectId = safeId(project.id);
  const payload = sanitizeProjectForFirestore(project, cleanOrgId, ownerUid, false);
  // Omit immutable fields for updateDoc affectedKeys compliance
  delete payload.id;
  delete payload.orgId;
  delete payload.ownerId;
  delete payload.createdAt;
  try {
    await updateDoc(doc(db, 'organizations', cleanOrgId, 'projects', cleanProjectId), payload);
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `organizations/${cleanOrgId}/projects/${cleanProjectId}`
    );
  }
}

export async function deleteProjectInCloud(
  orgId: string,
  projectId: string,
  shareId?: string
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanProjectId = safeId(projectId);
  try {
    const snapRes = await getDocs(
      query(
        collection(db, 'organizations', cleanOrgId, 'projects', cleanProjectId, 'snapshots'),
        limit(100)
      )
    );

    const batch = writeBatch(db);
    for (const sDoc of snapRes.docs) {
      batch.delete(sDoc.ref);
    }
    batch.delete(doc(db, 'organizations', cleanOrgId, 'projects', cleanProjectId));
    await batch.commit();

    if (shareId && shareId.length >= 16) {
      const cleanShareId = safeId(shareId);
      const sharedSnap = await getDoc(doc(db, 'sharedProposals', cleanShareId));
      if (sharedSnap.exists()) {
        await deleteDoc(doc(db, 'sharedProposals', cleanShareId));
      }
    }
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `organizations/${cleanOrgId}/projects/${cleanProjectId}`
    );
  }
}

export async function clearOrganizationWorkspaceData(
  orgId: string,
  uid: string
): Promise<{
  orgName: string;
  companyInfo: CompanyInfo;
  starterProject: EventProject;
}> {
  const cleanOrgId = safeId(orgId);
  const cleanUid = safeId(uid);
  const resetName = 'My Production Studio';
  const resetCompanyInfo: CompanyInfo = { ...DEFAULT_COMPANY_INFO };

  try {
    const projSnap = await getDocs(
      query(collection(db, 'organizations', cleanOrgId, 'projects'), limit(100))
    );

    const refsToDelete: Array<{ ref: any; shareId?: string }> = [];
    for (const pDoc of projSnap.docs) {
      const pData = pDoc.data() as any;
      const pid = safeId(pDoc.id);
      const snapsRes = await getDocs(
        query(collection(db, 'organizations', cleanOrgId, 'projects', pid, 'snapshots'), limit(100))
      );
      for (const sDoc of snapsRes.docs) {
        refsToDelete.push({ ref: sDoc.ref });
      }
      refsToDelete.push({
        ref: pDoc.ref,
        shareId: typeof pData.shareId === 'string' ? pData.shareId : undefined,
      });
    }

    const bundlesRes = await getDocs(
      query(collection(db, 'organizations', cleanOrgId, 'equipmentBundles'), limit(100))
    );
    for (const bDoc of bundlesRes.docs) {
      refsToDelete.push({ ref: bDoc.ref });
    }

    // Delete in batches of <= 400
    for (let i = 0; i < refsToDelete.length; i += 400) {
      const chunk = refsToDelete.slice(i, i + 400);
      const batch = writeBatch(db);
      for (const item of chunk) {
        batch.delete(item.ref);
      }
      await batch.commit();
    }

    // Delete any linked sharedProposals
    for (const item of refsToDelete) {
      if (item.shareId && item.shareId.length >= 16) {
        const cleanShareId = safeId(item.shareId);
        const sp = await getDoc(doc(db, 'sharedProposals', cleanShareId));
        if (sp.exists()) {
          await deleteDoc(doc(db, 'sharedProposals', cleanShareId));
        }
      }
    }

    // Reset organization branding to neutral clean slate
    const orgBatch = writeBatch(db);
    orgBatch.update(doc(db, 'organizations', cleanOrgId), {
      name: resetName,
      companyInfo: resetCompanyInfo,
      updatedAt: serverTimestamp(),
    });
    orgBatch.update(doc(db, 'users', cleanUid, 'memberships', cleanOrgId), {
      orgName: resetName,
    });
    await orgBatch.commit();

    // Create one fresh blank starter project
    const starterProject = createBlankProject(resetCompanyInfo);
    starterProject.orgId = cleanOrgId;
    starterProject.ownerId = cleanUid;
    const starterPayload = sanitizeProjectForFirestore(starterProject, cleanOrgId, cleanUid, true);
    await setDoc(
      doc(db, 'organizations', cleanOrgId, 'projects', safeId(starterProject.id)),
      starterPayload
    );

    return {
      orgName: resetName,
      companyInfo: resetCompanyInfo,
      starterProject,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `organizations/${cleanOrgId}/projects`);
  }
}

export async function saveSnapshotInCloud(
  orgId: string,
  projectId: string,
  snapshot: ProjectSnapshot,
  uid: string
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanProjectId = safeId(projectId);
  const cleanSnapId = safeId(snapshot.id);
  const payload = {
    id: cleanSnapId,
    orgId: cleanOrgId,
    projectId: cleanProjectId,
    versionNumber: Math.max(1, Math.round(snapshot.versionNumber)),
    name: clampStr(snapshot.name, 200, 'Budget Snapshot'),
    notes: clampStr(snapshot.notes || '', 1000),
    createdBy: safeId(uid),
    createdAt: serverTimestamp(),
    equipment: (snapshot.equipment || []).slice(0, 150),
    labor: (snapshot.labor || []).slice(0, 80),
    travel: snapshot.travel || {},
    commissions: snapshot.commissions || {},
    taxes: snapshot.taxes || {},
    proposal: snapshot.proposal || {},
    financialSummary: snapshot.financialSummary || {},
    showDays: Math.max(0, Math.round(snapshot.showDays || 1)),
    loadInDays: Math.max(0, Math.round(snapshot.loadInDays || 0)),
    attendeeCount: Math.max(0, Math.round(snapshot.attendeeCount || 0)),
    targetMargin: Number(snapshot.targetMargin) || 0,
  };

  try {
    await setDoc(
      doc(db, 'organizations', cleanOrgId, 'projects', cleanProjectId, 'snapshots', cleanSnapId),
      payload
    );
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `organizations/${cleanOrgId}/projects/${cleanProjectId}/snapshots/${cleanSnapId}`
    );
  }
}

export async function deleteSnapshotInCloud(
  orgId: string,
  projectId: string,
  snapshotId: string
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanProjectId = safeId(projectId);
  const cleanSnapId = safeId(snapshotId);
  try {
    await deleteDoc(
      doc(db, 'organizations', cleanOrgId, 'projects', cleanProjectId, 'snapshots', cleanSnapId)
    );
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `organizations/${cleanOrgId}/projects/${cleanProjectId}/snapshots/${cleanSnapId}`
    );
  }
}

export async function updateOrganizationPlan(
  orgId: string,
  planId: PlanId,
  billingCycle: BillingCycle,
  billingMeta?: StripeBillingMetadata
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const plan = SAAS_PLANS[planId];
  const subscriptionStatus: SubscriptionStatus = billingMeta?.subscriptionStatus || 'active';

  const updatePayload: Record<string, any> = {
    planId,
    billingCycle,
    subscriptionStatus,
    aiGenerationsLimit: plan.aiGenerationsLimit,
    maxProjects: plan.maxProjects,
    maxSeats: plan.maxSeats,
    updatedAt: serverTimestamp(),
  };

  if (billingMeta?.stripeCustomerId) {
    updatePayload.stripeCustomerId = clampStr(billingMeta.stripeCustomerId, 128);
  }
  if (billingMeta?.stripeSubscriptionId) {
    updatePayload.stripeSubscriptionId = clampStr(billingMeta.stripeSubscriptionId, 128);
  }
  if (billingMeta?.stripeCheckoutSessionId) {
    updatePayload.stripeCheckoutSessionId = clampStr(billingMeta.stripeCheckoutSessionId, 128);
  }
  if (billingMeta?.currentPeriodEnd) {
    updatePayload.currentPeriodEnd = clampStr(billingMeta.currentPeriodEnd, 40);
  }

  try {
    await updateDoc(doc(db, 'organizations', cleanOrgId), updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `organizations/${cleanOrgId}`);
  }
}

export async function updateOrganizationBranding(
  orgId: string,
  orgName: string,
  companyInfo: CompanyInfo,
  uid: string
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanName = clampStr(orgName, 120, 'AV Studio');
  const batch = writeBatch(db);
  batch.update(doc(db, 'organizations', cleanOrgId), {
    name: cleanName,
    companyInfo,
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', safeId(uid), 'memberships', cleanOrgId), {
    orgName: cleanName,
  });
  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `organizations/${cleanOrgId}`);
  }
}

export async function incrementOrganizationAiUsage(orgId: string): Promise<void> {
  const cleanOrgId = safeId(orgId);
  try {
    await updateDoc(doc(db, 'organizations', cleanOrgId), {
      aiGenerationsUsed: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `organizations/${cleanOrgId}`);
  }
}

export async function inviteOrgMember(
  orgId: string,
  orgName: string,
  email: string,
  role: Exclude<OrgRole, 'owner'>,
  invitedByUid: string
): Promise<OrganizationInvite> {
  const cleanOrgId = safeId(orgId);
  const inviteId = safeId(`inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const cleanEmail = clampStr(email.trim().toLowerCase(), 200);
  const inviteData: OrganizationInvite = {
    id: inviteId,
    orgId: cleanOrgId,
    orgName: clampStr(orgName, 120),
    email: cleanEmail,
    role,
    status: 'pending',
    invitedBy: safeId(invitedByUid),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  try {
    await setDoc(doc(db, 'organizations', cleanOrgId, 'invites', inviteId), {
      ...inviteData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `organizations/${cleanOrgId}/invites/${inviteId}`
    );
  }
  return inviteData;
}

export async function revokeOrgInvite(orgId: string, inviteId: string): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanInvId = safeId(inviteId);
  try {
    await updateDoc(doc(db, 'organizations', cleanOrgId, 'invites', cleanInvId), {
      status: 'revoked',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `organizations/${cleanOrgId}/invites/${cleanInvId}`
    );
  }
}

export async function acceptOrgInvite(user: User, invite: OrganizationInvite): Promise<void> {
  const uid = safeId(user.uid);
  const email = clampStr(user.email, 200);
  const displayName = clampStr(user.displayName || email.split('@')[0], 120, 'Team Member');
  const cleanOrgId = safeId(invite.orgId);
  const cleanInviteId = safeId(invite.id);

  const batch = writeBatch(db);
  batch.set(doc(db, 'organizations', cleanOrgId, 'members', uid), {
    uid,
    orgId: cleanOrgId,
    email,
    displayName,
    role: invite.role,
    addedBy: invite.invitedBy,
    inviteId: cleanInviteId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'organizations', cleanOrgId, 'invites', cleanInviteId), {
    status: 'accepted',
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'users', uid, 'memberships', cleanOrgId), {
    orgId: cleanOrgId,
    orgName: clampStr(invite.orgName, 120),
    role: invite.role,
    joinedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'users', uid), {
    activeOrgId: cleanOrgId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `organizations/${cleanOrgId}/invites/${cleanInviteId}`
    );
  }
}

export async function updateOrgMemberRole(
  orgId: string,
  memberId: string,
  role: OrgRole
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanMemberId = safeId(memberId);
  try {
    await updateDoc(doc(db, 'organizations', cleanOrgId, 'members', cleanMemberId), {
      role,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `organizations/${cleanOrgId}/members/${cleanMemberId}`
    );
  }
}

export async function removeOrgMember(orgId: string, memberId: string): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanMemberId = safeId(memberId);
  try {
    await deleteDoc(doc(db, 'organizations', cleanOrgId, 'members', cleanMemberId));
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `organizations/${cleanOrgId}/members/${cleanMemberId}`
    );
  }
}

export async function publishClientProposalPortal(
  orgId: string,
  project: EventProject,
  uid: string
): Promise<string> {
  const cleanOrgId = safeId(orgId);
  const cleanProjectId = safeId(project.id);
  const existingShareId = project.shareId && project.shareId.length >= 16 ? safeId(project.shareId) : null;
  const shareId =
    existingShareId ||
    safeId(`prop_${cleanProjectId.slice(0, 12)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`);

  // Strip internal costs, CapEx, W-2 burden, and margin metrics!
  const sanitizedLineItems: SharedProposalLineItem[] = [
    ...project.equipment.map((eq) => {
      const rate = eq.clientDailyRate * (1 - (eq.clientPackageDiscountPercent || 0) / 100);
      return {
        category: eq.category,
        name: clampStr(eq.name, 140),
        description: clampStr(eq.description || '', 200),
        quantity: eq.quantity,
        days: eq.showDays,
        clientSubtotal: Number((rate * eq.quantity * eq.showDays).toFixed(2)),
      };
    }),
    ...project.labor.map((lab) => ({
      category: 'production_crew',
      name: clampStr(lab.role, 140),
      description: `${lab.crewCount} Technician(s) • ${lab.days} Days`,
      quantity: lab.crewCount,
      days: lab.days,
      clientSubtotal: Number((lab.clientBillRate * lab.crewCount * lab.days).toFixed(2)),
    })),
  ].slice(0, 200);

  const clientPricing = {
    equipmentClientRevenue: project.financialSummary.equipmentClientRevenue,
    laborClientRevenue: project.financialSummary.laborClientRevenue,
    travelClientRevenue: project.financialSummary.travelClientRevenue,
    subtotalBeforeTax: project.financialSummary.subtotalBeforeTax,
    effectiveTaxRatePercent: project.financialSummary.effectiveTaxRatePercent,
    totalStateAndLocalTaxes: project.financialSummary.totalStateAndLocalTaxes,
    totalClientInvoice: project.financialSummary.totalClientInvoice,
  };

  const docData = {
    shareId,
    orgId: cleanOrgId,
    projectId: cleanProjectId,
    ownerId: safeId(uid),
    projectName: clampStr(project.name, 200),
    clientName: clampStr(project.clientName, 120),
    clientCompany: clampStr(project.clientCompany, 160),
    venueName: clampStr(project.venueName, 200),
    city: clampStr(project.city, 100),
    state: clampStr(project.state, 10),
    startDate: clampStr(project.startDate, 20),
    endDate: clampStr(project.endDate, 20),
    showDays: Math.max(0, Math.round(project.showDays || 1)),
    attendeeCount: Math.max(0, Math.round(project.attendeeCount || 0)),
    companyInfo: project.companyInfo,
    proposal: project.proposal,
    clientPricing,
    lineItems: sanitizedLineItems,
    status: 'sent' as const,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(doc(db, 'sharedProposals', shareId));
    if (existingSnap.exists()) {
      const updatePayload: Record<string, any> = { ...docData };
      delete updatePayload.shareId;
      delete updatePayload.orgId;
      delete updatePayload.projectId;
      delete updatePayload.ownerId;
      await updateDoc(doc(db, 'sharedProposals', shareId), updatePayload);
    } else {
      await setDoc(doc(db, 'sharedProposals', shareId), {
        ...docData,
        createdAt: serverTimestamp(),
      });
    }

    // Link shareId back to project
    await updateDoc(doc(db, 'organizations', cleanOrgId, 'projects', cleanProjectId), {
      shareId,
      proposalStatus: 'sent',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `sharedProposals/${shareId}`);
  }

  return shareId;
}

export async function fetchSharedProposal(shareId: string): Promise<SharedProposalDoc | null> {
  const cleanShareId = safeId(shareId);
  try {
    const snap = await getDoc(doc(db, 'sharedProposals', cleanShareId));
    if (!snap.exists()) return null;
    return snap.data() as SharedProposalDoc;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `sharedProposals/${cleanShareId}`);
  }
}

export async function submitClientProposalDecision(
  shareId: string,
  status: 'approved' | 'revision_requested',
  clientSignedBy: string,
  clientFeedback: string
): Promise<void> {
  const cleanShareId = safeId(shareId);
  try {
    await updateDoc(doc(db, 'sharedProposals', cleanShareId), {
      status,
      clientSignedBy: clampStr(clientSignedBy, 120),
      clientFeedback: clampStr(clientFeedback, 1000),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `sharedProposals/${cleanShareId}`);
  }
}

const VALID_BUNDLE_CATEGORIES: EquipmentBundleCategory[] = [
  'audio',
  'video',
  'lighting',
  'staging',
  'rigging',
  'power',
  'comms',
  'misc',
  'mixed',
];

export async function saveEquipmentBundleInCloud(
  orgId: string,
  bundle: EquipmentBundle,
  uid: string,
  isNew: boolean
): Promise<EquipmentBundle> {
  const cleanOrgId = safeId(orgId);
  const cleanBundleId = safeId(bundle.id);
  const cleanUid = safeId(uid);
  const cleanCategory: EquipmentBundleCategory = VALID_BUNDLE_CATEGORIES.includes(bundle.category)
    ? bundle.category
    : 'mixed';
  const cleanName = clampStr(bundle.name.trim(), 140, 'Custom Equipment Bundle') || 'Custom Equipment Bundle';
  const cleanDesc = clampStr(bundle.description || '', 400);
  const cleanDiscount = Math.max(0, Math.min(100, Number(bundle.packageDiscountPercent) || 0));
  const cleanItems = (bundle.items || []).slice(0, 60).map((item) => {
    const { id: _ignored, ...rest } = item as EquipmentBundle['items'][number] & { id?: string };
    const cleanedRest = Object.fromEntries(
      Object.entries(rest).filter(([, v]) => v !== undefined)
    ) as EquipmentBundle['items'][number];
    return {
      ...cleanedRest,
      name: clampStr(rest.name, 140, 'Equipment Item'),
      description: clampStr(rest.description || '', 250),
      quantity: Math.max(1, Math.round(Number(rest.quantity) || 1)),
      showDays: Math.max(1, Math.round(Number(rest.showDays) || 1)),
      clientDailyRate: Math.max(0, Number(rest.clientDailyRate) || 0),
      clientPackageDiscountPercent: cleanDiscount,
    };
  });

  if (cleanItems.length === 0) {
    throw new Error('A bundle must include at least one equipment item.');
  }

  const ref = doc(db, 'organizations', cleanOrgId, 'equipmentBundles', cleanBundleId);
  const path = `organizations/${cleanOrgId}/equipmentBundles/${cleanBundleId}`;

  try {
    if (isNew) {
      await setDoc(ref, {
        id: cleanBundleId,
        orgId: cleanOrgId,
        name: cleanName,
        category: cleanCategory,
        description: cleanDesc,
        packageDiscountPercent: cleanDiscount,
        items: cleanItems,
        createdBy: cleanUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: cleanName,
        category: cleanCategory,
        description: cleanDesc,
        packageDiscountPercent: cleanDiscount,
        items: cleanItems,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }

  return {
    id: cleanBundleId,
    orgId: cleanOrgId,
    name: cleanName,
    category: cleanCategory,
    description: cleanDesc,
    packageDiscountPercent: cleanDiscount,
    items: cleanItems,
    isBuiltIn: false,
    createdBy: bundle.createdBy || cleanUid,
    createdAt: bundle.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function deleteEquipmentBundleInCloud(
  orgId: string,
  bundleId: string
): Promise<void> {
  const cleanOrgId = safeId(orgId);
  const cleanBundleId = safeId(bundleId);
  try {
    await deleteDoc(doc(db, 'organizations', cleanOrgId, 'equipmentBundles', cleanBundleId));
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.DELETE,
      `organizations/${cleanOrgId}/equipmentBundles/${cleanBundleId}`
    );
  }
}
