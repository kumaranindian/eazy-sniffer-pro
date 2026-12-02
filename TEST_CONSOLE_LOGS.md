# Testing Console Log Capture

## Steps to Test Console Logs

1. **Reload the extension** in Chrome:
   - Go to `chrome://extensions`
   - Click refresh on API Sniffer Pro

2. **Open the demo app**:
   - Navigate to `http://localhost:5173`
   - Open DevTools (F12)
   - Go to Console tab

3. **Check if content script loaded**:
   - Look for: `API Sniffer Pro: Content script loaded`
   - If you don't see this, the content script isn't loading

4. **Test console capture manually**:
   - In the console, type: `console.log('Test message 1')`
   - Type: `console.warn('Test warning')`
   - Type: `console.error('Test error')`

5. **Check sessionStorage**:
   - In console, type: `sessionStorage.getItem('apiSnifferConsoleLogs')`
   - You should see JSON array with your test messages
   - If null, the console capture isn't working

6. **Check the injected function**:
   - In console, type: `typeof window.__getApiSnifferConsoleLogs`
   - Should return 'function'
   - Type: `window.__getApiSnifferConsoleLogs()`
   - Should return array of captured logs

7. **Go to API Sniffer Pro tab**:
   - Click "Report" button
   - Export report
   - Check browser console for these logs:
     - `📋 Collecting console logs from tab: [number]`
     - `📋 Console logs response: {...}`
     - `📋 Retrieved X console logs from storage`

8. **Check screenshot logs**:
   - Look for: `Screenshot capture requested for tab: [number]`
   - Look for: `Screenshot captured successfully, size: X chars`
   - Or error: `Screenshot capture error: ...`

## Common Issues

### Console Logs Not Captured
- Content script not loading (check manifest.json matches)
- Page loaded before content script injected
- Console logs filtered out (contains "API Sniffer")

### Screenshot Not Captured
- Tab not visible when capturing
- Permission denied
- Chrome internal page (chrome://)
- Extension page

## Debug Commands

Run these in the browser console (DevTools Console tab):

```javascript
// Check if console capture is active
sessionStorage.getItem('apiSnifferConsoleLogs')

// Check if getter exists
window.__getApiSnifferConsoleLogs

// Get captured logs
window.__getApiSnifferConsoleLogs()

// Manually trigger log collection (from API Sniffer Pro DevTools)
chrome.runtime.sendMessage({ type: 'GET_CONSOLE_LOGS' })
```
