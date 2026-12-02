/**
 * Donation Storage Service
 * Manages donation prompt display state using chrome.storage.local
 * Shows donation prompt once per day
 */

const STORAGE_KEY = 'donationPromptLastShown';

/**
 * Check if user has already seen the donation prompt today
 */
export async function hasSeenDonationPrompt(): Promise<boolean> {
  try {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      return false;
    }

    const result = await chrome.storage.local.get(STORAGE_KEY);
    const lastShownDate = result[STORAGE_KEY];
    
    if (!lastShownDate) {
      return false;
    }

    // Check if last shown date is today
    const today = new Date().toDateString();
    const lastShown = new Date(lastShownDate).toDateString();
    
    return today === lastShown;
  } catch (error) {
    console.warn('Failed to check donation prompt status:', error);
    return false;
  }
}

/**
 * Mark donation prompt as shown today
 */
export async function markDonationPromptShown(): Promise<void> {
  try {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      return;
    }

    const now = new Date().toISOString();
    await chrome.storage.local.set({ [STORAGE_KEY]: now });
  } catch (error) {
    console.warn('Failed to mark donation prompt as shown:', error);
  }
}

/**
 * Reset donation prompt flag (for testing or user preference)
 */
export async function resetDonationPromptFlag(): Promise<void> {
  try {
    if (typeof chrome === 'undefined' || !chrome.storage) {
      return;
    }

    await chrome.storage.local.remove(STORAGE_KEY);
  } catch (error) {
    console.warn('Failed to reset donation prompt flag:', error);
  }
}

/**
 * Session-based fallback for when storage fails
 * Ensures modal shows only once per session
 */
let sessionPromptShown = false;

export function hasSeenDonationPromptThisSession(): boolean {
  return sessionPromptShown;
}

export function markDonationPromptShownThisSession(): void {
  sessionPromptShown = true;
}
