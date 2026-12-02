# API Sniffer Pro - Debugging Guide

## 🔍 How to Debug Response Body Capture Issues

I've added comprehensive debugging logs throughout the extension. Follow these steps to identify what's happening:

### Step 1: Open Browser Console
1. **Right-click** on the webpage where you're testing API calls
2. Select **"Inspect"** or **"Inspect Element"**
3. Go to the **"Console"** tab
4. **Clear the console** (click the clear button or press Ctrl+L)

### Step 2: Reload the Extension
1. Go to `chrome://extensions/`
2. Find **"API Sniffer Pro"**
3. Click the **"Reload"** button
4. Go back to your test webpage and **refresh the page**

### Step 3: Check Console Logs

Look for these specific log messages in the console:

#### ✅ **Content Script Loading**
```
🔌 API Sniffer Pro: Content script loaded and running
📄 Current URL: [your-website-url]
🔧 Document ready state: [loading/interactive/complete]
🚀 Starting main world script injection...
✅ Main world script injected
🔧 Setting up event listener for apiSnifferCapture...
✅ Event listener set up successfully
```

#### ✅ **Main World Interceptor**
```
🔌 API Sniffer Pro: Main world interceptor injected
🔧 Main world - window.fetch exists: true
🔧 Main world - XMLHttpRequest exists: true
🔧 Main world - Storing original fetch: function
🔧 Main world - Original fetch stored: function
✅ Fetch interceptor installed
```

#### ✅ **Fetch Interception** (when API calls are made)
```
🚨 FETCH INTERCEPTED! Args: [number]
🚨 First arg type: string
🚨 First arg value: [API URL]
🔍 Intercepted fetch to: [API URL]
🔄 Calling original fetch with args: [...]
```

#### ✅ **Response Processing**
```
✅ Fetch response received: {url: "...", status: 200, statusText: "OK", type: "cors", bodyUsed: false, ok: true}
🔍 Starting response body processing...
🔍 Response type check: cors
🔍 Cloning response for body reading...
🔍 Response cloned successfully
📄 Response content-type: application/json
🔍 Reading response as text...
📝 Response text length: [number]
📝 Response text preview (first 100 chars): [response preview]
🔍 Attempting to parse as JSON...
✅ Successfully parsed as JSON: object
✅ JSON keys: [array of keys]
```

#### ✅ **Event Communication**
```
📦 Final captured request data: {url: "...", method: "GET", status: 200, hasResponseBody: true, responseBodyType: "object", responseBodyLength: [number]}
🚀 Dispatching custom event to content script...
🚀 About to call sendToContentScript...
📡 sendToContentScript called with: {url: "...", hasResponseBody: true, responseBodyType: "object"}
📡 Custom event created: CustomEvent
✅ Custom event dispatched successfully
✅ sendToContentScript called
```

#### ✅ **Content Script Reception**
```
📨 Content script received custom event!
📨 Received API call from main world: {url: "...", method: "GET", status: 200, hasResponseBody: true, responseBodyType: "object"}
🚀 Sending to background script...
✅ chrome.runtime.sendMessage called successfully
✅ Background response: {success: true}
```

#### ✅ **Background Script Processing**
```
📨 Background received message: API_CALL from tab: [tab-id]
📨 Processing API_CALL message: {url: "...", method: "GET", status: 200, hasResponseBody: true, responseBodyType: "object"}
🔧 Tab ID: [tab-id]
🔧 Current logs count for tab: [number]
➕ Adding new API call entry for: [API URL]
🔧 Updated logs count for tab: [number]
📡 Notifying DevTools...
✅ API_CALL processed successfully
```

### Step 4: Identify Issues

#### 🚫 **Issue 1: Content Script Not Loading**
If you don't see the content script loading messages:
- Check if the extension has permissions for the website
- Try reloading the extension and refreshing the page
- Check if the website blocks content scripts

#### 🚫 **Issue 2: Fetch Not Being Intercepted**
If you don't see "FETCH INTERCEPTED!" messages:
- The website might be using XMLHttpRequest instead of fetch
- The API calls might be made from a different frame/iframe
- Check if the website overrides fetch after our interceptor

#### 🚫 **Issue 3: Response Body Not Captured**
If you see "Response body already consumed" or "Opaque response":
- CORS issues prevent reading the response body
- The response might be consumed by another interceptor
- The response type might be 'opaque' due to no-cors requests

#### 🚫 **Issue 4: Events Not Reaching Content Script**
If main world dispatches events but content script doesn't receive them:
- There might be a security policy blocking custom events
- The content script might not be in the same document context

#### 🚫 **Issue 5: Background Script Not Receiving Messages**
If content script sends but background doesn't receive:
- Extension context might be invalidated
- Check for chrome.runtime.lastError messages

### Step 5: Test with a Simple API

Try testing with a simple API call in the browser console:

```javascript
fetch('https://jsonplaceholder.typicode.com/posts/1')
  .then(response => response.json())
  .then(data => console.log('Test API response:', data));
```

This should trigger all the debug logs if the interceptor is working.

### Step 6: Report Findings

When reporting issues, please include:
1. **All console log messages** (copy the entire console output)
2. **The website URL** you're testing on
3. **The specific API calls** being made
4. **Browser version** and **extension version**
5. **Any error messages** in red

## 🔧 Quick Fixes to Try

1. **Reload Extension**: Go to chrome://extensions/ and reload the extension
2. **Refresh Page**: Refresh the webpage after reloading the extension
3. **Check Permissions**: Ensure the extension has access to the website
4. **Try Different Website**: Test on a different website to isolate the issue
5. **Check DevTools**: Open the API Sniffer Pro DevTools panel to see if data appears there

## 📞 Need Help?

If you're still having issues after following this guide, please share:
- The complete console log output
- The website you're testing on
- What specific API calls you expect to see

This will help identify exactly where the issue is occurring in the capture pipeline.
