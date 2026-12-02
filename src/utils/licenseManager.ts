// License Manager - Handles license validation and feature gating

import {
  LicenseInfo,
  LicenseValidationRequest,
  LicenseValidationResponse,
  CachedLicense,
  PlanType,
  FeatureLimits,
  PLAN_FEATURES,
  LICENSE_API_URL,
  isFreeProPromoActive,
} from '../types/licenseTypes';

const LICENSE_STORAGE_KEY = 'api_sniffer_license';
const LICENSE_CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
/** While the server is unreachable, a license that was valid stays valid for this long after its last check. */
const OFFLINE_GRACE_PERIOD = 7 * 24 * 60 * 60 * 1000; // 7 days
/** After a failed revalidation inside the grace period, try the server again after this long. */
const OFFLINE_RETRY_INTERVAL = 60 * 60 * 1000; // 1 hour
const EXTENSION_VERSION = chrome.runtime.getManifest().version;

/** Same normalization as the server (backend/src/utils/licenseGenerator.ts). */
export function normalizeLicenseKey(key: string): string {
  return key.trim().toUpperCase().replace(/\s+/g, '');
}

export class LicenseManager {
  private static cachedLicense: CachedLicense | null = null;

  private static async saveValidated(key: string, validation: LicenseValidationResponse): Promise<CachedLicense> {
    const cached: CachedLicense = {
      key,
      info: {
        valid: true,
        plan: validation.plan,
        expires: validation.expires,
        features: validation.features,
        email: validation.email,
        isActive: true,
      },
      cachedAt: Date.now(),
      expiresAt: Date.now() + LICENSE_CACHE_DURATION,
    };
    await chrome.storage.local.set({ [LICENSE_STORAGE_KEY]: cached });
    this.cachedLicense = cached;
    return cached;
  }

  /**
   * Set license key and validate with server
   */
  static async setLicenseKey(rawKey: string): Promise<{ success: boolean; error?: string }> {
    try {
      const key = normalizeLicenseKey(rawKey);
      const validation = await this.validateLicenseWithServer(key);

      if (validation.valid) {
        await this.saveValidated(key, validation);
        return { success: true };
      }
      return { success: false, error: validation.error || 'Invalid license key' };
    } catch (error) {
      console.error('Error setting license key:', error);
      return { success: false, error: 'Failed to validate license. Please try again.' };
    }
  }

  /**
   * Validate license key with backend server. Every key is checked by the server; there is no
   * client-side shortcut. Use the Firebase emulator (backend: npm run serve) to test locally.
   */
  static async validateLicenseWithServer(key: string): Promise<LicenseValidationResponse> {
    const request: LicenseValidationRequest = {
      key: normalizeLicenseKey(key),
      extensionVersion: EXTENSION_VERSION,
      platform: navigator.platform,
    };

    let response: Response;
    try {
      response = await fetch(`${LICENSE_API_URL}/license/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
    } catch (error) {
      return this.networkFailure(error instanceof Error ? error.message : 'Please check your connection');
    }

    // 5xx: the server is having trouble, the key was not rejected.
    if (response.status >= 500) {
      return this.networkFailure(`Server error ${response.status}`);
    }

    try {
      // The server answers 200 for valid and invalid keys, 400 for a missing key; both carry the JSON body.
      const data = (await response.json()) as LicenseValidationResponse;
      return { ...data, valid: data.valid === true };
    } catch {
      return this.networkFailure(`Unexpected response (${response.status})`);
    }
  }

  private static networkFailure(reason: string): LicenseValidationResponse {
    return {
      valid: false,
      plan: 'free',
      expires: null,
      features: [],
      networkError: true,
      error: `Unable to reach the license server: ${reason}`,
    };
  }

  /**
   * Check if current license is valid
   */
  static async isLicenseValid(): Promise<boolean> {
    if (isFreeProPromoActive()) {
      return true; // launch promotion: everyone is PRO (see FREE_PRO_UNTIL)
    }

    const license = await this.getLicenseInfo();
    return license.valid && license.isActive;
  }

  /**
   * Get current license information
   */
  static async getLicenseInfo(): Promise<LicenseInfo> {
    // Check memory cache first
    if (this.cachedLicense && Date.now() < this.cachedLicense.expiresAt) {
      return this.cachedLicense.info;
    }

    // Load from storage
    try {
      const result = await chrome.storage.local.get(LICENSE_STORAGE_KEY);
      const cached: CachedLicense | undefined = result[LICENSE_STORAGE_KEY];

      if (cached) {
        // Check if cache is still valid
        if (Date.now() < cached.expiresAt) {
          this.cachedLicense = cached;
          return cached.info;
        } else {
          // Cache expired, revalidate with server
          const validation = await this.validateLicenseWithServer(cached.key);
          if (validation.valid) {
            return (await this.saveValidated(cached.key, validation)).info;
          }
          if (validation.networkError && Date.now() < cached.cachedAt + OFFLINE_GRACE_PERIOD) {
            // Server unreachable: keep the last good result for a while instead of downgrading a paying user.
            const retryLater: CachedLicense = { ...cached, expiresAt: Date.now() + OFFLINE_RETRY_INTERVAL };
            await chrome.storage.local.set({ [LICENSE_STORAGE_KEY]: retryLater });
            this.cachedLicense = retryLater;
            return cached.info;
          }
          if (!validation.networkError) {
            // The server rejected the key (expired, deactivated, unknown): forget it.
            await chrome.storage.local.remove(LICENSE_STORAGE_KEY);
            this.cachedLicense = null;
          }
        }
      }
    } catch (error) {
      console.error('Error loading license:', error);
    }

    // Return free plan as default
    return {
      valid: false,
      plan: 'free',
      expires: null,
      features: [],
      isActive: false,
    };
  }

  /**
   * Get current plan type
   */
  static async getCurrentPlan(): Promise<PlanType> {
    const license = await this.getLicenseInfo();
    return license.plan;
  }

  /**
   * Get current feature limits based on license
   */
  static async getFeatureLimits(): Promise<FeatureLimits> {
    if (isFreeProPromoActive()) {
      return PLAN_FEATURES.lifetime; // launch promotion (see FREE_PRO_UNTIL)
    }
    
    const license = await this.getLicenseInfo();
    return PLAN_FEATURES[license.plan];
  }

  /**
   * Check if a specific feature is available
   */
  static async hasFeature(feature: keyof FeatureLimits): Promise<boolean> {
    const limits = await this.getFeatureLimits();
    const value = limits[feature];
    return typeof value === 'boolean' ? value : value > 0;
  }

  /**
   * Clear license (logout)
   */
  static async clearLicense(): Promise<void> {
    try {
      await chrome.storage.local.remove(LICENSE_STORAGE_KEY);
      this.cachedLicense = null;
    } catch (error) {
      console.error('Error clearing license:', error);
    }
  }

  /**
   * Force refresh license from server
   */
  static async refreshLicense(): Promise<void> {
    try {
      const result = await chrome.storage.local.get(LICENSE_STORAGE_KEY);
      const cached: CachedLicense | undefined = result[LICENSE_STORAGE_KEY];

      if (cached) {
        await this.setLicenseKey(cached.key);
      }
    } catch (error) {
      console.error('Error refreshing license:', error);
    }
  }

  /**
   * Get license expiry date
   */
  static async getExpiryDate(): Promise<Date | null> {
    const license = await this.getLicenseInfo();
    if (license.expires) {
      return new Date(license.expires);
    }
    return null;
  }

  /**
   * Check if license is expiring soon (within 7 days)
   */
  static async isExpiringSoon(): Promise<boolean> {
    const expiryDate = await this.getExpiryDate();
    if (!expiryDate) return false;

    const daysUntilExpiry = (expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24);
    return daysUntilExpiry <= 7 && daysUntilExpiry > 0;
  }

  /**
   * Get days until expiry
   */
  static async getDaysUntilExpiry(): Promise<number | null> {
    const expiryDate = await this.getExpiryDate();
    if (!expiryDate) return null;

    const days = Math.ceil((expiryDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days;
  }
}
