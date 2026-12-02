# Feedback System Documentation

## Overview

The API Sniffer Pro extension now includes a non-intrusive feedback system that encourages users to provide feedback and share the extension. The system is designed with strict anti-spam measures to ensure a positive user experience.

## Features

### 1. Extended Trial Period
- **Trial period extended to June 1st, 2026**
- All users have full PRO access until this date
- Updated in `src/utils/licenseManager.ts`

### 2. Daily Feedback Popup
- **Triggers after 50 API requests monitored per day**
- **Shows only once per day** - no spam
- Beautiful, non-intrusive popup window
- Users can:
  - Give feedback (opens feedback form)
  - Share the extension (Twitter or copy link)
  - Dismiss for the day ("Maybe Later")

### 3. Manual Feedback & Share Buttons
- Added to the main popup interface
- Always accessible for users who want to provide feedback
- No tracking or forced interactions

## Implementation Details

### Files Created

1. **`src/utils/feedbackManager.ts`**
   - Core feedback tracking logic
   - Manages request counting (resets daily)
   - Tracks popup display state
   - Ensures once-per-day popup display
   - Provides share functionality

2. **`public/feedback-popup.html`**
   - Beautiful gradient popup UI
   - Clear messaging about milestone (50 requests)
   - Three action buttons: Feedback, Share, Maybe Later
   - Displays anti-spam message

3. **`public/feedback-popup.js`**
   - Handles popup interactions
   - Opens feedback form in new tab
   - Provides share options (Twitter or copy link)
   - Manages popup state

### Files Modified

1. **`src/utils/licenseManager.ts`**
   - Extended trial period from Jan 1, 2026 to June 1, 2026
   - Lines 118-122 and 196-200

2. **`src/background/serviceWorker.ts`**
   - Integrated FeedbackManager
   - Tracks each API request
   - Shows popup at 50 requests (once per day)
   - Added message handlers for feedback actions
   - Lines 4, 220-237, 513-535

3. **`public/popup.html`**
   - Added "Feedback & Share" section
   - Two buttons: "Give Feedback" and "Share"
   - Lines 326-336

4. **`public/popup.js`**
   - Added feedback and share button handlers
   - Opens feedback form or share dialog
   - Lines 11-12, 27-28, 508-548

5. **`vite.config.ts`**
   - Added feedback-popup.html to build process
   - Added feedback-popup.js to build inputs
   - Lines 28-32, 68, 84-86

## Anti-Spam Measures

### Daily Limit Enforcement
```typescript
// Request count resets every day at midnight
// Popup shows only once per day
const today = this.getTodayDate(); // YYYY-MM-DD format
if (feedbackState.lastShownDate === today) {
  return false; // Already shown today
}
```

### Dismissal Tracking
```typescript
// If user dismisses, don't show again today
if (feedbackState.lastDismissedDate === today) {
  return false; // User dismissed today
}
```

### Threshold-Based Trigger
- Popup only appears after **exactly 50 requests**
- Not on every request, just once at the milestone
- Requires active usage before showing

## User Experience Flow

### Automatic Popup Flow
1. User monitors APIs normally
2. After 50th request of the day, popup appears
3. User can:
   - Click "Give Feedback" → Opens feedback form
   - Click "Share" → Share on Twitter or copy link
   - Click "Maybe Later" → Dismissed for today
4. Popup won't appear again until tomorrow (after another 50 requests)

### Manual Feedback Flow
1. User opens extension popup anytime
2. Scrolls to "Feedback & Share" section
3. Clicks "Give Feedback" or "Share" button
4. No tracking, no limits - always available

## Configuration

### Feedback URL
Located in `src/utils/feedbackManager.ts`:
```typescript
const FEEDBACK_URL = 'https://404app.in/contact';
```

### Request Threshold
Located in `src/utils/feedbackManager.ts`:
```typescript
private static readonly REQUEST_THRESHOLD = 50;
```

### Share Text
Located in `src/utils/feedbackManager.ts`:
```typescript
static getShareText(): string {
  return 'Check out API Sniffer Pro - A powerful Chrome extension for monitoring and debugging API calls! 🔍';
}
```

## Storage Keys

The system uses Chrome local storage with these keys:

- `api_sniffer_feedback` - Tracks popup display state
  ```typescript
  {
    lastShownDate: string;      // YYYY-MM-DD
    totalShown: number;         // Total times shown
    dismissed: boolean;         // Ever dismissed
    lastDismissedDate: string;  // YYYY-MM-DD
  }
  ```

- `api_sniffer_request_count` - Tracks daily request count
  ```typescript
  {
    count: number;              // Today's request count
    lastResetDate: string;      // YYYY-MM-DD
  }
  ```

## Testing

### Manual Testing Steps

1. **Test Request Counting**
   ```javascript
   // In browser console (DevTools)
   chrome.storage.local.get(['api_sniffer_request_count'], (result) => {
     console.log('Request count:', result);
   });
   ```

2. **Test Popup Display**
   - Monitor 50 API requests
   - Verify popup appears
   - Verify popup doesn't appear again today

3. **Test Daily Reset**
   - Clear storage or wait for next day
   - Verify count resets to 0
   - Verify popup can appear again after 50 requests

4. **Test Manual Buttons**
   - Open extension popup
   - Click "Give Feedback" - should open feedback form
   - Click "Share" - should show share options

### Reset for Testing
```javascript
// In browser console
chrome.runtime.sendMessage({type: 'RESET_FEEDBACK'}, (response) => {
  console.log('Feedback system reset');
});
```

Or use the FeedbackManager directly:
```typescript
await FeedbackManager.reset();
```

## Privacy & Data

- **No personal data collected**
- **No tracking or analytics**
- Only local storage used (stays on user's device)
- No external API calls for tracking
- Feedback form opens on external website (user's choice)

## Future Enhancements

Potential improvements (not implemented):

1. Customizable threshold per user
2. Multiple share platforms (LinkedIn, Facebook)
3. In-app feedback form
4. Feedback categories (bug, feature request, praise)
5. A/B testing different thresholds
6. Analytics dashboard (opt-in)

## Support

For issues or questions about the feedback system:
- Email: support@404app.in
- Website: https://404app.in/contact
