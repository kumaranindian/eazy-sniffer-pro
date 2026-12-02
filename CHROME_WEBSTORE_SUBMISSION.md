# Chrome Web Store Submission Guide - API Sniffer Pro

## 📋 Pre-Submission Checklist

### 1. Required Assets

#### Extension Package
- [x] Built extension in `dist/` folder
- [ ] Create ZIP file of the extension
- [ ] Test the ZIP file by loading it in Chrome

#### Visual Assets
- [ ] **Icon 128x128** - Main store icon (PNG, square)
- [ ] **Screenshot 1280x800** - At least 1, up to 5 screenshots
- [ ] **Promotional Tile 440x280** - Optional but recommended
- [ ] **Marquee Promo Tile 1400x560** - Optional, for featured listings
- [ ] **Small Tile 440x280** - Optional

#### Documentation
- [ ] Privacy Policy URL
- [ ] Support/Contact Email
- [ ] Detailed Description
- [ ] Short Description (132 characters max)

---

## 🚀 Step-by-Step Submission Process

### Step 1: Create Chrome Web Store Developer Account

1. Go to [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. Sign in with your Google account
3. Pay one-time registration fee: **$5 USD**
4. Accept Developer Agreement

### Step 2: Prepare Extension Package

```bash
# Navigate to extension directory
cd d:\workspace\eazy-sniffer\eazy-api-sniffer-pro

# Build the extension
npm run build

# Create ZIP file (exclude unnecessary files)
# Include: dist/, manifest.json, icons/, README.md
# Exclude: node_modules/, src/, .git/, package.json
```

**Create ZIP manually:**
1. Create a new folder: `api-sniffer-pro-package`
2. Copy these files/folders:
   - `dist/` folder (entire folder)
   - `manifest.json`
   - `icons/` folder (if you have custom icons)
3. ZIP the folder contents (not the folder itself)
4. Name it: `api-sniffer-pro-v1.0.0.zip`

### Step 3: Create Store Listing

#### A. Item Details

**Display Name:**
```
API Sniffer Pro - HTTP/WebSocket Inspector
```

**Summary (132 characters max):**
```
Capture, analyze & export API calls. Support for Postman, Swagger, HAR. WebSocket monitoring. Request replay & code generation.
```

**Detailed Description:**
```markdown
# API Sniffer Pro - Professional API Development Tool

🚀 **FREE PRO ACCESS until January 1, 2026!** Enjoy all premium features at no cost.

## Overview
API Sniffer Pro is a powerful Chrome DevTools extension designed for developers, QA engineers, and API testers. Capture, analyze, and export HTTP/WebSocket requests with ease.

## ✨ Key Features

### 🎯 API Capture
- **Automatic Detection** - Captures all HTTP requests (fetch, XMLHttpRequest)
- **WebSocket Monitoring** - Real-time WebSocket message tracking
- **Request/Response Details** - View headers, body, status, timing
- **Hierarchical Grouping** - Group by domain and request type

### 📤 Export Capabilities
- **Postman Collection** - Direct export to Postman format
- **OpenAPI/Swagger** - Generate API documentation
- **HAR Format** - Standard HTTP Archive format
- **Markdown** - Documentation-ready format
- **JSON** - Raw data export

### 🔧 Developer Tools
- **Code Generation** - Generate code in multiple languages:
  - JavaScript (fetch, axios)
  - Python (requests)
  - cURL commands
  - Node.js
- **Request Replay** - Re-send captured requests
- **Advanced Filtering** - Filter by method, domain, status, URL
- **Search** - Quick search across all requests

### 🎨 User Experience
- **Clean Interface** - Modern, intuitive DevTools panel
- **Real-time Updates** - Live request monitoring
- **Detailed View** - Expandable request details
- **Color-coded Status** - Visual status indicators

## 🆓 FREE Plan Features
- 200 API Logs
- Basic API Capture
- View Request/Response
- Basic Filtering
- Single Device

## 💎 PRO Features (FREE until Jan 1, 2026)
- **Unlimited API Logs**
- **Export to Postman/Swagger**
- **WebSocket Sniffer**
- **Request Replay**
- **Code Generation**
- **Advanced Filtering**
- **Multiple Devices**

## 🎯 Perfect For
- API Developers
- QA Engineers
- Backend Developers
- Frontend Developers
- DevOps Engineers
- API Testers

## 🔒 Privacy & Security
- All data stays local in your browser
- No data sent to external servers
- Open source and transparent
- Respects user privacy

## 📚 Use Cases
- **API Testing** - Test and debug API endpoints
- **Documentation** - Generate API documentation automatically
- **Debugging** - Troubleshoot API integration issues
- **Learning** - Understand how web applications communicate
- **Automation** - Export to Postman for automated testing

## 🌟 Why Choose API Sniffer Pro?
- Professional-grade features
- Easy to use interface
- Regular updates
- Excellent support
- Free PRO access (limited time)

## 📖 Getting Started
1. Install the extension
2. Open Chrome DevTools (F12)
3. Navigate to "API Sniffer Pro" tab
4. Start browsing - requests are captured automatically!

## 🔗 Links
- Website: https://fournotfouraaps.web.app
- Support: support@404apps.com
- Privacy Policy: https://fournotfouraaps.web.app/privacy
- Terms: https://fournotfouraaps.web.app/terms

## 📧 Support
Need help? Contact us at support@404apps.com

---

**Note:** PRO features are currently FREE until January 1, 2026. After that, subscription plans will be available.
```

**Category:**
```
Developer Tools
```

**Language:**
```
English (United States)
```

#### B. Privacy Practices

**Single Purpose:**
```
API Sniffer Pro captures and analyzes backend API (fetch/XMLHttpRequest) and WebSocket requests for development and debugging purposes. Capture is further restricted to domains explicitly configured by the user in the extension's Domain Filter.
```

**Permission Justification:**

1. **`webRequest`** - Required to intercept and capture HTTP requests
2. **`webRequestBlocking`** - Required to analyze request details
3. **`storage`** - Required to save captured API logs locally
4. **`tabs`** - Required to identify which tab requests belong to
5. **`optional_host_permissions`** - Required to request access to specific domains at runtime, allowing users to explicitly control which websites the extension can monitor

**Data Usage:**
```
This extension does NOT collect, transmit, or sell any user data. All captured API data is stored locally in the browser and never sent to external servers.
```

**Privacy Policy URL:**
```
https://fournotfouraaps.web.app/privacy
```

#### C. Store Assets

**Icon Requirements:**
- 128x128 PNG (required)
- Square, no rounded corners
- Clear, recognizable at small sizes

**Screenshot Requirements:**
- 1280x800 or 640x400 pixels
- PNG or JPEG
- At least 1, maximum 5
- Show key features

**Suggested Screenshots:**
1. Main interface with captured requests
2. Request details view
3. Export menu options
4. Hierarchical grouping view
5. Code generation feature

### Step 4: Upload Extension

1. Click **"New Item"** in Developer Dashboard
2. Upload your ZIP file
3. Wait for automatic review (checks for malware, policy violations)
4. Fill in all required fields

### Step 5: Set Pricing & Distribution

**Pricing:**
```
Free (with optional in-app purchases/subscriptions after Jan 1, 2026)
```

**Visibility:**
```
Public - Listed in Chrome Web Store
```

**Regions:**
```
All regions (or select specific countries)
```

### Step 6: Submit for Review

1. Review all information
2. Click **"Submit for Review"**
3. Wait for Google's review (typically 1-3 business days)
4. Check email for approval/rejection

---

## 📝 Required Documents

### 1. Privacy Policy

Create at: `https://fournotfouraaps.web.app/privacy`

**Template:**
```markdown
# Privacy Policy - API Sniffer Pro

Last Updated: November 16, 2025

## Data Collection
API Sniffer Pro does NOT collect, store, or transmit any personal data or browsing information to external servers. All captured data is limited to backend API traffic (fetch/XMLHttpRequest) and only for domains you configure in the extension.

## Local Storage
All captured API requests are stored locally in your browser using Chrome's storage API. This data never leaves your device.

## Permissions
- **webRequest**: To capture backend API (fetch/XHR) requests for analysis
- **storage**: To save captured data locally in your browser
- **tabs**: To identify which tab requests belong to

## Third-Party Services
We do not use any third-party analytics or tracking services.

## Data Retention
Captured API data is stored locally until you clear it manually using the extension's "Clear" button.

## Contact
For questions: support@404apps.com
```

### 2. Terms of Service

Create at: `https://fournotfouraaps.web.app/terms`

### 3. Support Email

Set up: `support@404apps.com` or use your existing email

---

## 🎨 Asset Creation Guide

### Icon (128x128)

**Design Tips:**
- Use your brand colors (green/teal from your banner)
- Include recognizable symbol (API, network, or code icon)
- Keep it simple and clear
- Test at different sizes

**Tools:**
- Figma (free)
- Canva (free)
- Adobe Illustrator
- Photoshop

### Screenshots (1280x800)

**Capture Process:**
1. Open extension in Chrome DevTools
2. Capture full window (use Windows Snipping Tool or ShareX)
3. Resize to 1280x800
4. Add annotations if needed (arrows, highlights)

**Screenshot Ideas:**
1. **Main View** - Show captured requests with grouping
2. **Request Details** - Show expanded request with headers/body
3. **Export Menu** - Show export options dropdown
4. **Code Generation** - Show generated code samples
5. **Filtering** - Show filter options in action

---

## ⚠️ Common Rejection Reasons

### 1. Permissions
- **Issue**: Requesting unnecessary permissions
- **Solution**: Only request permissions you actually use

### 2. Privacy Policy
- **Issue**: Missing or inadequate privacy policy
- **Solution**: Include detailed privacy policy URL

### 3. Functionality
- **Issue**: Extension doesn't work as described
- **Solution**: Test thoroughly before submission

### 4. Misleading Content
- **Issue**: Description doesn't match functionality
- **Solution**: Be accurate and honest in description

### 5. Branding
- **Issue**: Using trademarked names (e.g., "Chrome" in name)
- **Solution**: Avoid using Google/Chrome trademarks

---

## 📊 Post-Submission Checklist

- [ ] Monitor email for review status
- [ ] Respond to any reviewer questions within 7 days
- [ ] Update extension if changes are requested
- [ ] Prepare marketing materials for launch
- [ ] Set up analytics (optional)
- [ ] Create support documentation
- [ ] Plan social media announcement

---

## 🔄 Updates & Maintenance

### Updating Your Extension

1. Make changes to code
2. Increment version in `manifest.json`
3. Build extension: `npm run build`
4. Create new ZIP file
5. Upload to Developer Dashboard
6. Submit for review

**Version Numbering:**
- Major: `2.0.0` (breaking changes)
- Minor: `1.1.0` (new features)
- Patch: `1.0.1` (bug fixes)

---

## 📞 Support Resources

- **Chrome Web Store Help**: https://support.google.com/chrome_webstore
- **Developer Program Policies**: https://developer.chrome.com/docs/webstore/program-policies
- **Best Practices**: https://developer.chrome.com/docs/webstore/best_practices

---

## 💡 Tips for Success

1. **High-Quality Assets** - Professional icons and screenshots
2. **Clear Description** - Explain features clearly
3. **Good Reviews** - Encourage users to leave reviews
4. **Regular Updates** - Keep extension updated
5. **Responsive Support** - Answer user questions quickly
6. **SEO Keywords** - Use relevant keywords in description
7. **Promotional Images** - Create eye-catching store graphics

---

## 🎯 Launch Strategy

### Pre-Launch
- [ ] Test extension thoroughly
- [ ] Create promotional materials
- [ ] Set up support channels
- [ ] Prepare documentation

### Launch Day
- [ ] Announce on social media
- [ ] Post on Product Hunt
- [ ] Share in developer communities
- [ ] Email existing users (if any)

### Post-Launch
- [ ] Monitor reviews and ratings
- [ ] Respond to user feedback
- [ ] Track analytics
- [ ] Plan feature updates

---

**Good luck with your submission! 🚀**
