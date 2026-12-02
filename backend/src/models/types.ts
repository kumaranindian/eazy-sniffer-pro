// TypeScript types for backend
import * as admin from 'firebase-admin';

export type PlanType = 'free' | 'pro_monthly' | 'pro_yearly' | 'lifetime' | 'team';

export interface LicenseValidationRequest {
  key: string;
  extensionVersion: string;
}

export interface LicenseValidationResponse {
  valid: boolean;
  plan: PlanType;
  expires: string | null;
  features: string[];
  email?: string;
  error?: string;
}

export interface LicenseActivationRequest {
  userId: string;
  email: string;
  plan: PlanType;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
}

export interface LicenseActivationResponse {
  success: boolean;
  licenseKey?: string;
  expiresAt?: string;
  error?: string;
}

export interface LicenseDocument {
  userId: string;
  email: string;
  plan: PlanType;
  isActive: boolean;
  createdAt: admin.firestore.Timestamp;
  expiresAt: admin.firestore.Timestamp | null;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  features: string[];
}

export interface UserDocument {
  email: string;
  licenseKey?: string;
  currentPlan: PlanType;
  stripeCustomerId?: string;
  createdAt: admin.firestore.Timestamp;
  updatedAt: admin.firestore.Timestamp;
}
