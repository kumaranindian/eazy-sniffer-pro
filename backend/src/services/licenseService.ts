import { Timestamp } from 'firebase-admin/firestore';
import { firestore } from './firebaseService';
import { LicenseGenerator } from '../utils/licenseGenerator';
import {
  LicenseValidationResponse,
  LicenseActivationRequest,
  LicenseActivationResponse,
  PlanType,
  LicenseDocument,
} from '../models/types';

export class LicenseService {
  /**
   * Create a new license
   */
  static async createLicense(data: LicenseActivationRequest): Promise<LicenseActivationResponse> {
    try {
      const licenseKey = LicenseGenerator.generate();
      
      const expiresAt = this.calculateExpiry(data.plan);
      const features = this.getPlanFeatures(data.plan);
      
      const licenseData: Partial<LicenseDocument> = {
        userId: data.userId,
        email: data.email,
        plan: data.plan,
        isActive: true,
        createdAt: Timestamp.now(),
        expiresAt: expiresAt ? Timestamp.fromDate(expiresAt) : null,
        stripeSubscriptionId: data.stripeSubscriptionId,
        stripeCustomerId: data.stripeCustomerId,
        features,
      };

      await firestore.collection('licenses').doc(licenseKey).set(licenseData);
      
      // Update user document
      await firestore.collection('users').doc(data.userId).set({
        email: data.email,
        licenseKey,
        currentPlan: data.plan,
        stripeCustomerId: data.stripeCustomerId,
        updatedAt: Timestamp.now(),
      }, { merge: true });
      
      return {
        success: true,
        licenseKey,
        expiresAt: expiresAt?.toISOString() || undefined,
      };
    } catch (error) {
      console.error('Error creating license:', error);
      return {
        success: false,
        error: 'Failed to create license',
      };
    }
  }

  /**
   * Validate a license key
   */
  static async validateLicense(key: string): Promise<LicenseValidationResponse> {
    try {
      // Normalize the key
      const normalizedKey = LicenseGenerator.normalize(key);
      
      if (!LicenseGenerator.isValidFormat(normalizedKey)) {
        return {
          valid: false,
          plan: 'free',
          expires: null,
          features: [],
          error: 'Invalid license key format',
        };
      }
      
      const doc = await firestore.collection('licenses').doc(normalizedKey).get();
      
      if (!doc.exists) {
        return {
          valid: false,
          plan: 'free',
          expires: null,
          features: [],
          error: 'License key not found',
        };
      }
      
      const license = doc.data() as LicenseDocument;
      
      // Check if expired
      if (license.expiresAt && license.expiresAt.toDate() < new Date()) {
        return {
          valid: false,
          plan: 'free',
          expires: null,
          features: [],
          error: 'License key has expired',
        };
      }
      
      // Check if active
      if (!license.isActive) {
        return {
          valid: false,
          plan: 'free',
          expires: null,
          features: [],
          error: 'License key is inactive',
        };
      }
      
      return {
        valid: true,
        plan: license.plan,
        expires: license.expiresAt?.toDate().toISOString() || null,
        features: license.features,
        email: license.email,
      };
    } catch (error) {
      console.error('License validation error:', error);
      return {
        valid: false,
        plan: 'free',
        expires: null,
        features: [],
        error: 'Unable to validate license. Please try again.',
      };
    }
  }

  /**
   * Calculate expiry date based on plan
   */
  private static calculateExpiry(plan: PlanType): Date | null {
    const now = new Date();
    
    switch (plan) {
      case 'pro_monthly':
        return new Date(now.setMonth(now.getMonth() + 1));
      case 'pro_yearly':
        return new Date(now.setFullYear(now.getFullYear() + 1));
      case 'lifetime':
      case 'team':
        return null; // Never expires
      default:
        return null;
    }
  }

  /**
   * Get features for a plan
   */
  private static getPlanFeatures(plan: PlanType): string[] {
    const proFeatures = [
      'export',
      'websocket',
      'replay',
      'code_gen',
      'unlimited_logs',
      'full_body_capture',
      'advanced_filters',
    ];
    
    if (plan === 'free') {
      return ['basic_filters'];
    }
    
    return proFeatures;
  }

  /**
   * Deactivate a license
   */
  static async deactivateLicense(key: string): Promise<void> {
    await firestore.collection('licenses').doc(key).update({
      isActive: false,
    });
  }

  /**
   * Renew a license.
   * Without `plan`, the license keeps its current plan (a yearly license renews for a year).
   * With `plan`, the license switches to that plan.
   */
  static async renewLicense(key: string, plan?: PlanType): Promise<void> {
    const ref = firestore.collection('licenses').doc(key);
    let effectivePlan = plan;
    if (!effectivePlan) {
      const doc = await ref.get();
      effectivePlan = (doc.data() as LicenseDocument | undefined)?.plan || 'pro_monthly';
    }
    const expiresAt = this.calculateExpiry(effectivePlan);

    await ref.update({
      plan: effectivePlan,
      features: this.getPlanFeatures(effectivePlan),
      expiresAt: expiresAt ? Timestamp.fromDate(expiresAt) : null,
      isActive: true,
    });
  }

  /**
   * Get license by Stripe subscription ID
   */
  static async getLicenseBySubscription(subscriptionId: string): Promise<string | null> {
    const snapshot = await firestore
      .collection('licenses')
      .where('stripeSubscriptionId', '==', subscriptionId)
      .limit(1)
      .get();
    
    if (snapshot.empty) {
      return null;
    }
    
    return snapshot.docs[0].id;
  }
}
