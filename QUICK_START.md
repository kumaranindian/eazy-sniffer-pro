# Quick Start Guide - API Sniffer Pro

Get started with API Sniffer Pro in 3 minutes! 🚀

---

## Step 1: Install Extension (30 seconds)

### Option A: From Chrome Web Store
1. Visit Chrome Web Store
2. Search for "API Sniffer Pro"
3. Click "Add to Chrome"
4. Click "Add extension"

### Option B: Load Unpacked (Development)
1. Download/clone the repository
2. Run `npm install && npm run build`
3. Open Chrome → `chrome://extensions/`
4. Enable "Developer mode"
5. Click "Load unpacked"
6. Select the `dist` folder

---

## Step 2: Add Domains (1 minute)

**IMPORTANT**: Before you can monitor any API calls, you must grant permissions for specific domains.

### Add Your First Domains

1. **Click the extension icon** in your browser toolbar
   
2. **Enter domains** you want to monitor in the text area:
   ```
   jsonplaceholder.typicode.com, api.github.com
   ```
   
3. **Click "Request Permissions & Add"**
   
4. **Approve** the permission dialog that appears
   
5. **Verify** domains show as "✓ Granted" in the list

### Domain Format Examples

| What You Want | What To Enter | What It Monitors |
|---------------|---------------|------------------|
| Specific API | `api.github.com` | Only api.github.com |
| All subdomains | `*.example.com` | api.example.com, cdn.example.com, etc. |
| Multiple domains | `api.github.com, example.com` | Both domains |

---

## Step 3: Start Monitoring (30 seconds)

1. **Open DevTools**
   - Press `F12`, or
   - Right-click → "Inspect"

2. **Find "API Sniffer Pro" tab**
   - Look for it in the top DevTools tabs
   - It's next to Console, Network, etc.

3. **Browse a website**
   - Visit a site you added (e.g., https://jsonplaceholder.typicode.com/users)
   - API calls will appear automatically!

4. **Click any request** to see:
   - Request/response headers
   - Request/response body
   - Status code, duration, timestamp
   - And more!

---

## Step 4: Use Advanced Features (Optional)

### Export API Calls (PRO)
1. Click the **Export** button
2. Choose format:
   - Postman Collection
   - OpenAPI/Swagger
   - HAR File
   - Markdown
   - JSON

### Generate Code (PRO)
1. Click any API call
2. Click **"Generate Code"**
3. Choose language:
   - cURL
   - JavaScript/Fetch
   - Axios
   - Python
   - Java

### Filter & Search
- Use the search box to find specific URLs
- Filter by HTTP method (GET, POST, etc.)
- Sort by timestamp, duration, or status

---

## Common Use Cases

### 1. Test API Endpoint
```
1. Add domain: api.example.com
2. Visit your web app
3. See all API calls in real-time
4. Click request to see details
5. Copy cURL or generate code
```

### 2. Debug API Issues
```
1. Add domain where issue occurs
2. Reproduce the issue
3. Check request/response in API Sniffer
4. Verify headers, body, status code
5. Export for sharing with team
```

### 3. Document API
```
1. Add API domain
2. Use all API endpoints
3. Export as OpenAPI/Swagger
4. Share documentation with team
```

### 4. Learn API Structure
```
1. Add domain: api.github.com
2. Browse GitHub
3. See all API calls GitHub makes
4. Learn endpoints, parameters, responses
```

---

## Tips & Tricks

### 💡 Tip 1: Use Wildcards for Multiple Subdomains
Instead of adding:
```
api.example.com
cdn.example.com
auth.example.com
```

Just add:
```
*.example.com
```

### 💡 Tip 2: Add Domains Before Browsing
The extension can only capture requests to domains you've already granted permissions for. Add domains first!

### 💡 Tip 3: Check Permission Status
If requests aren't being captured:
1. Click extension icon
2. Verify domain shows "✓ Granted"
3. If not, try removing and re-adding

### 💡 Tip 4: Clear Logs Regularly
Click "Clear" button in DevTools panel to remove old logs and improve performance.

### 💡 Tip 5: Use Search for Large Logs
When you have many requests, use the search box to filter by URL or method.

---

## Troubleshooting

### ❌ "No requests captured"

**Check:**
- [ ] Did you add the domain?
- [ ] Does domain show "✓ Granted"?
- [ ] Is DevTools panel open?
- [ ] Are you visiting the correct domain?

**Fix:**
1. Click extension icon
2. Verify domain is in list
3. If not, add it
4. If yes, try removing and re-adding

### ❌ "Permission request denied"

**Fix:**
1. Click extension icon
2. Remove the domain
3. Add it again
4. Approve the permission dialog

### ❌ "Wildcard not matching"

**Check format:**
- ✅ Correct: `*.example.com`
- ❌ Wrong: `*example.com`
- ❌ Wrong: `example.com/*`

### ❌ "Extension not working after update"

**Fix:**
1. Go to `chrome://extensions/`
2. Find "API Sniffer Pro"
3. Click "Remove"
4. Reinstall extension
5. Re-add your domains

---

## Keyboard Shortcuts

| Action | Shortcut |
|--------|----------|
| Open DevTools | `F12` or `Ctrl+Shift+I` |
| Close DevTools | `F12` or `Ctrl+Shift+I` |
| Search in panel | `Ctrl+F` |
| Copy request | `Ctrl+C` (when selected) |

---

## Example Domains to Try

### Public APIs (No Auth Required)
```
jsonplaceholder.typicode.com
api.github.com
api.openweathermap.org
restcountries.com
```

### Test It Now!
1. Add domain: `jsonplaceholder.typicode.com`
2. Visit: https://jsonplaceholder.typicode.com/users
3. Open DevTools → API Sniffer Pro tab
4. See the captured GET request!

---

## Next Steps

### Learn More
- Read [README.md](./README.md) for full feature list
- Check [DYNAMIC_PERMISSIONS_GUIDE.md](./DYNAMIC_PERMISSIONS_GUIDE.md) for technical details
- Review [IMPLEMENTATION_EXAMPLE.md](./IMPLEMENTATION_EXAMPLE.md) for code examples

### Get PRO Features
- Visit: https://fournotfouraaps.web.app
- Purchase subscription
- Enter license key in extension
- Unlock export and code generation

### Join Community
- Report issues on GitHub
- Request features
- Share feedback

---

## Quick Reference Card

```
┌─────────────────────────────────────────────────────────┐
│                  API SNIFFER PRO                         │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  1. ADD DOMAINS                                          │
│     Click icon → Enter domains → Request permissions    │
│                                                          │
│  2. OPEN DEVTOOLS                                        │
│     Press F12 → Find "API Sniffer Pro" tab              │
│                                                          │
│  3. BROWSE WEBSITES                                      │
│     Visit sites with granted permissions                │
│                                                          │
│  4. VIEW REQUESTS                                        │
│     Click any request to see details                    │
│                                                          │
│  5. EXPORT/GENERATE (PRO)                               │
│     Use Export or Generate Code buttons                 │
│                                                          │
├─────────────────────────────────────────────────────────┤
│  DOMAIN FORMATS:                                         │
│  • Exact: api.github.com                                │
│  • Wildcard: *.example.com                              │
│  • Multiple: api.github.com, example.com                │
├─────────────────────────────────────────────────────────┤
│  TROUBLESHOOTING:                                        │
│  • Not capturing? Check domain is granted               │
│  • Wildcard not working? Use *.domain.com format        │
│  • Permission denied? Remove and re-add domain          │
└─────────────────────────────────────────────────────────┘
```

---

## Video Tutorial (Coming Soon)

Watch our video tutorial for a visual walkthrough:
- Installing the extension
- Adding domains
- Capturing requests
- Using advanced features

---

## Support

Need help? We're here for you!

- 📧 Email: support@example.com
- 💬 GitHub Issues: [Report a bug](https://github.com/yourrepo/issues)
- 📚 Documentation: [Full docs](./README.md)
- 🎥 Video: [Tutorial](https://youtube.com/...)

---

## Summary

**That's it!** You're now ready to use API Sniffer Pro:

1. ✅ Install extension
2. ✅ Add domains (click icon)
3. ✅ Open DevTools (F12)
4. ✅ Start monitoring!

**Remember**: You must add domains before the extension can monitor them. This is for your privacy and security! 🔒

Happy API sniffing! 🔍✨
