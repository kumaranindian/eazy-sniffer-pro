/**
 * Donation Service
 * Handles opening Stripe payment links in new tabs
 */

import { DONATION_LINKS, DonationTier } from './donationConfig';

/**
 * Open Stripe donation link in new tab
 * @param tier - Donation tier (small, medium, large)
 * @returns Promise that resolves when link is opened
 */
export async function openDonationLink(tier: DonationTier): Promise<void> {
  try {
    const stripeLink = DONATION_LINKS[tier];

    if (!stripeLink) {
      console.error(`Donation link not found for tier: ${tier}`);
      return;
    }

    // Open Stripe payment link in new tab
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      // Use Chrome API when available (more reliable in extensions)
      await chrome.tabs.create({ url: stripeLink });
    } else {
      // Fallback to window.open
      window.open(stripeLink, '_blank', 'noopener,noreferrer');
    }

    console.log(`Opened donation link for tier: ${tier}`);
  } catch (error) {
    console.error('Failed to open donation link:', error);
    // Fallback to window.open if chrome.tabs fails
    try {
      const stripeLink = DONATION_LINKS[tier];
      window.open(stripeLink, '_blank', 'noopener,noreferrer');
    } catch (fallbackError) {
      console.error('Fallback donation link open failed:', fallbackError);
    }
  }
}

/**
 * Open external link (GitHub, feedback, etc.)
 * @param url - External URL to open
 */
export async function openExternalLink(url: string): Promise<void> {
  try {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      await chrome.tabs.create({ url });
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  } catch (error) {
    console.error('Failed to open external link:', error);
    try {
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (fallbackError) {
      console.error('Fallback external link open failed:', fallbackError);
    }
  }
}

/**
 * Check if donation links are configured
 */
export function areDonationLinksConfigured(): boolean {
  return !!(
    DONATION_LINKS.small &&
    DONATION_LINKS.medium &&
    DONATION_LINKS.large
  );
}
