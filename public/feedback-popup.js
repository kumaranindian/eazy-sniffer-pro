// Feedback Popup Script

document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
});

function setupEventListeners() {
  const paidVersionBtn = document.getElementById('paidVersionBtn');
  const shareBtn = document.getElementById('shareBtn');
  const closeBtn = document.getElementById('closeBtn');

  paidVersionBtn.addEventListener('click', handlePaidVersionInterest);
  shareBtn.addEventListener('click', handleShare);
  closeBtn.addEventListener('click', handleClose);
}

async function handlePaidVersionInterest() {
  try {
    // Open paid version interest page
    await chrome.tabs.create({ 
      url: 'https://www.avail404.com/api-sniffer-interest' 
    });
    
    // Mark as shown and close popup
    await chrome.runtime.sendMessage({
      type: 'FEEDBACK_SHOWN',
    });
    
    window.close();
  } catch (error) {
    console.error('Error opening paid version interest:', error);
  }
}

async function handleShare() {
  try {
    // Show share options menu similar to main app
    const shareOptions = [
      { name: 'Email', emoji: '📧', action: 'email' },
      { name: 'WhatsApp', emoji: '💬', action: 'whatsapp' },
      { name: 'LinkedIn', emoji: '💼', action: 'linkedin' },
      { name: 'Twitter', emoji: '🐦', action: 'twitter' }
    ];
    
    // Create a simple menu using confirm dialogs
    const optionText = shareOptions.map((opt, i) => `${i + 1}. ${opt.emoji} ${opt.name}`).join('\n');
    const choice = prompt(
      `Choose how to share API Sniffer Pro:\n\n${optionText}\n\nEnter number (1-4) or cancel:`
    );
    
    const optionIndex = parseInt(choice) - 1;
    if (optionIndex >= 0 && optionIndex < shareOptions.length) {
      const selectedOption = shareOptions[optionIndex];
      await executeShareAction(selectedOption.action);
    }
    
    // Mark as shown and close popup
    await chrome.runtime.sendMessage({
      type: 'FEEDBACK_SHOWN',
    });
    
    window.close();
  } catch (error) {
    console.error('Error sharing:', error);
  }
}

async function executeShareAction(platform) {
  const chromeExtensionUrl = 'https://chromewebstore.google.com/detail/nmjlnpdkejlggndlhalhiegphjlbceni?utm_source=item-share-cb';
  
  switch (platform) {
    case 'email':
      const emailSubject = '🚀 Check out API Sniffer Pro - Ultimate API Debugging Tool!';
      const emailBody = `Hi there!

I wanted to share an amazing Chrome extension I discovered - API Sniffer Pro. It's been a game-changer for my development workflow!

🚀 What is API Sniffer Pro?
API Sniffer Pro is a powerful Chrome extension that helps developers monitor, debug, and analyze API requests effortlessly. Already trusted by 50+ users!

✨ Key Features:
✅ Real-time API monitoring & debugging
✅ Export to multiple formats (Postman, OpenAPI, HAR, Markdown)
✅ Code generation in 5+ languages (cURL, JavaScript, Python, Java, Dart)
✅ Request replay functionality
✅ WebSocket monitoring
✅ Advanced filtering & search capabilities
✅ Full request/response body capture

💡 Why you'll love it:
- Saves hours of debugging time
- Perfect for API documentation
- Great for testing and development
- Clean, intuitive interface
- Currently FREE with all PRO features until June 2026!

Try it out: ${chromeExtensionUrl}

Happy coding!

P.S. If you find it useful, feel free to share it with other developers in your team!`;
      
      window.location.href = `mailto:?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
      break;
      
    case 'whatsapp':
      const whatsappMessage = `🚀 *API Sniffer Pro* - Ultimate Chrome Extension for API Debugging! 

Hey! Just discovered this amazing tool that's been a game-changer for my development work! 💻✨

*What is it?*
API Sniffer Pro helps developers monitor, debug, and analyze API requests effortlessly.

*Key Features:*
✅ Real-time API monitoring
✅ Export to Postman, OpenAPI, HAR
✅ Code generation (5+ languages)
✅ Request replay functionality
✅ WebSocket monitoring
✅ Advanced filtering & search

*Why you'll love it:*
- Saves hours of debugging time
- Perfect for API documentation
- Clean, intuitive interface
- Currently FREE until June 2026!

Check it out: ${chromeExtensionUrl}

#APIDebugging #ChromeExtension #WebDev`;
      
      chrome.tabs.create({
        url: `https://wa.me/?text=${encodeURIComponent(whatsappMessage)}`
      });
      break;
      
    case 'linkedin':
      chrome.tabs.create({
        url: 'https://www.linkedin.com/feed/'
      });
      // Copy LinkedIn content to clipboard for manual pasting
      const linkedinContent = `🚀 Excited to share API Sniffer Pro - a powerful Chrome extension that's revolutionizing how developers debug APIs!

As developers, we've all been there - spending hours trying to understand API calls, debugging request/response issues, or manually creating documentation. API Sniffer Pro solves all of this effortlessly.

🔥 Key Features:
✅ Real-time API monitoring & debugging
✅ Export to Postman, OpenAPI, HAR, Markdown
✅ Code generation in 5+ languages (cURL, JavaScript, Python, Java, Dart)
✅ Request replay functionality
✅ WebSocket monitoring
✅ Advanced filtering & search

This tool has significantly improved my development workflow, and I believe it can do the same for fellow developers in my network.

Check it out: ${chromeExtensionUrl}

#APIDebugging #WebDevelopment #ChromeExtension #DeveloperTools #Productivity #SoftwareDevelopment`;
      
      await navigator.clipboard.writeText(linkedinContent);
      alert('LinkedIn content copied to clipboard! 📋\nPaste it into your LinkedIn post.');
      break;
      
    case 'twitter':
      const twitterContent = `🚀 Just discovered API Sniffer Pro - the ultimate Chrome extension for debugging APIs! 

Monitor, export & replay requests like a pro. Game-changer for developers! 💻✨

Perfect for:
✅ API debugging & monitoring
✅ Request/response analysis  
✅ Code generation in 5+ languages
✅ Export to Postman, OpenAPI, HAR

#APIDebugging #ChromeExtension #WebDev #Developer

${chromeExtensionUrl}`;
      
      chrome.tabs.create({
        url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(twitterContent)}`
      });
      break;
  }
}

async function handleClose() {
  try {
    // Mark as dismissed for today
    await chrome.runtime.sendMessage({
      type: 'FEEDBACK_DISMISSED',
    });
    
    window.close();
  } catch (error) {
    console.error('Error closing popup:', error);
    window.close();
  }
}
