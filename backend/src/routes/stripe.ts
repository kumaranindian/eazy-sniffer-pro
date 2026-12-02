import { Router, Request, Response } from 'express';
import Stripe from 'stripe';
import { LicenseService } from '../services/licenseService';
import { getSecret } from '../config';
import { PlanType } from '../models/types';

const router = Router();

const VALID_PLANS: PlanType[] = ['pro_monthly', 'pro_yearly', 'lifetime', 'team'];
function planFromMetadata(value: unknown): PlanType | undefined {
  return VALID_PLANS.includes(value as PlanType) ? (value as PlanType) : undefined;
}

/**
 * Verifies the Stripe-Signature header against the raw request body and returns the event.
 * Firebase Functions keep the unparsed body on req.rawBody; express.json() has already parsed req.body,
 * which cannot be used for verification.
 */
function verifyStripeEvent(req: Request): Stripe.Event {
  const webhookSecret = getSecret('STRIPE_WEBHOOK_SECRET', 'stripe', 'webhook_secret');
  if (!webhookSecret) {
    throw new Error('STRIPE_WEBHOOK_SECRET is not configured');
  }
  const signature = req.header('stripe-signature');
  const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
  if (!signature || !rawBody) {
    throw new Error('Missing Stripe signature or raw body');
  }
  // constructEvent only checks the signature locally; the API key is not used for it.
  const stripe = new Stripe(getSecret('STRIPE_SECRET_KEY', 'stripe', 'secret_key') || 'sk_unused');
  return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
}

/**
 * POST /api/stripe/webhook
 * Handle Stripe webhook events. Requests without a valid Stripe signature are rejected.
 */
router.post('/webhook', async (req: Request, res: Response) => {
  let event: Stripe.Event;
  try {
    event = verifyStripeEvent(req);
  } catch (error) {
    console.warn('Rejected Stripe webhook:', error instanceof Error ? error.message : error);
    res.status(400).json({ error: 'Invalid Stripe signature' });
    return;
  }

  try {
    // Event payloads are used as plain objects below, as before.
    const data = event.data as { object: any };
    console.log(`Received Stripe webhook: ${event.type}`);
    
    switch (event.type) {
      case 'checkout.session.completed': {
        // Payment successful, create license
        const session = data.object;
        console.log('Checkout completed:', session.id);
        
        // Extract metadata from session
        const { userId, email } = session.metadata || {};
        const plan = planFromMetadata(session.metadata?.plan);

        if (userId && email && plan) {
          await LicenseService.createLicense({
            userId,
            email,
            plan,
            stripeSubscriptionId: session.subscription,
            stripeCustomerId: session.customer,
          });
        }
        break;
      }
      
      case 'customer.subscription.updated': {
        // Subscription updated
        const subscription = data.object;
        console.log('Subscription updated:', subscription.id);
        
        const licenseKey = await LicenseService.getLicenseBySubscription(subscription.id);
        if (licenseKey) {
          // Update license based on subscription status
          if (subscription.status === 'active') {
            // Switch plan only if the subscription metadata names a valid one; otherwise keep the license's plan.
            await LicenseService.renewLicense(licenseKey, planFromMetadata(subscription.metadata?.plan));
          }
        }
        break;
      }
      
      case 'customer.subscription.deleted': {
        // Subscription cancelled
        const subscription = data.object;
        console.log('Subscription deleted:', subscription.id);
        
        const licenseKey = await LicenseService.getLicenseBySubscription(subscription.id);
        if (licenseKey) {
          await LicenseService.deactivateLicense(licenseKey);
        }
        break;
      }
      
      case 'invoice.payment_succeeded': {
        // Payment succeeded, renew license
        const invoice = data.object;
        console.log('Payment succeeded:', invoice.id);
        
        if (invoice.subscription) {
          const licenseKey = await LicenseService.getLicenseBySubscription(invoice.subscription);
          if (licenseKey) {
            // Keep the license's own plan (previously every renewal became pro_monthly).
            await LicenseService.renewLicense(licenseKey);
          }
        }
        break;
      }
      
      case 'invoice.payment_failed': {
        // Payment failed, mark license as inactive
        const invoice = data.object;
        console.log('Payment failed:', invoice.id);
        
        if (invoice.subscription) {
          const licenseKey = await LicenseService.getLicenseBySubscription(invoice.subscription);
          if (licenseKey) {
            await LicenseService.deactivateLicense(licenseKey);
          }
        }
        break;
      }
      
      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
    
    res.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook error:', error);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
});

export default router;
