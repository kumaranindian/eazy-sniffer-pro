# Test API Call for Debugging

## Quick Test in Browser Console

After reloading the extension and refreshing the page, paste this code in the browser console to test if the API interceptor is working:

```javascript
// Test 1: Simple fetch call
console.log('🧪 Testing API Sniffer Pro with a simple fetch call...');

fetch('https://jsonplaceholder.typicode.com/posts/1')
  .then(response => response.json())
  .then(data => {
    console.log('🧪 Test API call completed:', data);
  })
  .catch(error => {
    console.error('🧪 Test API call failed:', error);
  });
```

## What You Should See

### 1. After Extension Reload + Page Refresh:
```
🔌 API Sniffer Pro: Content script loaded and running
📅 Document still loading, waiting for DOMContentLoaded...
📅 Document ready state changed to: interactive
📅 Document ready, attempting injection...
🚀 Starting main world script injection...
🎯 Injection target: HEAD
✅ Main world script injected successfully
⚠️ Script already injected, skipping... (for subsequent attempts)
```

### 2. Main World Script Execution:
```
🔌 API Sniffer Pro: Main world interceptor injected
🔧 Main world - window.fetch exists: true
🔧 Main world - XMLHttpRequest exists: true
🔧 Main world - Current URL: [your-url]
✅ Fetch interceptor installed
✅ Custom event dispatch test successful
```

### 3. Test Event Communication:
```
✅ Test event received from main world: test
```

### 4. When Running the Test Fetch:
```
🚨 FETCH INTERCEPTED! Args: 1
🚨 First arg type: string
🚨 First arg value: https://jsonplaceholder.typicode.com/posts/1
🔍 Intercepted fetch to: https://jsonplaceholder.typicode.com/posts/1
🔄 Calling original fetch with args: [...]
✅ Fetch response received: {url: "...", status: 200, ...}
🔍 Starting response body processing...
🔍 Response type check: cors
🔍 Cloning response for body reading...
📄 Response content-type: application/json; charset=utf-8
🔍 Reading response as text...
📝 Response text length: [number]
📝 Response text preview: {"userId": 1, "id": 1, "title": "sunt aut facere..."
🔍 Attempting to parse as JSON...
✅ Successfully parsed as JSON: object
✅ JSON keys: ["userId", "id", "title", "body"]
📦 Final captured request data: {...}
🚀 Dispatching custom event to content script...
📡 sendToContentScript called with: {...}
✅ Custom event dispatched successfully
📨 Content script received custom event!
📨 Received API call from main world: {...}
🚀 Sending to background script...
✅ chrome.runtime.sendMessage called successfully
```

### 5. Background Script Processing:
```
📨 Background received message: API_CALL from tab: [tab-id]
📨 Processing API_CALL message: {...}
➕ Adding new API call entry for: https://jsonplaceholder.typicode.com/posts/1
📡 Notifying DevTools...
✅ API_CALL processed successfully
```

## Troubleshooting

### If you don't see main world logs:
- The script injection might be blocked by CSP (Content Security Policy)
- Try a different website for testing

### If you don't see "FETCH INTERCEPTED":
- The website might be using XMLHttpRequest instead of fetch
- Try the test fetch call above

### If you don't see the test event:
- There might be a communication issue between main world and content script

## Alternative Test

If the above doesn't work, try this XMLHttpRequest test:

```javascript
console.log('🧪 Testing with XMLHttpRequest...');

const xhr = new XMLHttpRequest();
xhr.open('GET', 'https://jsonplaceholder.typicode.com/posts/1');
xhr.onload = function() {
  console.log('🧪 XHR test completed:', this.responseText);
};
xhr.send();
```

Note: Currently only fetch is intercepted, but this helps identify if the site uses XHR instead.
