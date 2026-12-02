# Troubleshooting Guide - Screenshot & Console Logs

## Issue: Screenshot Not Captured

### Root Cause
The screenshot capture requires the tab to be visible and active. When DevTools is open in a separate window or docked, the tab might not be properly visible.

### Solution Steps

1. **Reload the extension**:
   ```
   chrome://extensions → Refresh API Sniffer Pro
   ```

2. **Test with demo app**:
   - Open `http://localhost:5173`
   - Make sure the tab is visible (not minimized)
   - Open DevTools (F12) - dock it to the side or bottom (not separate window)

3. **Check browser console** (DevTools Console tab) for:
   - `Screenshot capture requested for tab: X`
   - `Screenshot captured successfully, size: X chars`
   - OR error messages

4. **Common Issues**:
   - Tab in separate window → Dock DevTools instead
   - Tab minimized → Make sure window is visible
   - Chrome internal page → Use a regular webpage
   - Permission denied → Check extension permissions

## Issue: Console Logs Not Captured

### Root Cause
Console logs are captured by injecting a script into the page. This requires:
1. Content script to load successfully
2. Page to generate console output
3. Logs to be stored in sessionStorage
4. Extension to retrieve logs before export

### Solution Steps

1. **Verify content script loaded**:
   - Open demo app: `http://localhost:5173`
   - Open DevTools Console tab
   - Look for: `API Sniffer Pro: Content script loaded`
   - If missing, content script didn't inject

2. **Test console capture manually**:
   ```javascript
   // In browser console, type:
   console.log('Test message 1')
   console.warn('Test warning')
   console.error('Test error')
   
   // Check if captured:
   sessionStorage.getItem('apiSnifferConsoleLogs')
   // Should return JSON array with your messages
   
   // Check if getter exists:
   typeof window.__getApiSnifferConsoleLogs
   // Should return 'function'
   
   // Get captured logs:
   window.__getApiSnifferConsoleLogs()
   // Should return array of log objects
   ```

3. **Trigger demo app logs**:
   - Click "Trigger All APIs" button
   - Navigate to different pages (Users, Orders, etc.)
   - Check console for app logs:
     - `🚀 API Sniffer Pro Playground initialized`
     - `[API Request] GET /api/users`
     - `✅ /api/users completed successfully`

4. **Export and check**:
   - Go to API Sniffer Pro DevTools tab
   - Click "Report" button
   - Export report
   - Check browser console for:
     - `📋 Collecting console logs from tab: X`
     - `📋 Console logs response: {success: true, logs: [...]}`
     - `📋 Retrieved X console logs from storage`

5. **If logs still empty**:
   - Reload the page (`http://localhost:5173`)
   - Reload the extension
   - Make sure you're testing on `localhost:5173` not `chrome://` pages
   - Check if content script is blocked by CSP

## Quick Test Procedure

1. **Setup**:
   ```
   - Reload extension (chrome://extensions)
   - Open http://localhost:5173
   - Open DevTools (F12), dock to bottom
   - Go to Console tab
   ```

2. **Generate logs**:
   ```javascript
   // Type in console:
   console.log('Test 1')
   console.warn('Test 2')
   console.error('Test 3')
   ```

3. **Verify capture**:
   ```javascript
   // Type in console:
   sessionStorage.getItem('apiSnifferConsoleLogs')
   // Should show: [{"timestamp":...,"level":"log","message":"Test 1"},...]
   ```

4. **Export report**:
   ```
   - Go to API Sniffer Pro tab
   - Click "Report" button
   - Select options
   - Click "Export Report"
   - Check downloaded ZIP
   ```

5. **Check files**:
   ```
   - screenshot.png (should exist if tab was visible)
   - console-logs.txt (should contain your test messages)
   ```

## Expected Console Output During Export

When exporting, you should see these logs in the browser console:

```
📋 Collecting console logs from tab: 123
📋 Console logs response: {success: true, logs: Array(5)}
📋 Retrieved 5 console logs from storage
Screenshot capture requested for tab: 123
Attempting to capture tab: 123
Screenshot captured successfully, size: 123456 chars
```

## If Nothing Works

1. **Check extension permissions**:
   - Go to `chrome://extensions`
   - Click "Details" on API Sniffer Pro
   - Scroll to "Site access"
   - Make sure it has access to the site

2. **Try a different page**:
   - Test on a simple page like `https://example.com`
   - Open console and type: `console.log('test')`
   - Export report

3. **Check for conflicts**:
   - Disable other extensions temporarily
   - Try in Incognito mode (allow extension in incognito)

4. **Last resort**:
   - Uninstall extension
   - Rebuild: `npm run build`
   - Reinstall from `dist` folder
