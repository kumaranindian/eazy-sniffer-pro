# Dynamic Host Permissions Guide

## Overview

API Sniffer Pro now implements **dynamic host permissions** using Chrome Extension Manifest V3. This allows users to control exactly which domains the extension can monitor, enhancing privacy and security.

## Key Features

✅ **User-Controlled Permissions**: Users explicitly grant permissions for specific domains  
✅ **Runtime Permission Requests**: Permissions are requested only when needed  
✅ **No `<all_urls>`**: Uses `optional_host_permissions` instead of broad permissions  
✅ **Persistent Storage**: Granted domains are saved and persist across sessions  
✅ **Dynamic Monitoring**: WebRequest listeners only monitor approved domains  
✅ **Permission Status Checking**: Verifies permissions before requesting  
✅ **Wildcard Support**: Supports patterns like `*.example.com`  

---

## Architecture

### 1. Manifest Configuration

```json
{
  "permissions": [
    "webRequest",
    "storage",
    "tabs"
  ],
  "optional_host_permissions": [
    "*://*/*"
  ]
}
```

**Key Points:**
- `optional_host_permissions` allows requesting permissions at runtime
- No `<all_urls>` in base `permissions` or `host_permissions`
- Users must explicitly grant access to each domain

### 2. Popup Interface (`popup.html` + `popup.js`)

**Features:**
- Text input for comma-separated domains
- Real-time permission status display
- Domain list with grant/revoke capabilities
- Statistics showing total and granted domains

**User Flow:**
1. User enters domains (e.g., `api.github.com, *.example.com`)
2. Extension checks if permissions already exist
3. Requests permissions for new domains
4. Saves granted domains to `chrome.storage.local`
5. Notifies background script to update listeners

### 3. Storage Management (`storage.ts`)

**New Methods:**

```typescript
// Get all allowed domains with permission status
async getAllowedDomains(): Promise<DomainPermission[]>

// Save domains to storage
async saveAllowedDomains(domains: DomainPermission[]): Promise<void>

// Check if a URL matches any allowed domain
async isUrlAllowed(url: string): Promise<boolean>
```

**Domain Matching Logic:**
- Exact match: `example.com` matches `example.com`
- Subdomain match: `example.com` matches `api.example.com`
- Wildcard match: `*.example.com` matches `api.example.com`, `cdn.example.com`

### 4. Background Service Worker (`serviceWorker.ts`)

**Dynamic Monitoring:**

```typescript
// Update listeners when domains change
async function updateWebRequestListeners()

// Check if request should be captured
async function shouldCaptureRequest(url: string, type: ResourceType)
```

**Event Listeners:**
- `chrome.permissions.onAdded`: Updates listeners when permissions granted
- `chrome.permissions.onRemoved`: Updates listeners when permissions revoked
- `chrome.storage.onChanged`: Updates when domain list changes
- `chrome.runtime.onMessage`: Handles `DOMAINS_UPDATED` messages

---

## Implementation Details

### Permission Request Flow

```javascript
// 1. Parse user input
const domains = parseDomains("api.github.com, example.com");

// 2. Convert to permission patterns
const patterns = domains.map(d => `*://${d}/*`);

// 3. Check existing permissions
const hasPermission = await chrome.permissions.contains({
  origins: patterns
});

// 4. Request if needed
if (!hasPermission) {
  const granted = await chrome.permissions.request({
    origins: patterns
  });
}

// 5. Save to storage
await saveDomains(grantedDomains);

// 6. Notify background
chrome.runtime.sendMessage({
  type: 'DOMAINS_UPDATED',
  domains: grantedDomains
});
```

### URL Matching Algorithm

```typescript
async isUrlAllowed(url: string): Promise<boolean> {
  const domains = await getAllowedDomains();
  const hostname = new URL(url).hostname;
  
  return domains.some(domain => {
    if (!domain.granted) return false;
    
    // Wildcard: *.example.com
    if (domain.name.startsWith('*.')) {
      const suffix = domain.name.substring(2);
      return hostname.endsWith(suffix);
    }
    
    // Exact or subdomain match
    return hostname === domain.name || 
           hostname.endsWith('.' + domain.name);
  });
}
```

### WebRequest Filtering

```typescript
chrome.webRequest.onBeforeRequest.addListener(
  async (details) => {
    // Check if URL is allowed
    const shouldCapture = await shouldCaptureRequest(
      details.url, 
      details.type
    );
    
    if (!shouldCapture) return;
    
    // Process request...
  },
  { urls: ['<all_urls>'] },
  ['requestBody']
);
```

---

## Data Structures

### DomainPermission Interface

```typescript
interface DomainPermission {
  name: string;        // e.g., "api.github.com"
  pattern: string;     // e.g., "*://api.github.com/*"
  addedAt: number;     // timestamp
  granted: boolean;    // permission status
}
```

### Storage Schema

```javascript
{
  "allowedDomains": [
    {
      "name": "api.github.com",
      "pattern": "*://api.github.com/*",
      "addedAt": 1701234567890,
      "granted": true
    },
    {
      "name": "*.example.com",
      "pattern": "*://*.example.com/*",
      "addedAt": 1701234567891,
      "granted": true
    }
  ]
}
```

---

## User Guide

### Adding Domains

1. Click the extension icon to open the popup
2. Enter domains in the text area (comma-separated):
   ```
   api.github.com, jsonplaceholder.typicode.com, *.example.com
   ```
3. Click "Request Permissions & Add"
4. Approve the permission request in the browser dialog
5. Domains appear in the "Monitored Domains" list

### Supported Domain Formats

| Format | Example | Matches |
|--------|---------|---------|
| Exact domain | `api.github.com` | `api.github.com`, `api.github.com/users` |
| Subdomain wildcard | `*.example.com` | `api.example.com`, `cdn.example.com` |
| With protocol | `https://api.github.com` | Normalized to `api.github.com` |

### Removing Domains

1. Click "Remove" next to any domain in the list
2. Permission is automatically revoked
3. Domain is removed from storage
4. Background script stops monitoring that domain

### Clearing All Domains

1. Click "Clear All Domains" button
2. Confirm the action
3. All permissions are revoked
4. All domains are removed from storage

---

## Security Considerations

### Privacy Benefits

1. **Minimal Permissions**: Extension only requests access to user-specified domains
2. **No Broad Access**: Doesn't use `<all_urls>` in manifest
3. **User Control**: Users explicitly approve each domain
4. **Transparent**: Permission status is clearly displayed
5. **Revocable**: Users can remove permissions at any time

### Best Practices

- ✅ Always check permission status before requesting
- ✅ Request permissions in response to user action (button click)
- ✅ Store only granted domains
- ✅ Update listeners when permissions change
- ✅ Fail closed: don't capture if permission check fails
- ✅ Log permission changes for debugging

### Permission Scope

```javascript
// ❌ BAD: Requesting too broad
chrome.permissions.request({
  origins: ["<all_urls>"]
});

// ✅ GOOD: Specific domains
chrome.permissions.request({
  origins: [
    "*://api.github.com/*",
    "*://api.example.com/*"
  ]
});
```

---

## Testing

### Manual Testing Steps

1. **Install Extension**
   - Load unpacked extension
   - Verify no domains are monitored initially

2. **Add Single Domain**
   - Enter `jsonplaceholder.typicode.com`
   - Approve permission
   - Verify domain appears as "Granted"
   - Visit `https://jsonplaceholder.typicode.com/users`
   - Open DevTools → API Sniffer Pro
   - Verify requests are captured

3. **Add Wildcard Domain**
   - Enter `*.github.com`
   - Approve permission
   - Visit `https://api.github.com/users`
   - Verify requests are captured

4. **Test Non-Granted Domain**
   - Visit a site not in your domain list
   - Verify no requests are captured

5. **Remove Domain**
   - Click "Remove" on a domain
   - Visit that domain
   - Verify requests are no longer captured

6. **Clear All**
   - Click "Clear All Domains"
   - Verify all domains removed
   - Verify no requests captured anywhere

### Automated Testing

```javascript
// Test permission checking
async function testPermissionCheck() {
  const domain = "api.github.com";
  const pattern = `*://${domain}/*`;
  
  const hasPermission = await chrome.permissions.contains({
    origins: [pattern]
  });
  
  console.log(`Has permission for ${domain}:`, hasPermission);
}

// Test URL matching
async function testUrlMatching() {
  const testCases = [
    { url: "https://api.github.com/users", expected: true },
    { url: "https://github.com", expected: false },
    { url: "https://api.example.com/data", expected: true }
  ];
  
  for (const test of testCases) {
    const allowed = await StorageUtils.isUrlAllowed(test.url);
    console.log(`${test.url}: ${allowed === test.expected ? '✓' : '✗'}`);
  }
}
```

---

## Troubleshooting

### Issue: Permissions not granted

**Symptoms:** Domain shows as "Pending" after approval

**Solutions:**
1. Check browser console for errors
2. Verify permission pattern format
3. Try removing and re-adding domain
4. Reload extension

### Issue: Requests not captured

**Symptoms:** No API calls appear in DevTools panel

**Checklist:**
- [ ] Domain is in the allowed list
- [ ] Domain status shows "Granted"
- [ ] DevTools panel is open
- [ ] Requests are XHR/Fetch type
- [ ] Background script is running

**Debug:**
```javascript
// Check current patterns
chrome.runtime.sendMessage({ type: 'GET_PATTERNS' });

// Check if URL would be allowed
StorageUtils.isUrlAllowed("https://api.github.com/users");
```

### Issue: Permission revoked unexpectedly

**Causes:**
- User manually revoked in browser settings
- Extension was disabled/re-enabled
- Browser update cleared permissions

**Solution:**
- Re-add domains through popup interface

---

## Migration from Static Permissions

If migrating from a version that used `<all_urls>`:

### Before (Static)
```json
{
  "host_permissions": ["<all_urls>"],
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content/interceptor.js"]
    }
  ]
}
```

### After (Dynamic)
```json
{
  "optional_host_permissions": ["*://*/*"],
  "permissions": ["webRequest", "storage", "tabs", "scripting"]
}
```

### Code Changes Required

1. Remove static domain filtering
2. Implement permission checking
3. Add domain management UI
4. Update storage schema
5. Modify webRequest listeners

---

## API Reference

### Popup API

```javascript
// Parse comma-separated domains
parseDomains(input: string): string[]

// Convert domain to permission pattern
domainToPattern(domain: string): string

// Check if permission exists
isPermissionGranted(pattern: string): Promise<boolean>

// Request permissions
requestPermissions(domains: string[]): Promise<{granted: boolean, patterns: string[]}>

// Get stored domains
getStoredDomains(): Promise<DomainPermission[]>

// Save domains
saveDomains(domains: DomainPermission[]): Promise<void>

// Remove single domain
removeDomain(domainName: string): Promise<void>
```

### Storage API

```typescript
// Get allowed domains
StorageUtils.getAllowedDomains(): Promise<DomainPermission[]>

// Save allowed domains
StorageUtils.saveAllowedDomains(domains: DomainPermission[]): Promise<void>

// Check if URL is allowed
StorageUtils.isUrlAllowed(url: string): Promise<boolean>
```

### Background API

```typescript
// Update webRequest listeners
updateWebRequestListeners(): Promise<void>

// Check if request should be captured
shouldCaptureRequest(url: string, type: ResourceType): Promise<boolean>
```

### Message Types

```typescript
// Notify background of domain changes
chrome.runtime.sendMessage({
  type: 'DOMAINS_UPDATED',
  domains: DomainPermission[]
});
```

---

## Performance Considerations

### Optimization Strategies

1. **Caching**: Store allowed domains in memory
2. **Lazy Loading**: Only check permissions when needed
3. **Batch Updates**: Update listeners once per domain change
4. **Efficient Matching**: Use string operations instead of regex

### Memory Usage

- Domain list: ~100 bytes per domain
- Typical usage: 10-50 domains = 1-5 KB
- Negligible impact on extension performance

---

## Future Enhancements

### Potential Features

- [ ] Import/export domain lists
- [ ] Domain groups/categories
- [ ] Temporary permissions (expire after time)
- [ ] Permission usage statistics
- [ ] Bulk permission management
- [ ] Domain suggestions based on browsing
- [ ] Regex pattern support
- [ ] Per-domain capture settings

---

## Resources

- [Chrome Extension Permissions](https://developer.chrome.com/docs/extensions/mv3/declare_permissions/)
- [Optional Permissions](https://developer.chrome.com/docs/extensions/reference/permissions/)
- [WebRequest API](https://developer.chrome.com/docs/extensions/reference/webRequest/)
- [Manifest V3 Migration](https://developer.chrome.com/docs/extensions/mv3/intro/)

---

## License

This implementation is part of API Sniffer Pro and follows the same license as the main project.

## Support

For issues or questions about dynamic permissions:
1. Check this guide
2. Review browser console logs
3. Test with simple domains first
4. Report bugs with reproduction steps
