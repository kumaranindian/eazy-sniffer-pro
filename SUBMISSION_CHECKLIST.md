# Chrome Web Store Submission Checklist

## ✅ Pre-Submission Tasks

### 1. Developer Account
- [ ] Create Chrome Web Store Developer account
- [ ] Pay $5 registration fee
- [ ] Accept Developer Agreement
- [ ] URL: https://chrome.google.com/webstore/devconsole

### 2. Extension Package
- [ ] Build extension: `npm run build`
- [ ] Run packaging script: `.\package-extension.ps1`
- [ ] Test ZIP file by loading in Chrome
- [ ] Verify all features work correctly
- [ ] Check for console errors

### 3. Visual Assets

#### Required
- [ ] **Icon 128x128** (PNG, square, no rounded corners)
- [ ] **Screenshot 1** (1280x800 - Main interface)
- [ ] **Screenshot 2** (1280x800 - Request details)
- [ ] **Screenshot 3** (1280x800 - Export menu)

#### Optional but Recommended
- [ ] **Screenshot 4** (1280x800 - Code generation)
- [ ] **Screenshot 5** (1280x800 - Filtering)
- [ ] **Promotional Tile** (440x280)
- [ ] **Marquee Tile** (1400x560)

### 4. Documentation
- [ ] Privacy Policy published at: https://fournotfouraaps.web.app/privacy
- [ ] Terms of Service published at: https://fournotfouraaps.web.app/terms
- [ ] Support email set up: support@404apps.com
- [ ] Website ready: https://fournotfouraaps.web.app

### 5. Store Listing Content

#### Display Name (45 characters max)
```
API Sniffer Pro - HTTP/WebSocket Inspector
```

#### Summary (132 characters max)
```
Capture, analyze & export API calls. Support for Postman, Swagger, HAR. WebSocket monitoring. Request replay & code generation.
```

#### Detailed Description
- [ ] Copy from CHROME_WEBSTORE_SUBMISSION.md
- [ ] Review for accuracy
- [ ] Check for typos
- [ ] Ensure all features are mentioned

#### Category
```
Developer Tools
```

#### Language
```
English (United States)
```

### 6. Privacy & Permissions

#### Single Purpose Statement
```
API Sniffer Pro captures and analyzes HTTP/WebSocket requests for development and debugging purposes.
```

#### Permission Justifications
- [ ] `webRequest` - To intercept and capture HTTP requests
- [ ] `webRequestBlocking` - To analyze request details
- [ ] `storage` - To save captured API logs locally
- [ ] `tabs` - To identify which tab requests belong to
- [ ] `<all_urls>` - To capture requests from any website

#### Privacy Practices
- [ ] Confirm: No data collection
- [ ] Confirm: All data stored locally
- [ ] Confirm: No third-party tracking
- [ ] Privacy Policy URL: https://fournotfouraaps.web.app/privacy

### 7. Pricing & Distribution

#### Pricing
```
Free (with optional subscriptions after Jan 1, 2026)
```

#### Visibility
```
Public - Listed in Chrome Web Store
```

#### Regions
```
All regions
```

---

## 📤 Submission Steps

### Step 1: Upload Extension
1. [ ] Go to Developer Dashboard
2. [ ] Click "New Item"
3. [ ] Upload ZIP file
4. [ ] Wait for automatic checks

### Step 2: Fill Store Listing
1. [ ] Add display name
2. [ ] Add summary
3. [ ] Add detailed description
4. [ ] Select category
5. [ ] Upload icon (128x128)
6. [ ] Upload screenshots (at least 1)
7. [ ] Add promotional images (optional)

### Step 3: Privacy Settings
1. [ ] Add privacy policy URL
2. [ ] Justify each permission
3. [ ] Confirm data handling practices
4. [ ] Add single purpose statement

### Step 4: Distribution Settings
1. [ ] Set pricing (Free)
2. [ ] Set visibility (Public)
3. [ ] Select regions (All)
4. [ ] Add support email

### Step 5: Review & Submit
1. [ ] Review all information
2. [ ] Check for errors
3. [ ] Click "Submit for Review"
4. [ ] Wait for email confirmation

---

## ⏱️ Timeline

- **Upload & Fill Form:** 30-60 minutes
- **Google Review:** 1-3 business days
- **Total Time:** 1-4 days

---

## 📧 After Submission

### Monitor
- [ ] Check email for review status
- [ ] Respond to reviewer questions within 7 days
- [ ] Check Developer Dashboard daily

### If Approved
- [ ] Announce on social media
- [ ] Share on Product Hunt
- [ ] Post in developer communities
- [ ] Email existing users

### If Rejected
- [ ] Read rejection reason carefully
- [ ] Make required changes
- [ ] Re-submit within 7 days
- [ ] Contact support if unclear

---

## 🎯 Quick Links

- **Developer Dashboard:** https://chrome.google.com/webstore/devconsole
- **Program Policies:** https://developer.chrome.com/docs/webstore/program-policies
- **Best Practices:** https://developer.chrome.com/docs/webstore/best_practices
- **Support:** https://support.google.com/chrome_webstore

---

## 📞 Support Contacts

- **Your Support Email:** support@404apps.com
- **Your Website:** https://fournotfouraaps.web.app
- **Chrome Web Store Support:** https://support.google.com/chrome_webstore/contact/one_stop_support

---

## 💡 Tips

1. **Test Thoroughly** - Test on different websites before submitting
2. **Clear Screenshots** - Use high-quality, clear screenshots
3. **Accurate Description** - Be honest about features
4. **Quick Response** - Respond to reviewers within 24 hours
5. **Professional Assets** - Use professional-looking icons and images

---

## ⚠️ Common Mistakes to Avoid

- ❌ Requesting unnecessary permissions
- ❌ Missing or inadequate privacy policy
- ❌ Misleading description or screenshots
- ❌ Using trademarked names (e.g., "Chrome" in name)
- ❌ Not testing before submission
- ❌ Poor quality screenshots
- ❌ Broken functionality

---

**Ready to submit? Good luck! 🚀**

**Estimated Time to Complete:** 1-2 hours  
**Review Time:** 1-3 business days  
**Total Time to Launch:** 2-5 days
