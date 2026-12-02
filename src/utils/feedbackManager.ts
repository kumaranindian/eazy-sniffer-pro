// Feedback Manager - Handles feedback popup tracking and display logic

const FEEDBACK_STORAGE_KEY = 'api_sniffer_feedback';
const REQUEST_COUNT_KEY = 'api_sniffer_request_count';
const FEEDBACK_URL = 'https://404app.in/contact';

interface FeedbackState {
  lastShownDate: string; // ISO date string (YYYY-MM-DD)
  totalShown: number;
  dismissed: boolean;
  lastDismissedDate: string;
}

interface RequestCountState {
  count: number;
  lastResetDate: string; // ISO date string (YYYY-MM-DD)
}

export class FeedbackManager {
  private static readonly REQUEST_THRESHOLD = 50;

  /**
   * Get today's date as ISO string (YYYY-MM-DD)
   */
  private static getTodayDate(): string {
    const today = new Date();
    return today.toISOString().split('T')[0];
  }

  /**
   * Get feedback state from storage
   */
  private static async getFeedbackState(): Promise<FeedbackState> {
    try {
      const result = await chrome.storage.local.get(FEEDBACK_STORAGE_KEY);
      return result[FEEDBACK_STORAGE_KEY] || {
        lastShownDate: '',
        totalShown: 0,
        dismissed: false,
        lastDismissedDate: '',
      };
    } catch (error) {
      console.error('Error getting feedback state:', error);
      return {
        lastShownDate: '',
        totalShown: 0,
        dismissed: false,
        lastDismissedDate: '',
      };
    }
  }

  /**
   * Save feedback state to storage
   */
  private static async saveFeedbackState(state: FeedbackState): Promise<void> {
    try {
      await chrome.storage.local.set({ [FEEDBACK_STORAGE_KEY]: state });
    } catch (error) {
      console.error('Error saving feedback state:', error);
    }
  }

  /**
   * Get request count state from storage
   */
  private static async getRequestCountState(): Promise<RequestCountState> {
    try {
      const result = await chrome.storage.local.get(REQUEST_COUNT_KEY);
      const state = result[REQUEST_COUNT_KEY] || {
        count: 0,
        lastResetDate: this.getTodayDate(),
      };

      // Reset count if it's a new day
      const today = this.getTodayDate();
      if (state.lastResetDate !== today) {
        state.count = 0;
        state.lastResetDate = today;
        await this.saveRequestCountState(state);
      }

      return state;
    } catch (error) {
      console.error('Error getting request count state:', error);
      return {
        count: 0,
        lastResetDate: this.getTodayDate(),
      };
    }
  }

  /**
   * Save request count state to storage
   */
  private static async saveRequestCountState(state: RequestCountState): Promise<void> {
    try {
      await chrome.storage.local.set({ [REQUEST_COUNT_KEY]: state });
    } catch (error) {
      console.error('Error saving request count state:', error);
    }
  }

  /**
   * Increment request count and check if feedback popup should be shown
   */
  static async incrementRequestCount(): Promise<boolean> {
    const countState = await this.getRequestCountState();
    countState.count++;
    await this.saveRequestCountState(countState);

    // Check if we've hit the threshold and should show popup
    if (countState.count === this.REQUEST_THRESHOLD) {
      return await this.shouldShowFeedbackPopup();
    }

    return false;
  }

  /**
   * Check if feedback popup should be shown today
   */
  static async shouldShowFeedbackPopup(): Promise<boolean> {
    const today = this.getTodayDate();
    const feedbackState = await this.getFeedbackState();

    // Don't show if already shown today
    if (feedbackState.lastShownDate === today) {
      return false;
    }

    // Don't show if dismissed today
    if (feedbackState.lastDismissedDate === today) {
      return false;
    }

    return true;
  }

  /**
   * Mark feedback popup as shown
   */
  static async markFeedbackShown(): Promise<void> {
    const feedbackState = await this.getFeedbackState();
    feedbackState.lastShownDate = this.getTodayDate();
    feedbackState.totalShown++;
    await this.saveFeedbackState(feedbackState);
  }

  /**
   * Mark feedback popup as dismissed
   */
  static async markFeedbackDismissed(): Promise<void> {
    const feedbackState = await this.getFeedbackState();
    feedbackState.lastDismissedDate = this.getTodayDate();
    feedbackState.dismissed = true;
    await this.saveFeedbackState(feedbackState);
  }

  /**
   * Get current request count for today
   */
  static async getTodayRequestCount(): Promise<number> {
    const countState = await this.getRequestCountState();
    return countState.count;
  }

  /**
   * Open feedback form in new tab
   */
  static openFeedbackForm(): void {
    chrome.tabs.create({ url: FEEDBACK_URL });
  }

  /**
   * Get share text for the extension
   */
  static getShareText(): string {
    return 'Check out API Sniffer Pro - A powerful Chrome extension for monitoring and debugging API calls! 🔍';
  }

  /**
   * Share on Twitter
   */
  static shareOnTwitter(): void {
    const text = encodeURIComponent(this.getShareText());
    const url = encodeURIComponent('https://404app.in');
    chrome.tabs.create({
      url: `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
    });
  }

  /**
   * Share on LinkedIn
   */
  static shareOnLinkedIn(): void {
    const url = encodeURIComponent('https://404app.in');
    chrome.tabs.create({
      url: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    });
  }

  /**
   * Copy share link to clipboard
   */
  static async copyShareLink(): Promise<boolean> {
    try {
      await navigator.clipboard.writeText('https://404app.in');
      return true;
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      return false;
    }
  }

  /**
   * Reset all feedback tracking (for testing)
   */
  static async reset(): Promise<void> {
    try {
      await chrome.storage.local.remove([FEEDBACK_STORAGE_KEY, REQUEST_COUNT_KEY]);
    } catch (error) {
      console.error('Error resetting feedback manager:', error);
    }
  }
}
