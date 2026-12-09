import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import Stripe from 'stripe';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { initializeApp as initializeAdminApp, getApps as getAdminApps, getApp as getAdminApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase projectId safely for ID token verification (requires zero IAM)
let firebaseProjectId = process.env.FIREBASE_PROJECT_ID || '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const rawCfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
    if (rawCfg?.projectId && rawCfg.projectId !== 'remixed-project-id') {
      firebaseProjectId = rawCfg.projectId;
    }
  }
} catch (err) {
  console.warn('Could not read firebase-applet-config.json on server:', err);
}

const adminApp = firebaseProjectId
  ? getAdminApps().length
    ? getAdminApp()
    : initializeAdminApp({ projectId: firebaseProjectId })
  : null;

interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified?: boolean;
  };
}

async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
) {
  if (!adminApp) {
    return res.status(503).json({
      error: 'Authentication verifier is not configured on the server.',
    });
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication required. Please sign in with your Google workspace account.',
    });
  }

  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 8192) {
    return res.status(401).json({ error: 'Invalid authentication token.' });
  }

  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(idToken);
    if (!decoded.email_verified) {
      return res.status(403).json({
        error: 'Verified email required to access AI production services.',
      });
    }
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'Your session expired or token is invalid. Please sign in again.',
    });
  }
}

function resolveServerPort(): number {
  const portArgIdx = process.argv.indexOf('--port');
  if (portArgIdx !== -1 && process.argv[portArgIdx + 1]) {
    const argPort = parseInt(process.argv[portArgIdx + 1], 10);
    if (Number.isFinite(argPort) && argPort > 0) return argPort;
  }
  const envPort = parseInt(process.env.PORT || '', 10);
  const nginxPort = parseInt(process.env.NGINX_PORT || '', 10);
  if (Number.isFinite(envPort) && envPort > 0 && envPort !== nginxPort) {
    return envPort;
  }
  const defaultAppPort = parseInt(process.env.DEFAULT_APP_PORT || '3000', 10);
  return Number.isFinite(defaultAppPort) && defaultAppPort > 0 ? defaultAppPort : 3000;
}

const app = express();
const PORT = resolveServerPort();
const isProd = process.env.NODE_ENV === 'production';

type ServerPlanId = 'starter' | 'pro' | 'enterprise';
type ServerBillingCycle = 'monthly' | 'annual';
type ServerSubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled';

interface ServerPlanSpec {
  id: ServerPlanId;
  name: string;
  description: string;
  monthlyCents: number;
  annualCents: number;
}

const SERVER_PLANS: Record<ServerPlanId, ServerPlanSpec> = {
  starter: {
    id: 'starter',
    name: 'Solo Producer',
    description: 'Essential budgeting, 50-state tax engine, and proposal builder (up to 3 projects, 1 seat).',
    monthlyCents: 1000,
    annualCents: 0,
  },
  pro: {
    id: 'pro',
    name: 'Studio Pro',
    description: 'Multi-project inventory modeling, team RBAC, and white-label client portals (50 projects, 10 seats).',
    monthlyCents: 2000,
    annualCents: 24000,
  },
  enterprise: {
    id: 'enterprise',
    name: 'Touring Fleet',
    description: 'High-volume estimating, RBAC governance, and fleet dispatch intelligence (1,000 projects, 50 seats).',
    monthlyCents: 3000,
    annualCents: 36000,
  },
};

const VALID_ORG_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_STRIPE_ID_REGEX = /^[a-zA-Z0-9_]{3,128}$/;

interface WebhookSubscriptionRecord {
  orgId: string;
  planId: ServerPlanId;
  billingCycle: ServerBillingCycle;
  subscriptionStatus: ServerSubscriptionStatus;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  currentPeriodEnd?: string;
  updatedAt: string;
  lastEventType: string;
}

const webhookSubscriptionsByOrg = new Map<string, WebhookSubscriptionRecord>();
const webhookSubscriptionsBySubId = new Map<string, WebhookSubscriptionRecord>();

function getStripeClient(): Stripe | null {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    return null;
  }
  return new Stripe(secretKey);
}

function getConfiguredStripePriceId(
  planId: ServerPlanId,
  billingCycle: ServerBillingCycle
): string | null {
  const map: Record<ServerPlanId, Record<ServerBillingCycle, string | undefined>> = {
    starter: {
      monthly: process.env.STRIPE_PRICE_STARTER_MONTHLY,
      annual: process.env.STRIPE_PRICE_STARTER_ANNUAL,
    },
    pro: {
      monthly: process.env.STRIPE_PRICE_PRO_MONTHLY,
      annual: process.env.STRIPE_PRICE_PRO_ANNUAL,
    },
    enterprise: {
      monthly: process.env.STRIPE_PRICE_ENTERPRISE_MONTHLY,
      annual: process.env.STRIPE_PRICE_ENTERPRISE_ANNUAL,
    },
  };
  const val = map[planId]?.[billingCycle]?.trim();
  return val && val.startsWith('price_') ? val : null;
}

function getSafeOrigin(req: Request): string {
  const configuredAppUrl = process.env.APP_URL?.trim();
  if (configuredAppUrl) {
    try {
      const parsed = new URL(configuredAppUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // ignore invalid APP_URL
    }
  }

  const originHeader = req.headers.origin;
  if (typeof originHeader === 'string' && originHeader) {
    try {
      const parsed = new URL(originHeader);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return parsed.origin;
      }
    } catch {
      // ignore invalid Origin
    }
  }

  const forwardedProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const safeProto = forwardedProto === 'http' ? 'http' : 'https';
  const rawHost = String(req.headers['x-forwarded-host'] || req.get('host') || 'localhost:3000')
    .split(',')[0]
    .trim();
  const safeHost = /^[a-zA-Z0-9.:-]+$/.test(rawHost) ? rawHost : 'localhost:3000';
  return `${safeProto}://${safeHost}`;
}

function normalizeSubscriptionStatus(rawStatus?: string | null): ServerSubscriptionStatus {
  switch (rawStatus) {
    case 'active':
      return 'active';
    case 'trialing':
      return 'trialing';
    case 'past_due':
    case 'unpaid':
    case 'incomplete':
      return 'past_due';
    case 'canceled':
    case 'incomplete_expired':
    case 'paused':
      return 'canceled';
    default:
      return 'active';
  }
}

function extractPeriodEndIso(sub: any): string | undefined {
  const ts =
    typeof sub?.current_period_end === 'number'
      ? sub.current_period_end
      : typeof sub?.items?.data?.[0]?.current_period_end === 'number'
      ? sub.items.data[0].current_period_end
      : null;
  return ts ? new Date(ts * 1000).toISOString() : undefined;
}

function inferPlanAndCycleFromSubscription(
  sub: Stripe.Subscription,
  fallbackPlan: ServerPlanId = 'pro',
  fallbackCycle: ServerBillingCycle = 'monthly'
): { planId: ServerPlanId; billingCycle: ServerBillingCycle } {
  const metaPlan = sub.metadata?.planId;
  const metaCycle = sub.metadata?.billingCycle;

  let planId: ServerPlanId =
    metaPlan === 'starter' || metaPlan === 'pro' || metaPlan === 'enterprise'
      ? metaPlan
      : fallbackPlan;
  let billingCycle: ServerBillingCycle =
    metaCycle === 'monthly' || metaCycle === 'annual' ? metaCycle : fallbackCycle;

  const firstItem = sub.items?.data?.[0];
  const price = firstItem?.price;
  if (price) {
    if (price.recurring?.interval === 'year') billingCycle = 'annual';
    else if (price.recurring?.interval === 'month') billingCycle = 'monthly';

    const priceId = price.id;
    for (const p of ['starter', 'pro', 'enterprise'] as ServerPlanId[]) {
      for (const c of ['monthly', 'annual'] as ServerBillingCycle[]) {
        if (getConfiguredStripePriceId(p, c) === priceId) {
          return { planId: p, billingCycle: c };
        }
      }
    }

    const amount = price.unit_amount;
    if (amount === 1000 || amount === 2000 || amount === 3000) {
      planId = amount === 1000 ? 'starter' : amount === 2000 ? 'pro' : 'enterprise';
    } else if (amount === 24000 || amount === 36000) {
      planId = amount === 24000 ? 'pro' : 'enterprise';
    }
  }

  return { planId, billingCycle };
}

function cacheSubscriptionRecord(record: WebhookSubscriptionRecord) {
  webhookSubscriptionsByOrg.set(record.orgId, record);
  webhookSubscriptionsBySubId.set(record.stripeSubscriptionId, record);
}

// Stripe Webhook Endpoint MUST be mounted before express.json() so signature verification gets raw body bytes
app.post(
  '/api/stripe/webhook',
  express.raw({ type: 'application/json' }),
  async (req: Request, res: Response) => {
    const stripe = getStripeClient();
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!stripe || !webhookSecret) {
      return res.status(503).json({
        error: 'Stripe webhook endpoint is not configured on the server.',
      });
    }

    const signature = req.headers['stripe-signature'];
    if (typeof signature !== 'string' || !signature) {
      return res.status(400).json({ error: 'Missing Stripe-Signature header.' });
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.body, signature, webhookSecret);
    } catch (err: any) {
      console.warn('Stripe webhook signature verification failed:', err?.message);
      return res.status(400).json({ error: `Webhook signature verification failed.` });
    }

    try {
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          const orgId = session.metadata?.orgId || session.client_reference_id || '';
          const subId =
            typeof session.subscription === 'string'
              ? session.subscription
              : session.subscription?.id || '';
          const custId =
            typeof session.customer === 'string'
              ? session.customer
              : session.customer?.id || '';
          if (orgId && subId) {
            const sub = await stripe.subscriptions.retrieve(subId);
            const fallbackPlan =
              session.metadata?.planId === 'starter' ||
              session.metadata?.planId === 'pro' ||
              session.metadata?.planId === 'enterprise'
                ? session.metadata.planId
                : 'pro';
            const fallbackCycle =
              session.metadata?.billingCycle === 'annual' ? 'annual' : 'monthly';
            const { planId, billingCycle } = inferPlanAndCycleFromSubscription(
              sub,
              fallbackPlan,
              fallbackCycle
            );
            cacheSubscriptionRecord({
              orgId,
              planId,
              billingCycle,
              subscriptionStatus: normalizeSubscriptionStatus(sub.status),
              stripeCustomerId: custId || (typeof sub.customer === 'string' ? sub.customer : sub.customer.id),
              stripeSubscriptionId: sub.id,
              currentPeriodEnd: extractPeriodEndIso(sub),
              updatedAt: new Date().toISOString(),
              lastEventType: event.type,
            });
          }
          break;
        }
        case 'customer.subscription.created':
        case 'customer.subscription.updated':
        case 'customer.subscription.deleted': {
          const sub = event.data.object as Stripe.Subscription;
          const existing = webhookSubscriptionsBySubId.get(sub.id);
          const orgId = sub.metadata?.orgId || existing?.orgId || '';
          if (orgId) {
            const { planId, billingCycle } = inferPlanAndCycleFromSubscription(
              sub,
              existing?.planId || 'pro',
              existing?.billingCycle || 'monthly'
            );
            cacheSubscriptionRecord({
              orgId,
              planId,
              billingCycle,
              subscriptionStatus:
                event.type === 'customer.subscription.deleted'
                  ? 'canceled'
                  : normalizeSubscriptionStatus(sub.status),
              stripeCustomerId:
                typeof sub.customer === 'string' ? sub.customer : sub.customer?.id || '',
              stripeSubscriptionId: sub.id,
              currentPeriodEnd: extractPeriodEndIso(sub),
              updatedAt: new Date().toISOString(),
              lastEventType: event.type,
            });
          }
          break;
        }
        case 'invoice.payment_failed': {
          const invoice = event.data.object as any;
          const subId =
            typeof invoice?.subscription === 'string'
              ? invoice.subscription
              : invoice?.subscription?.id || invoice?.parent?.subscription_details?.subscription || '';
          if (subId && webhookSubscriptionsBySubId.has(subId)) {
            const existing = webhookSubscriptionsBySubId.get(subId)!;
            cacheSubscriptionRecord({
              ...existing,
              subscriptionStatus: 'past_due',
              updatedAt: new Date().toISOString(),
              lastEventType: event.type,
            });
          }
          break;
        }
        default:
          break;
      }
      return res.json({ received: true });
    } catch (err: any) {
      console.error('Error processing Stripe webhook event:', err?.message || err);
      return res.status(500).json({ error: 'Failed to process webhook event.' });
    }
  }
);

app.use(express.json({ limit: '2mb' }));

// Helper to initialize Google GenAI SDK
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function formatGeminiError(
  error: any,
  fallbackMessage: string
): { status: number; message: string; isAuthError: boolean; skipFallback: boolean } {
  const rawMessage = String(error?.message || error || '');
  const statusCode = Number(error?.status || error?.code || 0);
  const lower = rawMessage.toLowerCase();

  const isAuthError =
    statusCode === 401 ||
    statusCode === 403 ||
    lower.includes('api key not valid') ||
    lower.includes('api_key_invalid') ||
    lower.includes('unauthenticated') ||
    lower.includes('permission_denied') ||
    lower.includes('access_token_type_unsupported');

  if (isAuthError) {
    return {
      status: statusCode === 403 ? 403 : 401,
      message:
        'Gemini API key is missing or invalid for this model. Please select or update your API key in Settings > Secrets.',
      isAuthError: true,
      skipFallback: true,
    };
  }

  if (statusCode === 402 || lower.includes('prepayment credits')) {
    return {
      status: 402,
      message:
        'Gemini API prepayment credits are depleted. Please update your project billing in AI Studio or select another key in Settings > Secrets.',
      isAuthError: false,
      skipFallback: true,
    };
  }

  if (statusCode === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'Gemini API quota exceeded. Please check your billing-enabled API key in Settings > Secrets.',
      isAuthError: false,
      skipFallback: false,
    };
  }

  if (statusCode === 404 || lower.includes('not_found')) {
    return {
      status: 404,
      message: 'The configured Gemini model was not found or is unsupported.',
      isAuthError: false,
      skipFallback: false,
    };
  }

  return {
    status: statusCode >= 400 && statusCode < 600 ? statusCode : 500,
    message: fallbackMessage,
    isAuthError: false,
    skipFallback: false,
  };
}

// Public SaaS Healthcheck Endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'event-production-studio-saas',
    authConfigured: Boolean(adminApp),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY?.trim()),
    timestamp: new Date().toISOString(),
  });
});

// Public Stripe Configuration & Readiness Endpoint
app.get('/api/stripe/config', async (_req: Request, res: Response) => {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim() || '';
  const publishableKey =
    process.env.STRIPE_PUBLISHABLE_KEY?.trim() ||
    process.env.VITE_STRIPE_PUBLISHABLE_KEY?.trim() ||
    '';

  const secretKeyMode = !secretKey
    ? 'unconfigured'
    : secretKey.startsWith('sk_live_') || secretKey.startsWith('rk_live_')
    ? 'live'
    : secretKey.startsWith('sk_test_') || secretKey.startsWith('rk_test_')
    ? 'test'
    : 'invalid';

  const publishableKeyMode = !publishableKey
    ? 'unconfigured'
    : publishableKey.startsWith('pk_live_')
    ? 'live'
    : publishableKey.startsWith('pk_test_')
    ? 'test'
    : 'invalid';

  const keyModeMismatch =
    (secretKeyMode === 'live' && publishableKeyMode === 'test') ||
    (secretKeyMode === 'test' && publishableKeyMode === 'live');

  const configuredPrices = {
    starterMonthly: Boolean(getConfiguredStripePriceId('starter', 'monthly')),
    proMonthly: Boolean(getConfiguredStripePriceId('pro', 'monthly')),
    proAnnual: Boolean(getConfiguredStripePriceId('pro', 'annual')),
    enterpriseMonthly: Boolean(getConfiguredStripePriceId('enterprise', 'monthly')),
    enterpriseAnnual: Boolean(getConfiguredStripePriceId('enterprise', 'annual')),
  };

  let stripeApiReachable = false;
  let stripeApiError: string | null = null;
  const stripe = getStripeClient();
  if (stripe) {
    try {
      await stripe.prices.list({ limit: 1 });
      stripeApiReachable = true;
    } catch (err: any) {
      stripeApiError = err?.message || 'Stripe API authentication failed.';
    }
  }

  const mode =
    secretKeyMode === 'live' || secretKeyMode === 'test' ? secretKeyMode : 'unconfigured';

  res.json({
    configured: Boolean(secretKey),
    mode,
    secretKeyMode,
    publishableKeyMode,
    keyModeMismatch,
    publishableKey,
    customCheckoutEnabled: Boolean(secretKey && publishableKey && !keyModeMismatch),
    webhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim()),
    configuredPrices,
    stripeApiReachable,
    stripeApiError,
    plans: SERVER_PLANS,
  });
});

// Create Authenticated Stripe Checkout Subscription Session (Custom Elements clientSecret or Hosted URL)
app.post(
  '/api/stripe/create-checkout-session',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const stripe = getStripeClient();
      if (!stripe) {
        return res.status(503).json({
          error:
            'Stripe billing is not yet configured on the server. Add STRIPE_SECRET_KEY in Settings > Secrets.',
        });
      }

      const { orgId, planId, billingCycle, customerId, uiMode } = req.body || {};
      if (typeof orgId !== 'string' || !VALID_ORG_ID_REGEX.test(orgId)) {
        return res.status(400).json({ error: 'Valid organization ID is required.' });
      }
      if (planId !== 'starter' && planId !== 'pro' && planId !== 'enterprise') {
        return res.status(400).json({ error: 'Invalid subscription tier requested.' });
      }
      if (billingCycle !== 'monthly' && billingCycle !== 'annual') {
        return res.status(400).json({ error: 'Billing cycle must be monthly or annual.' });
      }

      const publishableKey =
        process.env.STRIPE_PUBLISHABLE_KEY?.trim() ||
        process.env.VITE_STRIPE_PUBLISHABLE_KEY?.trim() ||
        '';
      const resolvedUiMode: 'elements' | 'hosted' =
        uiMode === 'hosted'
          ? 'hosted'
          : uiMode === 'elements' || Boolean(publishableKey)
          ? 'elements'
          : 'hosted';

      const configuredPriceId = getConfiguredStripePriceId(planId, billingCycle);
      if (!configuredPriceId) {
        return res.status(503).json({
          error: `Stripe Price ID is not configured for ${planId} (${billingCycle}). Add the matching STRIPE_PRICE_* value in Settings > Secrets before accepting subscriptions.`,
        });
      }
      const baseUrl = getSafeOrigin(req);

      // Verify existing customer ownership before attaching to Checkout
      let verifiedCustomerId: string | undefined;
      if (typeof customerId === 'string' && VALID_STRIPE_ID_REGEX.test(customerId)) {
        try {
          const subs = await stripe.subscriptions.list({
            customer: customerId,
            status: 'all',
            limit: 10,
          });
          if (subs.data.some((s) => s.metadata?.orgId === orgId)) {
            verifiedCustomerId = customerId;
          }
        } catch {
          verifiedCustomerId = undefined;
        }
      }

      const lineItem: Stripe.Checkout.SessionCreateParams.LineItem = {
        price: configuredPriceId,
        quantity: 1,
      };

      const returnUrl = `${baseUrl}/?stripe_status=success&org_id=${encodeURIComponent(
        orgId
      )}&session_id={CHECKOUT_SESSION_ID}`;

      const sessionParams: Stripe.Checkout.SessionCreateParams = {
        mode: 'subscription',
        line_items: [lineItem],
        client_reference_id: orgId,
        allow_promotion_codes: true,
        metadata: {
          orgId,
          uid: req.user!.uid,
          planId,
          billingCycle,
        },
        subscription_data: {
          trial_period_days: 14,
          metadata: {
            orgId,
            uid: req.user!.uid,
            planId,
            billingCycle,
          },
        },
        ...(resolvedUiMode === 'elements'
          ? {
              ui_mode: 'elements' as const,
              return_url: returnUrl,
            }
          : {
              success_url: returnUrl,
              cancel_url: `${baseUrl}/?stripe_status=cancel&org_id=${encodeURIComponent(orgId)}`,
            }),
      };

      if (verifiedCustomerId) {
        sessionParams.customer = verifiedCustomerId;
      } else if (req.user?.email) {
        sessionParams.customer_email = req.user.email;
      }

      const session = await stripe.checkout.sessions.create(sessionParams);
      return res.json({
        sessionId: session.id,
        clientSecret: session.client_secret || undefined,
        url: session.url || undefined,
        uiMode: resolvedUiMode,
      });
    } catch (error: any) {
      console.error('Error creating Stripe Checkout session:', error?.message || error);
      return res.status(500).json({
        error: error?.message || 'Could not start Stripe Checkout session.',
      });
    }
  }
);

// Verify Completed Stripe Checkout Session against Stripe API
app.post(
  '/api/stripe/verify-session',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const stripe = getStripeClient();
      if (!stripe) {
        return res.status(503).json({
          error: 'Stripe billing is not configured on the server.',
        });
      }

      const { sessionId, orgId } = req.body || {};
      if (typeof orgId !== 'string' || !VALID_ORG_ID_REGEX.test(orgId)) {
        return res.status(400).json({ error: 'Valid organization ID is required.' });
      }
      if (typeof sessionId !== 'string' || !VALID_STRIPE_ID_REGEX.test(sessionId)) {
        return res.status(400).json({ error: 'Valid Stripe Checkout session ID is required.' });
      }

      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['subscription'],
      });

      if (session.metadata?.orgId !== orgId || session.client_reference_id !== orgId) {
        return res.status(403).json({
          error: 'Checkout session does not belong to this workspace.',
        });
      }
      if (session.metadata?.uid && session.metadata.uid !== req.user!.uid) {
        return res.status(403).json({
          error: 'Checkout session was initiated by a different user account.',
        });
      }

      const isComplete =
        session.status === 'complete' &&
        (session.payment_status === 'paid' || session.payment_status === 'no_payment_required');
      if (!isComplete) {
        return res.status(409).json({
          error:
            'Checkout payment is not completed yet. Complete payment in Stripe Checkout and try verifying again.',
        });
      }

      const subObj =
        typeof session.subscription === 'string'
          ? await stripe.subscriptions.retrieve(session.subscription)
          : (session.subscription as Stripe.Subscription | null);

      const fallbackPlan: ServerPlanId =
        session.metadata?.planId === 'starter' ||
        session.metadata?.planId === 'pro' ||
        session.metadata?.planId === 'enterprise'
          ? session.metadata.planId
          : 'pro';
      const fallbackCycle: ServerBillingCycle =
        session.metadata?.billingCycle === 'annual' ? 'annual' : 'monthly';

      const { planId, billingCycle } = subObj
        ? inferPlanAndCycleFromSubscription(subObj, fallbackPlan, fallbackCycle)
        : { planId: fallbackPlan, billingCycle: fallbackCycle };

      const subscriptionStatus: ServerSubscriptionStatus = subObj
        ? normalizeSubscriptionStatus(subObj.status)
        : 'active';

      const stripeCustomerId =
        typeof session.customer === 'string'
          ? session.customer
          : session.customer?.id ||
            (subObj && typeof subObj.customer === 'string' ? subObj.customer : '') ||
            '';
      const stripeSubscriptionId = subObj?.id || '';
      const currentPeriodEnd = subObj ? extractPeriodEndIso(subObj) : undefined;

      if (stripeSubscriptionId) {
        cacheSubscriptionRecord({
          orgId,
          planId,
          billingCycle,
          subscriptionStatus,
          stripeCustomerId,
          stripeSubscriptionId,
          currentPeriodEnd,
          updatedAt: new Date().toISOString(),
          lastEventType: 'verify_session',
        });
      }

      return res.json({
        verified: true,
        planId,
        billingCycle,
        subscriptionStatus,
        stripeCustomerId,
        stripeSubscriptionId,
        stripeCheckoutSessionId: session.id,
        currentPeriodEnd,
      });
    } catch (error: any) {
      console.error('Error verifying Stripe Checkout session:', error?.message || error);
      return res.status(500).json({
        error: error?.message || 'Could not verify Stripe Checkout session.',
      });
    }
  }
);

// Sync Live Subscription State from Stripe API & Webhook Cache
app.post(
  '/api/stripe/sync-subscription',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const stripe = getStripeClient();
      if (!stripe) {
        return res.status(503).json({
          error: 'Stripe billing is not configured on the server.',
        });
      }

      const { orgId, stripeSubscriptionId } = req.body || {};
      if (typeof orgId !== 'string' || !VALID_ORG_ID_REGEX.test(orgId)) {
        return res.status(400).json({ error: 'Valid organization ID is required.' });
      }

      const cached = webhookSubscriptionsByOrg.get(orgId);
      const targetSubId =
        typeof stripeSubscriptionId === 'string' && VALID_STRIPE_ID_REGEX.test(stripeSubscriptionId)
          ? stripeSubscriptionId
          : cached?.stripeSubscriptionId;

      if (!targetSubId) {
        return res.status(404).json({
          error: 'No Stripe subscription is linked to this workspace yet.',
        });
      }

      const sub = await stripe.subscriptions.retrieve(targetSubId);
      if (sub.metadata?.orgId && sub.metadata.orgId !== orgId) {
        return res.status(403).json({
          error: 'Subscription does not belong to this workspace.',
        });
      }
      if (!sub.metadata?.orgId && cached?.orgId !== orgId) {
        return res.status(403).json({
          error: 'Subscription ownership could not be verified for this workspace.',
        });
      }

      const { planId, billingCycle } = inferPlanAndCycleFromSubscription(
        sub,
        cached?.planId || 'pro',
        cached?.billingCycle || 'monthly'
      );
      const subscriptionStatus =
        cached?.stripeSubscriptionId === sub.id &&
        cached?.lastEventType === 'customer.subscription.deleted'
          ? 'canceled'
          : normalizeSubscriptionStatus(sub.status);
      const stripeCustomerId =
        typeof sub.customer === 'string' ? sub.customer : sub.customer?.id || '';
      const currentPeriodEnd = extractPeriodEndIso(sub);

      cacheSubscriptionRecord({
        orgId,
        planId,
        billingCycle,
        subscriptionStatus,
        stripeCustomerId,
        stripeSubscriptionId: sub.id,
        currentPeriodEnd,
        updatedAt: new Date().toISOString(),
        lastEventType: 'sync_subscription',
      });

      return res.json({
        synced: true,
        planId,
        billingCycle,
        subscriptionStatus,
        stripeCustomerId,
        stripeSubscriptionId: sub.id,
        currentPeriodEnd,
      });
    } catch (error: any) {
      console.error('Error syncing Stripe subscription:', error?.message || error);
      return res.status(500).json({
        error: error?.message || 'Could not sync Stripe subscription.',
      });
    }
  }
);

// Create Authenticated Stripe Customer Billing Portal Session
app.post(
  '/api/stripe/create-portal-session',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const stripe = getStripeClient();
      if (!stripe) {
        return res.status(503).json({
          error: 'Stripe billing is not configured on the server.',
        });
      }

      const { orgId, stripeCustomerId } = req.body || {};
      if (typeof orgId !== 'string' || !VALID_ORG_ID_REGEX.test(orgId)) {
        return res.status(400).json({ error: 'Valid organization ID is required.' });
      }
      if (typeof stripeCustomerId !== 'string' || !VALID_STRIPE_ID_REGEX.test(stripeCustomerId)) {
        return res.status(400).json({
          error: 'A valid Stripe customer ID is required to open the billing portal.',
        });
      }

      // Verify the customer owns a subscription for this orgId
      const subs = await stripe.subscriptions.list({
        customer: stripeCustomerId,
        status: 'all',
        limit: 10,
      });
      const cached = webhookSubscriptionsByOrg.get(orgId);
      const ownsCustomer =
        subs.data.some((s) => s.metadata?.orgId === orgId) ||
        cached?.stripeCustomerId === stripeCustomerId;

      if (!ownsCustomer) {
        return res.status(403).json({
          error: 'Stripe customer record does not match this workspace.',
        });
      }

      const baseUrl = getSafeOrigin(req);
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: stripeCustomerId,
        return_url: `${baseUrl}/?stripe_status=portal_return&org_id=${encodeURIComponent(orgId)}`,
      });

      return res.json({ url: portalSession.url });
    } catch (error: any) {
      console.error('Error creating Stripe billing portal session:', error?.message || error);
      return res.status(500).json({
        error: error?.message || 'Could not create Stripe billing portal session.',
      });
    }
  }
);

// AI Proposal Generation Endpoint using Thinking Mode with gemini-4-argon
app.post(
  '/api/generate-proposal',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { project, promptInstruction } = req.body || {};
      if (!project || typeof project !== 'object' || typeof project.name !== 'string') {
        return res.status(400).json({ error: 'Valid project payload is required.' });
      }
      if (promptInstruction && (typeof promptInstruction !== 'string' || promptInstruction.length > 1500)) {
        return res.status(400).json({ error: 'Prompt instruction must be a string under 1,500 characters.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(500).json({
          error: 'GEMINI_API_KEY is not configured on the server. Please check Settings > Secrets.',
        });
      }

      const systemInstruction = `You are a world-class Corporate Audio-Visual (AV) Production Director and Senior Technical Producer at "${String(project.companyInfo?.companyName || 'My Production Studio').slice(0, 120)}".
You write authoritative, impeccably structured, client-winning live event production proposals.
The tone is polished, executive, reassuring, highly technically competent, and transparent.

Your output must be structured cleanly with the following required sections:
1. LETTER OF INTENT (LOI): Addressed to client/planner, formal commitment, dates, location.
2. EXECUTIVE SUMMARY: Event vision, production objectives, turnkey technology overview, risk mitigation.
3. INTRODUCTION, COMPANY QUALIFICATIONS & REFERENCES: Company history, production capabilities, certifications, industry safety standards, verified client references.
4. TECHNICAL PROPOSAL & SCOPE OF WORK:
   - Audio Engineering & Wireless Frequency Coordination
   - Video Systems, Switching & Display (LED / Laser Projection)
   - Theatrical & Intelligent Lighting Design
   - Staging, Rigging Safety & Power Distribution
   - Technical Crew Matrix & Run-of-Show / Load-In Timeline
5. CONCLUSION: Quality guarantee, dedicated onsite producer promise, next steps.
6. APPENDIX: FINAL COST PROPOSAL & INVESTMENT SCHEDULE:
   - Itemized financial schedule (Equipment, Labor + Burden, Logistics/Travel/Trucking)
   - Commissions structure (Venue & Meeting Planner)
   - State Tax calculation
   - Total Gross Investment & Payment Milestones
   - Terms, Rider & Acceptance Signature Block

Incorporate specific numbers, venue details, and equipment sourcing insights from the provided project data.`;

      const projectDataSummary = JSON.stringify(
        {
          eventName: String(project.name).slice(0, 200),
          clientName: String(project.clientName || '').slice(0, 120),
          clientCompany: String(project.clientCompany || '').slice(0, 160),
          clientEmail: String(project.clientEmail || '').slice(0, 200),
          meetingPlanner: String(project.meetingPlanner || '').slice(0, 160),
          venueName: String(project.venueName || '').slice(0, 200),
          eventCity: String(project.city || '').slice(0, 100),
          eventState: String(project.state || '').slice(0, 10),
          eventDates: `${project.startDate} to ${project.endDate} (${project.showDays} show days, ${project.loadInDays} load-in/rehearsal days)`,
          attendeeCount: Number(project.attendeeCount || 0),
          equipmentLineItemsCount: Array.isArray(project.equipment) ? project.equipment.length : 0,
          equipmentCategories: Array.isArray(project.equipment)
            ? project.equipment.slice(0, 80).map((e: any) => ({
                name: e.name,
                category: e.category,
                sourcing: e.sourcing,
                quantity: e.quantity,
                clientRate: e.clientDailyRate,
              }))
            : [],
          laborCrew: Array.isArray(project.labor)
            ? project.labor.slice(0, 50).map((l: any) => ({
                role: l.role,
                type: l.type,
                days: l.days,
                rate: l.baseRate,
                clientBillRate: l.clientBillRate,
              }))
            : [],
          travelAndLogistics: project.travel,
          financialSummary: project.financialSummary,
          companyInfo: project.companyInfo,
        },
        null,
        2
      );

      const userPrompt = `Please generate a comprehensive, ready-to-present Event Production & AV Proposal for the following project:
${projectDataSummary}

${promptInstruction ? `Special client instructions to prioritize: "${promptInstruction}"` : ''}

Format with elegant Markdown headings, clean bullet points, and realistic professional technical language.`;

      let generatedText = '';
      let usedModel = 'gemini-4-argon';

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-argon',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });
        generatedText = response.text || '';
      } catch (argonError: any) {
        const formatted = formatGeminiError(argonError, 'Failed to generate proposal using AI service.');
        if (formatted.skipFallback) {
          throw argonError;
        }
        usedModel = 'gemini-4-hydrogen';
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });
        generatedText = response.text || '';
      }

      return res.json({
        success: true,
        proposalText: generatedText,
        modelUsed: usedModel,
      });
    } catch (error: any) {
      const formatted = formatGeminiError(error, 'Failed to generate proposal using AI service.');
      if (formatted.status >= 500) {
        console.error('Error generating proposal:', error);
      }
      return res.status(formatted.status).json({
        error: formatted.message,
      });
    }
  }
);

// AI Advisor & Optimization Endpoint
app.post(
  '/api/ai-assist',
  requireFirebaseAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { action, project, query } = req.body || {};
      if (!project || typeof project !== 'object' || typeof project.name !== 'string') {
        return res.status(400).json({ error: 'Valid project payload is required.' });
      }
      if (query && (typeof query !== 'string' || query.length > 3000)) {
        return res.status(400).json({ error: 'Query must be under 3,000 characters.' });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
      }

      const systemInstruction = `You are a veteran Chief Technology Officer (CTO) & Production Accountant for live event production and staging companies.
You specialize in gear capital expenditure (CapEx) vs sub-rental OpEx analysis, W-2 payroll burden management, cross-state travel logistics, and client negotiations. Provide clear, direct, actionable numerical and tactical advice.`;

      let userPrompt = '';
      if (action === 'optimize-sourcing') {
        userPrompt = `Analyze our equipment list for the event "${String(project.name).slice(0, 200)}" in ${project.city}, ${project.state}.
Review the items marked as 'rent', 'buy', and 'inventory'.
Equipment list: ${JSON.stringify((project.equipment || []).slice(0, 80), null, 2)}
Overall financial target: Gross Revenue $${project.financialSummary?.subtotalBeforeTax || 0}, Target Margin: ${project.targetMargin || 35}%.
Advise on:
1. Which items are best to sub-rent vs buy vs pull from inventory based on depreciation and re-rentability.
2. Direct cash-flow and profit margin impact.
3. Breakeven show count for any suggested purchases.`;
      } else if (action === 'labor-audit') {
        userPrompt = `Review the labor crewing and payroll burden strategy for "${String(project.name).slice(0, 200)}" in ${project.state}.
Crew matrix: ${JSON.stringify((project.labor || []).slice(0, 50), null, 2)}
Travel & Trucking: ${JSON.stringify(project.travel || {}, null, 2)}
Assess W-2 vs 1099 classification risks under state regulations, overtime exposure for 10-14hr show days, travel day rates, per diem compliance, and recommend how to optimize crew cost while retaining top talent.`;
      } else {
        userPrompt = `The user asked the following question about event project "${String(project.name).slice(0, 200)}":
"${String(query || 'Provide margin optimization advice.')}"
Project summary: ${JSON.stringify(project.financialSummary || {}, null, 2)}
Provide expert, production-tested recommendations.`;
      }

      let resultText = '';
      let modelUsed = 'gemini-4-argon';

      try {
        const response = await ai.models.generateContent({
          model: 'gemini-4-argon',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });
        resultText = response.text || '';
      } catch (err: any) {
        const formatted = formatGeminiError(err, 'AI assist request failed.');
        if (formatted.skipFallback) {
          throw err;
        }
        modelUsed = 'gemini-4-hydrogen';
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: userPrompt,
          config: {
            systemInstruction,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
          },
        });
        resultText = response.text || '';
      }

      return res.json({
        success: true,
        answer: resultText,
        modelUsed,
      });
    } catch (error: any) {
      const formatted = formatGeminiError(error, 'AI assist request failed.');
      if (formatted.status >= 500) {
        console.error('Error in AI assist:', error);
      }
      return res.status(formatted.status).json({ error: formatted.message });
    }
  }
);

// Setup Vite Dev Server or Production Static Serving
async function startServer() {
  const httpServer = http.createServer(app);

  if (!isProd) {
    // Ensure Vite config disables HMR reloads in Cloud Run preview iframe
    process.env.DISABLE_HMR = process.env.DISABLE_HMR || 'true';
    const { createServer: createViteServer } = await import('vite');
    const viteReady = createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    }).then((vite) => vite.middlewares);

    viteReady.catch((err) => {
      console.error('Vite middleware initialization failed:', err);
    });

    app.use(async (req, res, next) => {
      try {
        const mw = await viteReady;
        return mw(req, res, next);
      } catch (err) {
        return next(err);
      }
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Production AV SaaS server running on port ${PORT} [${isProd ? 'production' : 'development'}]`);
  });
}

startServer();
