# Dynamic Permissions Implementation Example

This document provides a complete, minimal example of implementing dynamic host permissions in a Chrome Extension (Manifest V3).

## Complete File Structure

```
my-extension/
├── manifest.json
├── popup.html
├── popup.js
└── background.js
```

---

## 1. manifest.json

```json
{
  "manifest_version": 3,
  "name": "Dynamic Permissions Demo",
  "version": "1.0.0",
  "description": "Demonstrates dynamic host permissions in MV3",
  
  "permissions": [
    "webRequest",
    "storage",
    "tabs"
  ],
  
  "optional_host_permissions": [
    "*://*/*"
  ],
  
  "background": {
    "service_worker": "background.js"
  },
  
  "action": {
    "default_popup": "popup.html",
    "default_title": "Manage Permissions"
  }
}
```

**Key Points:**
- ✅ Uses `optional_host_permissions` instead of `host_permissions`
- ✅ No `<all_urls>` in base permissions
- ✅ Includes `storage` for persisting domains

---

## 2. popup.html

```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body {
      width: 400px;
      padding: 16px;
      font-family: Arial, sans-serif;
    }
    
    h2 {
      margin: 0 0 16px 0;
      font-size: 18px;
    }
    
    .input-section {
      margin-bottom: 20px;
    }
    
    textarea {
      width: 100%;
      height: 80px;
      padding: 8px;
      border: 1px solid #ccc;
      border-radius: 4px;
      font-family: monospace;
      font-size: 13px;
    }
    
    button {
      width: 100%;
      padding: 10px;
      margin-top: 8px;
      background: #4285f4;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 14px;
    }
    
    button:hover {
      background: #357ae8;
    }
    
    button.secondary {
      background: #f1f3f4;
      color: #5f6368;
    }
    
    button.secondary:hover {
      background: #e8eaed;
    }
    
    .domain-list {
      margin-top: 20px;
    }
    
    .domain-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 10px;
      margin-bottom: 8px;
      background: #f8f9fa;
      border-radius: 4px;
    }
    
    .domain-name {
      font-family: monospace;
      font-size: 13px;
    }
    
    .status {
      padding: 4px 8px;
      border-radius: 3px;
      font-size: 11px;
      font-weight: bold;
    }
    
    .status.granted {
      background: #d4edda;
      color: #155724;
    }
    
    .status.pending {
      background: #fff3cd;
      color: #856404;
    }
    
    .remove-btn {
      padding: 4px 12px;
      background: #ea4335;
      color: white;
      border: none;
      border-radius: 3px;
      cursor: pointer;
      font-size: 12px;
    }
    
    .message {
      padding: 10px;
      margin-bottom: 16px;
      border-radius: 4px;
      font-size: 13px;
      display: none;
    }
    
    .message.show {
      display: block;
    }
    
    .message.success {
      background: #d4edda;
      color: #155724;
    }
    
    .message.error {
      background: #f8d7da;
      color: #721c24;
    }
    
    .hint {
      font-size: 12px;
      color: #5f6368;
      margin-top: 4px;
    }
  </style>
</head>
<body>
  <h2>🔐 Domain Permissions</h2>
  
  <div id="message" class="message"></div>
  
  <div class="input-section">
    <label>Add Domains (comma-separated):</label>
    <textarea id="domainInput" placeholder="api.github.com, example.com, *.domain.com"></textarea>
    <div class="hint">Examples: api.github.com, *.example.com</div>
    <button id="addBtn">Request Permissions & Add</button>
  </div>
  
  <div class="domain-list">
    <h3 style="font-size: 14px; margin-bottom: 12px;">Monitored Domains:</h3>
    <div id="domainList"></div>
    <button id="clearBtn" class="secondary">Clear All</button>
  </div>
  
  <script src="popup.js"></script>
</body>
</html>
```

---

## 3. popup.js

```javascript
// DOM Elements
const domainInput = document.getElementById('domainInput');
const addBtn = document.getElementById('addBtn');
const clearBtn = document.getElementById('clearBtn');
const domainList = document.getElementById('domainList');
const messageEl = document.getElementById('message');

// Storage key
const STORAGE_KEY = 'allowedDomains';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  loadDomains();
  addBtn.addEventListener('click', handleAddDomains);
  clearBtn.addEventListener('click', handleClearAll);
});

// Parse comma-separated domains
function parseDomains(input) {
  return input
    .split(',')
    .map(d => d.trim())
    .filter(d => d.length > 0);
}

// Convert domain to permission pattern
function domainToPattern(domain) {
  if (domain.startsWith('*.')) {
    return `*://${domain}/*`;
  }
  return `*://${domain}/*`;
}

// Check if permission is already granted
async function isPermissionGranted(pattern) {
  try {
    return await chrome.permissions.contains({
      origins: [pattern]
    });
  } catch (error) {
    console.error('Error checking permission:', error);
    return false;
  }
}

// Request permissions for domains
async function requestPermissions(domains) {
  const patterns = domains.map(domainToPattern);
  
  try {
    const granted = await chrome.permissions.request({
      origins: patterns
    });
    return { granted, patterns };
  } catch (error) {
    console.error('Error requesting permissions:', error);
    throw error;
  }
}

// Get stored domains
async function getStoredDomains() {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEY);
    return result[STORAGE_KEY] || [];
  } catch (error) {
    console.error('Error getting stored domains:', error);
    return [];
  }
}

// Save domains to storage
async function saveDomains(domains) {
  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: domains });
    
    // Notify background script
    chrome.runtime.sendMessage({
      type: 'DOMAINS_UPDATED',
      domains: domains
    }).catch(() => {});
  } catch (error) {
    console.error('Error saving domains:', error);
    throw error;
  }
}

// Handle add domains
async function handleAddDomains() {
  const input = domainInput.value.trim();
  
  if (!input) {
    showMessage('Please enter at least one domain', 'error');
    return;
  }
  
  addBtn.disabled = true;
  addBtn.textContent = 'Processing...';
  
  try {
    const newDomains = parseDomains(input);
    const existingDomains = await getStoredDomains();
    const existingNames = existingDomains.map(d => d.name);
    
    // Filter duplicates
    const uniqueNewDomains = newDomains.filter(d => !existingNames.includes(d));
    
    if (uniqueNewDomains.length === 0) {
      showMessage('All domains already added', 'error');
      return;
    }
    
    // Check existing permissions
    const domainsToRequest = [];
    const domainsAlreadyGranted = [];
    
    for (const domain of uniqueNewDomains) {
      const pattern = domainToPattern(domain);
      const granted = await isPermissionGranted(pattern);
      
      if (granted) {
        domainsAlreadyGranted.push(domain);
      } else {
        domainsToRequest.push(domain);
      }
    }
    
    // Request new permissions
    let grantedDomains = [...domainsAlreadyGranted];
    
    if (domainsToRequest.length > 0) {
      const { granted } = await requestPermissions(domainsToRequest);
      
      if (granted) {
        grantedDomains = [...grantedDomains, ...domainsToRequest];
        showMessage(`✓ Permissions granted for ${domainsToRequest.length} domain(s)`, 'success');
      } else {
        showMessage('Permission request denied', 'error');
        return;
      }
    }
    
    // Save to storage
    const domainObjects = grantedDomains.map(name => ({
      name,
      pattern: domainToPattern(name),
      addedAt: Date.now(),
      granted: true
    }));
    
    const updatedDomains = [...existingDomains, ...domainObjects];
    await saveDomains(updatedDomains);
    
    domainInput.value = '';
    await loadDomains();
    
  } catch (error) {
    console.error('Error adding domains:', error);
    showMessage('Error: ' + error.message, 'error');
  } finally {
    addBtn.disabled = false;
    addBtn.textContent = 'Request Permissions & Add';
  }
}

// Handle clear all
async function handleClearAll() {
  if (!confirm('Remove all domains and revoke permissions?')) {
    return;
  }
  
  try {
    const domains = await getStoredDomains();
    const patterns = domains.map(d => d.pattern);
    
    if (patterns.length > 0) {
      await chrome.permissions.remove({ origins: patterns });
    }
    
    await chrome.storage.local.remove(STORAGE_KEY);
    
    chrome.runtime.sendMessage({
      type: 'DOMAINS_UPDATED',
      domains: []
    }).catch(() => {});
    
    showMessage('All domains cleared', 'success');
    await loadDomains();
    
  } catch (error) {
    console.error('Error clearing domains:', error);
    showMessage('Error: ' + error.message, 'error');
  }
}

// Remove single domain
async function removeDomain(domainName) {
  try {
    const domains = await getStoredDomains();
    const domain = domains.find(d => d.name === domainName);
    
    if (!domain) return;
    
    await chrome.permissions.remove({ origins: [domain.pattern] });
    
    const updatedDomains = domains.filter(d => d.name !== domainName);
    await saveDomains(updatedDomains);
    
    showMessage(`Removed: ${domainName}`, 'success');
    await loadDomains();
    
  } catch (error) {
    console.error('Error removing domain:', error);
    showMessage('Error: ' + error.message, 'error');
  }
}

// Load and display domains
async function loadDomains() {
  try {
    const domains = await getStoredDomains();
    
    if (domains.length === 0) {
      domainList.innerHTML = '<p style="color: #999; text-align: center;">No domains added yet</p>';
      return;
    }
    
    domainList.innerHTML = domains
      .sort((a, b) => b.addedAt - a.addedAt)
      .map(domain => `
        <div class="domain-item">
          <span class="domain-name">${escapeHtml(domain.name)}</span>
          <div style="display: flex; gap: 8px; align-items: center;">
            <span class="status ${domain.granted ? 'granted' : 'pending'}">
              ${domain.granted ? '✓ Granted' : '⏳ Pending'}
            </span>
            <button class="remove-btn" data-domain="${escapeHtml(domain.name)}">Remove</button>
          </div>
        </div>
      `)
      .join('');
    
    // Add remove listeners
    domainList.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        removeDomain(e.target.dataset.domain);
      });
    });
    
  } catch (error) {
    console.error('Error loading domains:', error);
  }
}

// Show message
function showMessage(text, type = 'success') {
  messageEl.textContent = text;
  messageEl.className = `message ${type} show`;
  
  setTimeout(() => {
    messageEl.classList.remove('show');
  }, 4000);
}

// Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Listen for permission changes
chrome.permissions.onAdded.addListener(() => {
  loadDomains();
});

chrome.permissions.onRemoved.addListener(() => {
  loadDomains();
});
```

---

## 4. background.js

```javascript
// Store for monitored requests
const requestLog = new Map();

// Get allowed domains from storage
async function getAllowedDomains() {
  try {
    const result = await chrome.storage.local.get('allowedDomains');
    return result.allowedDomains || [];
  } catch (error) {
    console.error('Error getting allowed domains:', error);
    return [];
  }
}

// Check if URL matches allowed domains
async function isUrlAllowed(url) {
  try {
    const domains = await getAllowedDomains();
    if (domains.length === 0) return false;
    
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;
    
    return domains.some(domain => {
      if (!domain.granted) return false;
      
      // Handle wildcard domains
      if (domain.name.startsWith('*.')) {
        const suffix = domain.name.substring(2);
        return hostname.endsWith(suffix);
      }
      
      // Exact or subdomain match
      return hostname === domain.name || hostname.endsWith('.' + domain.name);
    });
  } catch (error) {
    console.error('Error checking URL:', error);
    return false;
  }
}

// Update monitoring when domains change
async function updateMonitoring() {
  const domains = await getAllowedDomains();
  console.log('Monitoring domains:', domains.map(d => d.name));
}

// Listen for web requests
chrome.webRequest.onBeforeRequest.addListener(
  async (details) => {
    // Only monitor XHR/Fetch requests
    if (details.type !== 'xmlhttprequest') {
      return;
    }
    
    // Check if URL is allowed
    const allowed = await isUrlAllowed(details.url);
    
    if (!allowed) {
      return;
    }
    
    // Log the request
    const logEntry = {
      url: details.url,
      method: details.method,
      timestamp: Date.now(),
      tabId: details.tabId
    };
    
    requestLog.set(details.requestId, logEntry);
    
    console.log('📡 Captured request:', logEntry);
  },
  { urls: ['<all_urls>'] },
  ['requestBody']
);

// Listen for completed requests
chrome.webRequest.onCompleted.addListener(
  async (details) => {
    const logEntry = requestLog.get(details.requestId);
    
    if (!logEntry) return;
    
    logEntry.status = details.statusCode;
    logEntry.duration = Date.now() - logEntry.timestamp;
    
    console.log('✓ Request completed:', logEntry);
    
    requestLog.delete(details.requestId);
  },
  { urls: ['<all_urls>'] },
  ['responseHeaders']
);

// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'DOMAINS_UPDATED') {
    console.log('Domains updated:', message.domains);
    updateMonitoring();
    sendResponse({ success: true });
  }
  return true;
});

// Initialize on install
chrome.runtime.onInstalled.addListener(() => {
  console.log('Extension installed');
  updateMonitoring();
});

// Listen for permission changes
chrome.permissions.onAdded.addListener((permissions) => {
  console.log('Permissions added:', permissions);
  updateMonitoring();
});

chrome.permissions.onRemoved.addListener((permissions) => {
  console.log('Permissions removed:', permissions);
  updateMonitoring();
});

// Listen for storage changes
chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.allowedDomains) {
    console.log('Allowed domains changed');
    updateMonitoring();
  }
});
```

---

## Testing the Extension

### 1. Load the Extension

1. Open Chrome and go to `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select the extension folder

### 2. Add Domains

1. Click the extension icon
2. Enter test domains:
   ```
   jsonplaceholder.typicode.com, api.github.com
   ```
3. Click "Request Permissions & Add"
4. Approve the permission dialog

### 3. Test Monitoring

1. Open DevTools (F12) → Console
2. Visit: `https://jsonplaceholder.typicode.com/users`
3. Check background console for captured requests:
   ```
   📡 Captured request: {url: "...", method: "GET", ...}
   ✓ Request completed: {status: 200, duration: 123, ...}
   ```

### 4. Test Wildcard Domains

1. Add domain: `*.github.com`
2. Visit: `https://api.github.com/users`
3. Visit: `https://gist.github.com`
4. Both should be captured

### 5. Test Removal

1. Click "Remove" on a domain
2. Visit that domain
3. Verify requests are no longer captured

---

## Key Differences from Static Permissions

### Before (Static)
```json
{
  "host_permissions": ["<all_urls>"]
}
```
- ❌ Broad access to all sites
- ❌ Requested at install time
- ❌ Users can't control scope

### After (Dynamic)
```json
{
  "optional_host_permissions": ["*://*/*"]
}
```
- ✅ User controls which domains
- ✅ Requested at runtime
- ✅ Transparent and revocable

---

## Common Patterns

### Pattern 1: Check Before Request

```javascript
// Always check permission before requesting
const hasPermission = await chrome.permissions.contains({
  origins: [`*://${domain}/*`]
});

if (!hasPermission) {
  const granted = await chrome.permissions.request({
    origins: [`*://${domain}/*`]
  });
}
```

### Pattern 2: Batch Permission Requests

```javascript
// Request multiple domains at once
const patterns = domains.map(d => `*://${d}/*`);
const granted = await chrome.permissions.request({
  origins: patterns
});
```

### Pattern 3: Sync Storage with Permissions

```javascript
// Keep storage in sync with actual permissions
chrome.permissions.onRemoved.addListener(async (permissions) => {
  const domains = await getStoredDomains();
  const updated = domains.filter(d => 
    !permissions.origins.includes(d.pattern)
  );
  await saveDomains(updated);
});
```

---

## Best Practices

1. **Always Check First**: Verify permission exists before requesting
2. **User-Initiated**: Only request permissions in response to user action
3. **Clear UI**: Show permission status clearly
4. **Fail Gracefully**: Handle denied permissions without breaking
5. **Clean Up**: Remove permissions when no longer needed
6. **Log Changes**: Track permission changes for debugging

---

## Debugging Tips

### Check Current Permissions

```javascript
// In browser console
chrome.permissions.getAll((permissions) => {
  console.log('Current permissions:', permissions);
});
```

### Check Storage

```javascript
// In browser console
chrome.storage.local.get('allowedDomains', (result) => {
  console.log('Stored domains:', result.allowedDomains);
});
```

### Monitor Permission Changes

```javascript
// In background.js
chrome.permissions.onAdded.addListener((permissions) => {
  console.log('➕ Added:', permissions);
});

chrome.permissions.onRemoved.addListener((permissions) => {
  console.log('➖ Removed:', permissions);
});
```

---

## Complete Working Example

This example is production-ready and demonstrates:

✅ Dynamic permission requests  
✅ Permission status checking  
✅ Domain storage and persistence  
✅ Wildcard domain support  
✅ Permission revocation  
✅ Background monitoring  
✅ User-friendly UI  
✅ Error handling  

You can copy these files directly and have a working extension that demonstrates dynamic host permissions in Manifest V3.
