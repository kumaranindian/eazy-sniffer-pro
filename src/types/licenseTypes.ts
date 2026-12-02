// License and subscription types

export type PlanType = 'free' | 'pro_monthly' | 'pro_yearly' | 'lifetime' | 'team';

export interface LicenseInfo {
  valid: boolean;
  plan: PlanType;
  expires: string | null; // ISO date string, null for lifetime
  features: string[];
  email?: string;
  isActive: boolean;
}

export interface LicenseValidationRequest {
  key: string;
  extensionVersion: string;
  platform: string;
}

export interface LicenseValidationResponse {
  valid: boolean;
  plan: PlanType;
  expires: string | null;
  features: string[];
  email?: string;
  error?: string;
  /** Set by the client when the server could not be reached (network error or 5xx), as opposed to rejecting the key. */
  networkError?: boolean;
  deviceLimit?: number;
  devicesUsed?: number;
  message?: string;
}

export interface CachedLicense {
  key: string;
  info: LicenseInfo;
  cachedAt: number;
  expiresAt: number;
}

export interface FeatureLimits {
  maxApiLogs: number;
  canExport: boolean;
  canCaptureWebSocket: boolean;
  canReplayRequests: boolean;
  canCaptureRequestBody: boolean;
  canViewResponseBody: boolean;
  canGenerateCode: boolean;
  canUseFilters: boolean;
}

export const PLAN_FEATURES: Record<PlanType, FeatureLimits> = {
  free: {
    maxApiLogs: 200,
    canExport: false,
    canCaptureWebSocket: false,
    canReplayRequests: false,
    canCaptureRequestBody: false,
    canViewResponseBody: false,
    canGenerateCode: false,
    canUseFilters: true,
  },
  pro_monthly: {
    maxApiLogs: Infinity,
    canExport: true,
    canCaptureWebSocket: true,
    canReplayRequests: true,
    canCaptureRequestBody: true,
    canViewResponseBody: true,
    canGenerateCode: true,
    canUseFilters: true,
  },
  pro_yearly: {
    maxApiLogs: Infinity,
    canExport: true,
    canCaptureWebSocket: true,
    canReplayRequests: true,
    canCaptureRequestBody: true,
    canViewResponseBody: true,
    canGenerateCode: true,
    canUseFilters: true,
  },
  lifetime: {
    maxApiLogs: Infinity,
    canExport: true,
    canCaptureWebSocket: true,
    canReplayRequests: true,
    canCaptureRequestBody: true,
    canViewResponseBody: true,
    canGenerateCode: true,
    canUseFilters: true,
  },
  team: {
    maxApiLogs: Infinity,
    canExport: true,
    canCaptureWebSocket: true,
    canReplayRequests: true,
    canCaptureRequestBody: true,
    canViewResponseBody: true,
    canGenerateCode: true,
    canUseFilters: true,
  },
};

/**
 * Everyone gets PRO features until this date (launch promotion). Change it here to extend or end
 * the promotion; the feature gating and the panel banner both read it.
 */
export const FREE_PRO_UNTIL = new Date('2026-06-01T00:00:00Z');
export const isFreeProPromoActive = (now: Date = new Date()): boolean => now < FREE_PRO_UNTIL;

export const PRICING_PAGE_URL = 'https://www.avail404.com/products/api-sniffer-pro';
export const MANAGE_SUBSCRIPTION_URL = 'https://www.avail404.com/account';
// Firebase Functions API endpoint
export const LICENSE_API_URL = 'https://us-central1-fournotfouraaps.cloudfunctions.net/api';
