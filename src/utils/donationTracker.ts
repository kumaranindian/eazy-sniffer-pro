/**
 * Donation Tracker Utility
 * Manages when to show donation prompts based on export success
 */

const STORAGE_KEY = 'apiSnifferDonationTracker';

interface DonationTrackerData {
  firstExportDate: number | null;
  lastDonationPromptDate: number | null;
  totalExports: number;
}

/**
 * Check if we should show the donation modal
 * Shows once daily after the first successful export
 */
export async function shouldShowDonationPrompt(): Promise<boolean> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const data: DonationTrackerData = result[STORAGE_KEY] || {
      firstExportDate: null,
      lastDonationPromptDate: null,
      totalExports: 0,
    };

    // If no exports yet, don't show
    if (!data.firstExportDate) {
      return false;
    }

    // If never shown before, show it
    if (!data.lastDonationPromptDate) {
      return true;
    }

    // Check if 24 hours have passed since last prompt
    const now = Date.now();
    const oneDayInMs = 24 * 60 * 60 * 1000;
    const timeSinceLastPrompt = now - data.lastDonationPromptDate;

    return timeSinceLastPrompt >= oneDayInMs;
  } catch (error) {
    console.error('Error checking donation prompt status:', error);
    return false;
  }
}

/**
 * Record a successful export
 */
export async function recordSuccessfulExport(): Promise<void> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const data: DonationTrackerData = result[STORAGE_KEY] || {
      firstExportDate: null,
      lastDonationPromptDate: null,
      totalExports: 0,
    };

    const now = Date.now();

    // Set first export date if not set
    if (!data.firstExportDate) {
      data.firstExportDate = now;
    }

    // Increment total exports
    data.totalExports += 1;

    await chrome.storage.local.set({ [STORAGE_KEY]: data });
  } catch (error) {
    console.error('Error recording export:', error);
  }
}

/**
 * Mark that the donation prompt was shown
 */
export async function markDonationPromptShown(): Promise<void> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    const data: DonationTrackerData = result[STORAGE_KEY] || {
      firstExportDate: null,
      lastDonationPromptDate: null,
      totalExports: 0,
    };

    data.lastDonationPromptDate = Date.now();

    await chrome.storage.local.set({ [STORAGE_KEY]: data });
  } catch (error) {
    console.error('Error marking donation prompt shown:', error);
  }
}

/**
 * Get donation tracker statistics
 */
export async function getDonationStats(): Promise<DonationTrackerData> {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return result[STORAGE_KEY] || {
      firstExportDate: null,
      lastDonationPromptDate: null,
      totalExports: 0,
    };
  } catch (error) {
    console.error('Error getting donation stats:', error);
    return {
      firstExportDate: null,
      lastDonationPromptDate: null,
      totalExports: 0,
    };
  }
}
