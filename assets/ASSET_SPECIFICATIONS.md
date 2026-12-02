# API Sniffer Pro - Chrome Web Store Assets

## Brand Guidelines

**Company:** 404 Apps & Solutions  
**Tagline:** Make it Available  
**Brand Colors:**
- Primary Blue: #2196F3
- Dark Blue: #1976D2
- Teal: #00BCD4
- Background: #2C5F7F
- Text: #FFFFFF

**Logo:** 404 Apps logo with stylized "404" design

---

## Required Assets

### 1. Extension Icon (128x128)

**Filename:** `icon-128.png`  
**Size:** 128x128 pixels  
**Format:** PNG with transparency  
**Design:**
```
┌─────────────────────┐
│                     │
│   [404 Logo]        │
│                     │
│   API SNIFFER       │
│      PRO            │
│                     │
└─────────────────────┘
```

**Design Elements:**
- 404 Apps logo at top (60% of space)
- "API SNIFFER PRO" text below
- Blue gradient background (#2196F3 to #1976D2)
- White text
- Rounded corners (optional)

---

### 2. Screenshot 1 - Main Interface (1280x800)

**Filename:** `screenshot-1-main-interface.png`  
**Title:** "Capture & Analyze API Calls"  
**Content:**
- DevTools panel with captured requests
- Show hierarchical grouping (domain + type)
- Display request details
- Show 404 Apps branding in corner

**Annotations:**
- Arrow pointing to captured requests: "Real-time API Capture"
- Arrow pointing to grouping: "Hierarchical Grouping"
- Arrow pointing to details: "Detailed Request Info"

---

### 3. Screenshot 2 - Export Features (1280x800)

**Filename:** `screenshot-2-export-features.png`  
**Title:** "Export to Multiple Formats"  
**Content:**
- Export menu dropdown open
- Show options: Postman, OpenAPI, HAR, Markdown, JSON
- Highlight export button

**Annotations:**
- "Export to Postman Collection"
- "Generate OpenAPI/Swagger Docs"
- "HAR Format Support"

---

### 4. Screenshot 3 - Code Generation (1280x800)

**Filename:** `screenshot-3-code-generation.png`  
**Title:** "Generate Code in Multiple Languages"  
**Content:**
- Code generation panel
- Show generated code (JavaScript, Python, cURL)
- Syntax highlighting

**Annotations:**
- "JavaScript (fetch, axios)"
- "Python (requests)"
- "cURL Commands"
- "Copy with One Click"

---

### 5. Screenshot 4 - Filtering & Search (1280x800)

**Filename:** `screenshot-4-filtering.png`  
**Title:** "Advanced Filtering & Search"  
**Content:**
- Filter buttons active (GET, POST, etc.)
- Search bar with query
- Filtered results displayed
- Type filters (FETCH, XHR)

**Annotations:**
- "Filter by Method"
- "Search URLs"
- "Group by Domain/Type"

---

### 6. Screenshot 5 - Free PRO Access (1280x800)

**Filename:** `screenshot-5-free-promo.png`  
**Title:** "FREE PRO Access Until Jan 1, 2026"  
**Content:**
- Green promotional banner visible
- "View Pricing Plans" button
- All PRO features unlocked
- Feature list visible

**Annotations:**
- "🎉 FREE PRO ACCESS"
- "All Premium Features"
- "No Credit Card Required"

---

### 7. Promotional Tile (440x280)

**Filename:** `promo-tile-440x280.png`  
**Design:**
```
┌──────────────────────────────────┐
│  [404 Logo]                      │
│                                  │
│  API SNIFFER PRO                 │
│  HTTP/WebSocket Inspector        │
│                                  │
│  ✓ Capture APIs                  │
│  ✓ Export to Postman             │
│  ✓ Code Generation               │
│                                  │
│  FREE Until Jan 1, 2026          │
└──────────────────────────────────┘
```

**Elements:**
- 404 Apps logo (top left)
- Product name (large, bold)
- Key features (3-4 bullets)
- Free promo badge
- Blue gradient background

---

### 8. Marquee Promo Tile (1400x560) - Optional

**Filename:** `marquee-1400x560.png`  
**Design:**
```
┌────────────────────────────────────────────────────────────┐
│                                                            │
│  [404 Logo]              API SNIFFER PRO                   │
│                                                            │
│  Professional API Development Tool                         │
│                                                            │
│  ✓ Capture HTTP/WebSocket    ✓ Export to Postman         │
│  ✓ Code Generation           ✓ Request Replay             │
│                                                            │
│  🎉 FREE PRO ACCESS Until January 1, 2026                 │
│                                                            │
└────────────────────────────────────────────────────────────┘
```

---

## Design Template (HTML/CSS)

### Icon Template

```html
<!DOCTYPE html>
<html>
<head>
<style>
body {
  margin: 0;
  padding: 0;
  width: 128px;
  height: 128px;
  background: linear-gradient(135deg, #2196F3 0%, #1976D2 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: 'Arial', sans-serif;
}

.logo {
  width: 60px;
  height: 60px;
  margin-bottom: 8px;
}

.text {
  text-align: center;
  color: white;
  font-weight: bold;
}

.title {
  font-size: 12px;
  letter-spacing: 1px;
}

.subtitle {
  font-size: 10px;
  margin-top: 2px;
}
</style>
</head>
<body>
  <img src="404-logo.png" class="logo" alt="404 Apps">
  <div class="text">
    <div class="title">API SNIFFER</div>
    <div class="subtitle">PRO</div>
  </div>
</body>
</html>
```

### Promotional Tile Template

```html
<!DOCTYPE html>
<html>
<head>
<style>
body {
  margin: 0;
  padding: 20px;
  width: 440px;
  height: 280px;
  background: linear-gradient(135deg, #2196F3 0%, #00BCD4 100%);
  box-sizing: border-box;
  font-family: 'Arial', sans-serif;
  color: white;
}

.header {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}

.logo {
  width: 50px;
  height: 50px;
  margin-right: 15px;
}

.title {
  font-size: 24px;
  font-weight: bold;
}

.subtitle {
  font-size: 14px;
  opacity: 0.9;
  margin-bottom: 20px;
}

.features {
  list-style: none;
  padding: 0;
  margin: 20px 0;
}

.features li {
  font-size: 14px;
  margin: 8px 0;
  padding-left: 20px;
  position: relative;
}

.features li:before {
  content: "✓";
  position: absolute;
  left: 0;
  font-weight: bold;
}

.promo {
  background: rgba(255, 255, 255, 0.2);
  padding: 10px;
  border-radius: 8px;
  text-align: center;
  font-weight: bold;
  margin-top: 20px;
}
</style>
</head>
<body>
  <div class="header">
    <img src="404-logo.png" class="logo" alt="404 Apps">
    <div>
      <div class="title">API SNIFFER PRO</div>
      <div class="subtitle">HTTP/WebSocket Inspector</div>
    </div>
  </div>
  
  <ul class="features">
    <li>Capture & Analyze API Calls</li>
    <li>Export to Postman/Swagger</li>
    <li>Code Generation</li>
    <li>Request Replay</li>
  </ul>
  
  <div class="promo">
    🎉 FREE Until January 1, 2026
  </div>
</body>
</html>
```

---

## Tools for Creating Assets

### Online Tools (Free)
1. **Canva** - https://canva.com
   - Use "Custom Size" option
   - Drag and drop 404 logo
   - Add text and elements

2. **Figma** - https://figma.com
   - Professional design tool
   - Free tier available
   - Export to PNG

3. **Photopea** - https://photopea.com
   - Online Photoshop alternative
   - Free to use
   - No account needed

### Desktop Tools
1. **GIMP** - Free, open source
2. **Photoshop** - Professional
3. **Affinity Designer** - One-time purchase

---

## Screenshot Capture Process

### Method 1: Chrome DevTools
1. Open extension in Chrome DevTools
2. Press F12 to open DevTools
3. Navigate to API Sniffer Pro tab
4. Use Windows Snipping Tool (Win + Shift + S)
5. Capture full window
6. Resize to 1280x800 in image editor

### Method 2: ShareX (Recommended)
1. Download ShareX (free)
2. Set up custom region capture
3. Capture screenshots
4. Auto-resize to 1280x800

### Method 3: Browser Extension
1. Use "Full Page Screen Capture" extension
2. Capture entire DevTools panel
3. Crop and resize

---

## Adding Annotations

### Tools
- **Snagit** - Professional (paid)
- **Greenshot** - Free, open source
- **Paint.NET** - Free
- **Canva** - Online, free

### Annotation Style
- **Arrow Color:** Yellow (#FFC107) or White
- **Text:** White, bold, 16-18px
- **Background:** Semi-transparent dark box
- **Border:** 2px white outline

---

## Asset Checklist

- [ ] Icon 128x128 created
- [ ] Screenshot 1 (Main Interface)
- [ ] Screenshot 2 (Export Features)
- [ ] Screenshot 3 (Code Generation)
- [ ] Screenshot 4 (Filtering)
- [ ] Screenshot 5 (Free Promo)
- [ ] Promotional Tile 440x280
- [ ] Marquee Tile 1400x560 (optional)
- [ ] All assets saved in `assets/` folder
- [ ] All assets optimized (compressed)
- [ ] All assets tested in Chrome Web Store preview

---

## File Organization

```
eazy-api-sniffer-pro/
├── assets/
│   ├── icon-128.png
│   ├── screenshot-1-main-interface.png
│   ├── screenshot-2-export-features.png
│   ├── screenshot-3-code-generation.png
│   ├── screenshot-4-filtering.png
│   ├── screenshot-5-free-promo.png
│   ├── promo-tile-440x280.png
│   ├── marquee-1400x560.png (optional)
│   └── 404-logo.png (source)
```

---

## Quick Start

1. **Extract 404 Logo** from the provided image
2. **Create Icon** using Canva or Figma
3. **Capture Screenshots** from running extension
4. **Add Annotations** using Greenshot or Canva
5. **Create Promotional Tiles** using templates above
6. **Optimize Images** using TinyPNG or similar
7. **Upload to Chrome Web Store**

---

## Tips

- Use consistent branding across all assets
- Keep text readable at small sizes
- Use high-contrast colors
- Show actual product UI in screenshots
- Highlight key features visually
- Include 404 Apps branding subtly
- Optimize file sizes (< 2MB per image)

---

**Need help creating these assets? Use the HTML templates above or online tools like Canva!**
