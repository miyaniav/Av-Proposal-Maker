import { CompanyInfo, ProposalSections } from './project';

export type PlanId = 'starter' | 'pro' | 'enterprise';
export type BillingCycle = 'monthly' | 'annual';
export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled';
export type OrgRole = 'owner' | 'producer' | 'estimator' | 'viewer';

export interface SaaSPlan {
  id: PlanId;
  name: string;
  audience: string;
  description: string;
  monthlyPrice: number;
  annualPricePerMonth: number;
  annualAvailable?: boolean;
  maxProjects: number;
  maxSeats: number;
  aiGenerationsLimit: number;
  maxSnapshotsPerProject: number;
  features: string[];
  highlighted?: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  activeOrgId?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface UserMembership {
  orgId: string;
  orgName: string;
  role: OrgRole;
  joinedAt?: any;
}

export interface StripeBillingMetadata {
  subscriptionStatus?: SubscriptionStatus;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  stripeCheckoutSessionId?: string;
  currentPeriodEnd?: string;
}

export interface Organization {
  id: string;
  name: string;
  ownerId: string;
  planId: PlanId;
  billingCycle: BillingCycle;
  subscriptionStatus: SubscriptionStatus;
  aiGenerationsUsed: number;
  aiGenerationsLimit: number;
  maxProjects: number;
  maxSeats: number;
  companyInfo: CompanyInfo;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  stripeCheckoutSessionId?: string;
  currentPeriodEnd?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface OrganizationMember {
  uid: string;
  orgId: string;
  email: string;
  displayName: string;
  role: OrgRole;
  addedBy: string;
  inviteId?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface OrganizationInvite {
  id: string;
  orgId: string;
  orgName: string;
  email: string;
  role: Exclude<OrgRole, 'owner'>;
  status: 'pending' | 'accepted' | 'revoked';
  invitedBy: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface SharedProposalLineItem {
  category: string;
  name: string;
  description?: string;
  quantity: number;
  days: number;
  clientSubtotal: number;
}

export interface SharedProposalDoc {
  shareId: string;
  orgId: string;
  projectId: string;
  ownerId: string;
  projectName: string;
  clientName: string;
  clientCompany: string;
  venueName: string;
  city: string;
  state: string;
  startDate: string;
  endDate: string;
  showDays: number;
  attendeeCount: number;
  companyInfo: CompanyInfo;
  proposal: ProposalSections;
  clientPricing: {
    equipmentClientRevenue: number;
    laborClientRevenue: number;
    travelClientRevenue: number;
    subtotalBeforeTax: number;
    effectiveTaxRatePercent: number;
    totalStateAndLocalTaxes: number;
    totalClientInvoice: number;
  };
  lineItems: SharedProposalLineItem[];
  status: 'sent' | 'approved' | 'revision_requested';
  clientSignedBy?: string;
  clientFeedback?: string;
  createdAt?: any;
  updatedAt?: any;
}
