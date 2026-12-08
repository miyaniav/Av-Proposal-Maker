import React, { useMemo, useState } from 'react';
import {
  CheckoutElementsProvider,
  PaymentElement,
  useCheckoutElements,
} from '@stripe/react-stripe-js/checkout';
import { loadStripe, Stripe } from '@stripe/stripe-js';
import { ExternalLink, Lock, ShieldCheck, X } from 'lucide-react';
import { BillingCycle, PlanId } from '../types/saas';
import { SAAS_PLANS } from '../data/plans';

// Module-level cache so `loadStripe` is never called repeatedly across component renders.
const stripePromiseCache = new Map<string, Promise<Stripe | null>>();

function getStripePromise(publishableKey: string): Promise<Stripe | null> | null {
  const trimmed = publishableKey.trim();
  if (!trimmed) return null;
  if (!stripePromiseCache.has(trimmed)) {
    stripePromiseCache.set(trimmed, loadStripe(trimmed));
  }
  return stripePromiseCache.get(trimmed)!;
}

export interface StripeCheckoutModalData {
  planId: PlanId;
  cycle: BillingCycle;
  sessionId: string;
  uiMode: 'elements' | 'hosted';
  clientSecret?: string;
  url?: string;
  publishableKey?: string;
}

interface EmbeddedCheckoutFormProps {
  planName: string;
  sessionId: string;
  onVerifySession: (sessionId: string) => Promise<void>;
}

const EmbeddedCheckoutForm: React.FC<EmbeddedCheckoutFormProps> = ({
  planName,
  sessionId,
  onVerifySession,
}) => {
  const checkoutState = useCheckoutElements();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (checkoutState.type === 'loading') {
    return (
      <div className="py-8 text-center space-y-2">
        <p className="mono text-xs font-bold text-[var(--accent)]">
          INITIALIZING STRIPE ELEMENTS
        </p>
        <p className="sans text-xs text-slate-600">Loading encrypted payment form...</p>
      </div>
    );
  }

  if (checkoutState.type === 'error') {
    return (
      <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800">
        {checkoutState.error.message || 'Could not initialize Stripe Checkout form.'}
      </div>
    );
  }

  const { checkout } = checkoutState;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await checkout.confirm({ redirect: 'if_required' });
      if (result.type === 'error') {
        setSubmitError(result.error.message || 'Payment confirmation failed.');
        return;
      }
      await onVerifySession(sessionId);
    } catch (err: any) {
      setSubmitError(err?.message || 'Could not complete subscription payment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="p-3.5 rounded border border-[var(--ink-faint)] bg-white">
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>

      {submitError && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded text-xs text-rose-800">
          {submitError}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || !checkout.canConfirm}
        className="accent-btn w-full justify-center"
      >
        <Lock className="w-4 h-4" />
        <span>
          {submitting
            ? 'Confirming Payment...'
            : `Subscribe to ${planName} · ${checkout.total?.total?.amount || ''}`}
        </span>
      </button>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        <span>Secured inline by Stripe Checkout Elements</span>
      </div>
    </form>
  );
};

interface StripeCheckoutModalProps {
  checkoutData: StripeCheckoutModalData;
  verifyingSession: boolean;
  onClose: () => void;
  onVerifySession: (sessionId: string) => Promise<void>;
}

export const StripeCheckoutModal: React.FC<StripeCheckoutModalProps> = ({
  checkoutData,
  verifyingSession,
  onClose,
  onVerifySession,
}) => {
  const plan = SAAS_PLANS[checkoutData.planId];
  const resolvedPublishableKey =
    checkoutData.publishableKey || import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '';

  const stripePromise = useMemo(
    () => getStripePromise(resolvedPublishableKey),
    [resolvedPublishableKey]
  );

  const checkoutOptions = useMemo(() => {
    if (!checkoutData.clientSecret) return null;
    const clientSecretPromise = Promise.resolve(checkoutData.clientSecret);
    return {
      clientSecret: clientSecretPromise,
      elementsOptions: {
        appearance: {
          theme: 'stripe' as const,
        },
      },
    };
  }, [checkoutData.clientSecret]);

  const canRenderElements = Boolean(
    checkoutData.uiMode === 'elements' && stripePromise && checkoutOptions
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="luxury-card w-full max-w-lg p-6 bg-white space-y-5 shadow-2xl my-auto">
        <div className="flex items-center justify-between border-b border-[var(--ink-faint)] pb-3">
          <div>
            <span className="mono text-[10px] font-bold text-[var(--accent)] block">
              {canRenderElements ? 'STRIPE CHECKOUT ELEMENTS' : 'STRIPE CHECKOUT READY'}
            </span>
            <h3 className="serif text-2xl font-semibold text-slate-950">{plan.name}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="sans text-xs text-slate-600">Your subscription includes a 14-day free trial. You will not be charged until the trial ends. Cancel before then to avoid a subscription charge.</p>

        <div className="p-4 rounded bg-[var(--bg)] border border-[var(--ink-faint)] space-y-1 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-600">Selected Tier</span>
            <span className="font-semibold text-slate-950">{plan.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Billing Cadence</span>
            <span className="mono font-bold uppercase text-[var(--accent)]">
              {checkoutData.cycle}
            </span>
          </div>
          <div className="flex justify-between pt-2 border-t border-[var(--ink-faint)]">
            <span className="text-slate-600">Subscription Price</span>
            <span className="font-semibold text-slate-950 tabular-nums">
              {checkoutData.cycle === 'annual'
                ? `${plan.annualPricePerMonth * 12} / year (${plan.annualPricePerMonth}/mo)`
                : `${plan.monthlyPrice} / month`}
            </span>
          </div>
        </div>

        {canRenderElements && stripePromise && checkoutOptions ? (
          <CheckoutElementsProvider stripe={stripePromise} options={checkoutOptions}>
            <EmbeddedCheckoutForm
              planName={plan.name}
              sessionId={checkoutData.sessionId}
              onVerifySession={onVerifySession}
            />
          </CheckoutElementsProvider>
        ) : (
          <div className="space-y-4">
            <p className="sans text-xs text-slate-600 leading-relaxed">
              Open Stripe&apos;s encrypted checkout page in a new tab to complete payment. Once completed, return here and click{' '}
              <strong>Verify &amp; Activate Subscription</strong>.
            </p>

            <div className="space-y-2.5">
              {checkoutData.url && (
                <a
                  href={checkoutData.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="accent-btn w-full justify-center"
                >
                  <ExternalLink className="w-4 h-4" />
                  <span>Continue to Stripe Checkout</span>
                </a>
              )}

              <button
                type="button"
                disabled={verifyingSession}
                onClick={() => onVerifySession(checkoutData.sessionId)}
                className="w-full px-4 py-2.5 rounded-full border border-[var(--ink-faint)] bg-white hover:bg-[var(--bg)] text-slate-900 mono text-xs font-bold transition cursor-pointer"
              >
                {verifyingSession ? 'Verifying with Stripe...' : 'Verify & Activate Subscription'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
