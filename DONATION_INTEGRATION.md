# Donation Feature Integration Guide

## Overview

A production-grade Stripe donation feature has been successfully integrated into API Sniffer Pro. The feature appears after successful bug report exports and can be manually accessed via the toolbar.

## Module Structure

```
/src/donations/
├── donationConfig.ts       # Stripe payment links and configuration
├── donationStorage.ts      # Chrome storage persistence
├── donationService.ts      # Link opening and external navigation
├── DonationModal.tsx       # React modal component
└── index.ts               # Module exports
```

## Configuration

### Update Stripe Payment Links

Edit `src/donations/donationConfig.ts`:

```typescript
export const DONATION_LINKS = {
  small: 'https://buy.stripe.com/YOUR_SMALL_LINK',   // ₹100
  medium: 'https://buy.stripe.com/YOUR_MEDIUM_LINK', // ₹300
  large: 'https://buy.stripe.com/YOUR_LARGE_LINK',   // ₹500
};
```

### Update External Links

```typescript
export const EXTERNAL_LINKS = {
  github: 'https://github.com/yourusername/api-sniffer-pro',
  feedback: 'https://www.avail404.com/api-sniffer-interest',
};
```

## User Flow

### Automatic Trigger (After Bug Report Export)

1. User exports bug report successfully
2. Bug report modal closes after 2 seconds
3. System checks if donation prompt has been shown before
4. If first time: Donation modal appears automatically
5. User can donate or click "Maybe later"
6. Flag is saved to `chrome.storage.local` to prevent showing again

### Manual Trigger (Support Button)

1. User clicks "❤️ Support" button in toolbar
2. Donation modal opens immediately
3. No storage flag is set (can be opened repeatedly)

## Features

### Modal Capabilities

- **Three donation tiers**: ₹100, ₹300, ₹500
- **Secondary actions**: Star on GitHub, Send feedback
- **Accessibility**: Full keyboard navigation, ESC to close, focus trapping
- **Professional UI**: Gradient header, shadow effects, responsive design
- **Error handling**: Graceful degradation if Stripe links missing

### Storage Management

```typescript
// Check if user has seen prompt
const hasSeen = await hasSeenDonationPrompt();

// Mark as shown (persisted)
await markDonationPromptShown();

// Reset flag (for testing)
await resetDonationPromptFlag();

// Session-only fallback
hasSeenDonationPromptThisSession();
markDonationPromptShownThisSession();
```

### Service Functions

```typescript
// Open donation link
await openDonationLink('small'); // 'small' | 'medium' | 'large'

// Open external link
await openExternalLink('https://github.com/...');

// Check configuration
const isConfigured = areDonationLinksConfigured();
```

## Integration Points

### 1. Bug Report Modal

File: `src/devtools/components/export/BugReportModal.tsx`

```typescript
// After successful export
if (result.success) {
  const shouldShowDonation = await checkShouldShowDonation();
  
  setTimeout(() => {
    onClose();
    if (shouldShowDonation) {
      setShowDonationModal(true);
    }
  }, 2000);
}
```

### 2. App Toolbar

File: `src/devtools/App.tsx`

```tsx
<button
  onClick={() => setShowDonationModal(true)}
  className="px-3 py-1.5 text-sm bg-pink-500 text-white rounded hover:bg-pink-600 flex items-center gap-1"
  title="Support Development"
>
  <Heart size={14} />
  Support
</button>
```

## Security & Privacy

✅ **No payment data stored locally**  
✅ **No analytics tracking**  
✅ **Stripe-hosted checkout only**  
✅ **No tokens or credentials exposed**  
✅ **Chrome Web Store policy compliant**

## Performance

- **Lazy loading**: Modal components only render when needed
- **Non-blocking**: Does not delay bug report export
- **Lightweight**: ~8KB additional bundle size
- **Session fallback**: Works even if storage fails

## Testing

### Test Automatic Trigger

1. Export a bug report successfully
2. Wait 2 seconds for modal to appear
3. Verify donation modal shows (first time only)
4. Close modal and export again
5. Verify modal does NOT show second time

### Test Manual Trigger

1. Click "❤️ Support" button in toolbar
2. Verify modal opens
3. Test all three donation buttons
4. Verify Stripe links open in new tabs
5. Test secondary actions (GitHub, Feedback)

### Reset Storage for Testing

```javascript
// In DevTools console
chrome.storage.local.remove('donationPromptShown');
```

## Accessibility

- ✅ Keyboard navigation (Tab, Shift+Tab)
- ✅ ESC key to close
- ✅ Focus trapping within modal
- ✅ ARIA labels and roles
- ✅ Screen reader compatible

## Copy Text (Exact)

**Modal Title:**
```
Support API Sniffer Pro ❤️
```

**Modal Body:**
```
If API Sniffer Pro saved you debugging time today,
your contribution directly supports ongoing development
and maintenance of developer-focused tools.
```

**Buttons:**
- Donate ₹100
- Donate ₹300
- Donate ₹500
- Maybe later
- ⭐ Star on GitHub
- 💬 Send feedback

## Build & Deploy

```bash
# Build extension
npm run build

# Package for Chrome Web Store
Compress-Archive -Path "dist\*" -DestinationPath "api-sniffer-pro-v1.3.1.zip" -Force
```

## Troubleshooting

### Modal doesn't appear after export

1. Check browser console for errors
2. Verify storage permissions in manifest
3. Test with `resetDonationPromptFlag()`

### Stripe links don't open

1. Verify links in `donationConfig.ts`
2. Check popup blocker settings
3. Test with `areDonationLinksConfigured()`

### Storage not persisting

1. Check `chrome.storage.local` permissions
2. Verify no storage quota errors
3. Use session fallback as backup

## Future Enhancements

- [ ] Add more donation tiers
- [ ] Support multiple currencies
- [ ] Track donation success (optional analytics)
- [ ] Add thank you message after donation
- [ ] Settings page integration
- [ ] Custom donation amounts

## Support

For issues or questions about the donation feature:
- GitHub: [Your Repository]
- Email: [Your Email]
- Feedback: https://www.avail404.com/api-sniffer-interest

---

**Built with ❤️ for the developer community**
