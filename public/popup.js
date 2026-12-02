// popup.js - usage guide plus feedback and share actions.
// API capture happens in DevTools (see src/devtools/devtools.ts); the popup no longer manages
// domain permissions.

const messageEl = document.getElementById('message');
const feedbackBtn = document.getElementById('feedbackBtn');
const shareBtn = document.getElementById('shareBtn');

document.addEventListener('DOMContentLoaded', () => {
  feedbackBtn.addEventListener('click', handleFeedback);
  shareBtn.addEventListener('click', handleShare);
});

function showMessage(text, type = 'info') {
  messageEl.textContent = text;
  messageEl.className = `message ${type} show`;
  setTimeout(() => {
    messageEl.classList.remove('show');
  }, 5000);
}

async function handleFeedback() {
  try {
    await chrome.runtime.sendMessage({ type: 'OPEN_FEEDBACK' });
    showMessage('Opening feedback form...', 'success');
  } catch (error) {
    console.error('Error opening feedback:', error);
    showMessage('Error opening feedback form', 'error');
  }
}

async function handleShare() {
  try {
    const shareUrl = 'https://404app.in';
    const shareText = 'Check out API Sniffer Pro - A powerful Chrome extension for monitoring and debugging API calls! 🔍';

    const choice = confirm(
      '🚀 Share API Sniffer Pro!\n\n' +
      'Click OK to share on Twitter\n' +
      'Click Cancel to copy the link'
    );

    if (choice) {
      const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
      chrome.tabs.create({ url: tweetUrl });
      showMessage('Opening Twitter...', 'success');
    } else {
      await navigator.clipboard.writeText(shareUrl);
      showMessage('Link copied to clipboard! 📋', 'success');
    }
  } catch (error) {
    console.error('Error sharing:', error);
    showMessage('Error sharing', 'error');
  }
}
