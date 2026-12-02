import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Download,
  Trash2,
  Code,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  X,
  Crown,
  Bug,
  Heart,
} from 'lucide-react';
import { BugReportModal } from './components/export/BugReportModal';
import { DonationModal } from '../donations';
import { ApiCall } from '../types/apiTypes';
import { FormatUtils } from '../utils/format';
import { ExportUtils } from '../utils/export';
import { CodeGenerator } from '../utils/codeGenerator';
import { LicenseManager } from '../utils/licenseManager';
import { FeatureLimits, PRICING_PAGE_URL, FREE_PRO_UNTIL, isFreeProPromoActive } from '../types/licenseTypes';
import { PaywallModal } from './components/PaywallModal';
import { LicenseModal } from './components/LicenseModal';
import { ProBadge } from './components/ProBadge';
import { RequestReplay } from '../utils/requestReplay';
import { FeedbackManager } from '../utils/feedbackManager';
import { redactApiCall } from '../exporter/redactionUtils';
import { CaptureStore, findCaptureStore, STORE_READY_EVENT } from './captureStore';
import { isConsoleCaptureEnabled, setConsoleCaptureEnabled } from './consoleCapture';
import { PerformanceView } from './components/perf/PerformanceView';
import { SessionsView } from './components/sessions/SessionsView';
import { SavedSession } from '../sessions/sessionTypes';
import { buildHtmlReport } from '../analysis/report';
import { classifyDuration, DEFAULT_PERF_SETTINGS, loadPerfSettings, PerfSettings, savePerfSettings } from '../analysis/perfSettings';

/** Keeps the newest `max` calls (the plan limit is a rolling window, not "first N"). */
const keepNewest = (calls: ApiCall[], max: number): ApiCall[] =>
  Number.isFinite(max) && calls.length > max ? calls.slice(calls.length - max) : calls;

/** fetch / xhr / websocket / eventsource / other, used by the type filter and grouping. */
const getRequestType = (call: ApiCall): string => call.resourceType ?? 'xhr';

const TIMING_PHASES: Array<{ key: keyof NonNullable<ApiCall['timings']>; label: string; color: string }> = [
  { key: 'blocked', label: 'Queued / stalled', color: 'bg-gray-400' },
  { key: 'dns', label: 'DNS lookup', color: 'bg-teal-500' },
  { key: 'connect', label: 'Initial connection', color: 'bg-orange-400' },
  { key: 'ssl', label: '  of which SSL/TLS', color: 'bg-purple-400' },
  { key: 'send', label: 'Request sent', color: 'bg-gray-500' },
  { key: 'wait', label: 'Waiting for server (TTFB)', color: 'bg-green-500' },
  { key: 'receive', label: 'Content download', color: 'bg-blue-500' },
];

const CHROME_EXTENSION_URL =
  'https://chromewebstore.google.com/detail/nmjlnpdkejlggndlhalhiegphjlbceni?utm_source=item-share-cb';
const PAID_VERSION_INTEREST_URL = 'https://www.avail404.com/api-sniffer-interest';

const App: React.FC = () => {
  const [apiCalls, setApiCalls] = useState<ApiCall[]>([]);
  const [selectedCall, setSelectedCall] = useState<ApiCall | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [methodFilter, setMethodFilter] = useState<string[]>([]);
  const [typeFilter, setTypeFilter] = useState<string[]>([]); // fetch, xhr
  const [activeTab, setActiveTab] = useState<'request' | 'response' | 'headers' | 'timing' | 'raw'>('response');
  const [codeLanguage, setCodeLanguage] = useState<'curl' | 'javascript' | 'axios' | 'python' | 'java' | 'dart' | 'nextjs'>('curl');
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [showReplayModal, setShowReplayModal] = useState(false);
  const [replayUrl, setReplayUrl] = useState('');
  const [replayMethod, setReplayMethod] = useState('GET');
  const [replayHeaders, setReplayHeaders] = useState<string>('{}');
  const [replayBody, setReplayBody] = useState<string>('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [redactExports, setRedactExports] = useState(true);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [groupByDomain, setGroupByDomain] = useState(false);
  const [groupByType, setGroupByType] = useState(false);
  const [sortField, setSortField] = useState<'timestamp' | 'duration' | 'status' | 'url'>('timestamp');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // License state
  const [featureLimits, setFeatureLimits] = useState<FeatureLimits | null>(null);
  const [showPaywall, setShowPaywall] = useState(false);
  const [showLicenseModal, setShowLicenseModal] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState('');
  const [isProUser, setIsProUser] = useState(false);
  
  // Replay state
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayResult, setReplayResult] = useState<any>(null);
  
  // Capture store (owned by the DevTools page, see captureStore.ts)
  const storeRef = useRef<CaptureStore | null>(null);
  const [storeConnected, setStoreConnected] = useState(false);
  const maxLogsRef = useRef<number>(Infinity);
  const [totalCaptured, setTotalCaptured] = useState(0);
  const [showFeedbackBanner, setShowFeedbackBanner] = useState(false);
  const [consoleCaptureOn, setConsoleCaptureOn] = useState(false);
  const [mainView, setMainView] = useState<'requests' | 'performance' | 'sessions'>('requests');
  /** A saved session shown instead of the live capture. */
  const [viewedSession, setViewedSession] = useState<SavedSession | null>(null);
  const [perfSettings, setPerfSettings] = useState<PerfSettings>(DEFAULT_PERF_SETTINGS);
  /** Set when the user jumps from an endpoint or issue to its calls. */
  const [idFilter, setIdFilter] = useState<{ label: string; ids: Set<string> } | null>(null);

  // Report Modal
  const [showBugReportModal, setShowBugReportModal] = useState(false);
  
  // Donation Modal
  const [showDonationModal, setShowDonationModal] = useState(false);

  // Get current tab ID
  const tabId = chrome.devtools.inspectedWindow.tabId;

  const [showShareMenu, setShowShareMenu] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareModalPlatform, setShareModalPlatform] = useState<'twitter' | 'linkedin' | 'email' | 'whatsapp'>('twitter');
  const [shareContent, setShareContent] = useState('');
  const [copied, setCopied] = useState(false);

  const handleShareClick = () => {
    setShowShareMenu(!showShareMenu);
  };

  const getShareContent = (platform: 'twitter' | 'linkedin' | 'email' | 'whatsapp') => {
    const url = CHROME_EXTENSION_URL;
    
    switch (platform) {
      case 'twitter':
        return `🚀 Just discovered API Sniffer Pro - the ultimate Chrome extension for debugging APIs! 

Monitor, export & replay requests like a pro. Game-changer for developers! 💻✨

Perfect for:
✅ API debugging & monitoring
✅ Request/response analysis  
✅ Code generation in 5+ languages
✅ Export to Postman, OpenAPI, HAR

#APIDebugging #ChromeExtension #WebDev #Developer

${url}`;
      
      case 'linkedin':
        return `🚀 Excited to share API Sniffer Pro - a powerful Chrome extension that's revolutionizing how developers debug APIs!

As developers, we've all been there - spending hours trying to understand API calls, debugging request/response issues, or manually creating documentation. API Sniffer Pro solves all of this effortlessly.

🔥 Key Features:
✅ Real-time API monitoring & debugging
✅ Export to Postman, OpenAPI, HAR, Markdown
✅ Code generation in 5+ languages (cURL, JavaScript, Python, Java, Dart)
✅ Request replay functionality
✅ WebSocket monitoring
✅ Advanced filtering & search

This tool has significantly improved my development workflow, and I believe it can do the same for fellow developers in my network.

Check it out: ${url}

#APIDebugging #WebDevelopment #ChromeExtension #DeveloperTools #Productivity #SoftwareDevelopment`;
      
      case 'email':
        return {
          subject: '🚀 Check out API Sniffer Pro - Ultimate API Debugging Tool!',
          body: `Hi there!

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

Try it out: ${url}

Happy coding!

P.S. If you find it useful, feel free to share it with other developers in your team!`
        };
      
      case 'whatsapp':
        return `🚀 *API Sniffer Pro* - Ultimate Chrome Extension for API Debugging! 

Hey! Just discovered this amazing tool that's been a game-changer for my development work! 💻✨

👥 *Trusted by 50+ users worldwide!*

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

Check it out: ${url}

#APIDebugging #ChromeExtension #WebDev`;
      
      default:
        return '';
    }
  };

  const shareOnPlatform = (platform: 'twitter' | 'linkedin' | 'whatsapp' | 'email') => {
    if (platform === 'email') {
      const emailContent = getShareContent('email') as { subject: string; body: string };
      const mailtoUrl = `mailto:?subject=${encodeURIComponent(emailContent.subject)}&body=${encodeURIComponent(emailContent.body)}`;
      
      // Try to open default email client
      window.location.href = mailtoUrl;
      
      // Also show modal as fallback
      setShareModalPlatform('email');
      setShareContent(emailContent.body);
      setShowShareModal(true);
      setShowShareMenu(false);
      return;
    }

    // For Twitter, LinkedIn, and WhatsApp, show preview modal
    setShareModalPlatform(platform);
    setShareContent(getShareContent(platform) as string);
    setShowShareModal(true);
    setShowShareMenu(false);
  };

  const copyToClipboard = async (text?: string) => {
    try {
      const textToCopy = text || shareContent;
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const navigateToShare = () => {
    if (shareModalPlatform === 'twitter') {
      chrome.tabs.create({
        url: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareContent)}`
      });
    } else if (shareModalPlatform === 'linkedin') {
      // LinkedIn doesn't support pre-populating text via URL parameters anymore
      // Open LinkedIn and let user paste the content manually
      chrome.tabs.create({
        url: 'https://www.linkedin.com/feed/'
      });
    } else if (shareModalPlatform === 'whatsapp') {
      chrome.tabs.create({
        url: `https://wa.me/?text=${encodeURIComponent(shareContent)}`
      });
    }
    
    setShowShareModal(false);
  };

  // Connect to the capture store kept by the DevTools page
  useEffect(() => {
    let unsubscribe: (() => void) | undefined;
    let cancelled = false;
    let retryTimer: number | undefined;
    let attempts = 0;

    const connect = async () => {
      if (unsubscribe || cancelled) return;
      const store = findCaptureStore();
      if (!store) {
        // The DevTools page may still be starting; it also pushes the store on panel.onShown.
        if (attempts++ < 25) retryTimer = window.setTimeout(connect, 200);
        return;
      }
      const limits = await LicenseManager.getFeatureLimits();
      if (cancelled || unsubscribe) return;
      maxLogsRef.current = limits.maxApiLogs;
      storeRef.current = store;

      // Read and subscribe in the same tick so no call is missed in between.
      const existing = store.getCalls();
      setApiCalls(keepNewest(existing, maxLogsRef.current));
      setTotalCaptured(existing.length);
      unsubscribe = store.subscribe((event) => {
        if (event.type === 'cleared') {
          setApiCalls([]);
          setTotalCaptured(0);
          setSelectedCall(null);
          return;
        }
        // Plan limit is a rolling window: the newest calls stay visible.
        setApiCalls((prev) => keepNewest([...prev, event.call], maxLogsRef.current));
        setTotalCaptured((n) => n + 1);
        trackForFeedback();
      });
      setStoreConnected(true);
    };

    connect();
    window.addEventListener(STORE_READY_EVENT, connect);
    return () => {
      cancelled = true;
      window.clearTimeout(retryTimer);
      window.removeEventListener(STORE_READY_EVENT, connect);
      unsubscribe?.();
    };
  }, []);

  // Load license information and settings
  useEffect(() => {
    loadLicenseInfo();
    isConsoleCaptureEnabled().then(setConsoleCaptureOn);
  }, []);

  const loadLicenseInfo = async () => {
    const limits = await LicenseManager.getFeatureLimits();
    setFeatureLimits(limits);
    maxLogsRef.current = limits.maxApiLogs;

    const isValid = await LicenseManager.isLicenseValid();
    setIsProUser(isValid);
  };

  const handleConsoleCaptureToggle = async (enabled: boolean) => {
    setConsoleCaptureOn(enabled);
    await setConsoleCaptureEnabled(enabled);
  };

  // Check feature access
  const checkFeature = async (feature: keyof FeatureLimits, featureName: string): Promise<boolean> => {
    const hasAccess = await LicenseManager.hasFeature(feature);
    if (!hasAccess) {
      setPaywallFeature(featureName);
      setShowPaywall(true);
      return false;
    }
    return true;
  };

  // Feedback prompt: an in-panel banner once per day after enough captured requests
  // (previously a popup window that stole focus in the middle of a test).
  const trackForFeedback = () => {
    FeedbackManager.incrementRequestCount()
      .then(async (due) => {
        if (!due) return;
        await FeedbackManager.markFeedbackShown();
        setShowFeedbackBanner(true);
      })
      .catch(() => {
        // best-effort
      });
  };

  useEffect(() => {
    loadPerfSettings().then(setPerfSettings);
  }, []);

  const handlePerfSettingsChange = (settings: PerfSettings) => {
    setPerfSettings(settings);
    savePerfSettings(settings).catch(() => {
      // best-effort; the new thresholds still apply for this session
    });
  };

  const durationTone = (ms: number) => {
    const speed = classifyDuration(ms, perfSettings);
    return speed === 'critical' ? 'text-red-600 font-semibold' : speed === 'slow' ? 'text-orange-600 font-semibold' : 'text-gray-500';
  };

  /** The calls the Requests and Performance views show: a saved session if one is open, else the live capture. */
  const displayCalls = viewedSession ? viewedSession.calls : apiCalls;
  const livePageUrl = apiCalls.length ? apiCalls[apiCalls.length - 1].pageUrl : undefined;

  const openSession = (session: SavedSession) => {
    setViewedSession(session);
    setSelectedCall(null);
    setIdFilter(null);
    setMainView('performance');
  };

  const backToLive = () => {
    setViewedSession(null);
    setSelectedCall(null);
    setIdFilter(null);
  };

  const handleDownloadReport = () => {
    const source = viewedSession ? viewedSession.name : 'Live capture';
    const filtered = searchFilteredCalls.length !== displayCalls.length;
    const html = buildHtmlReport({
      title: `API performance report: ${source}`,
      calls: searchFilteredCalls,
      settings: perfSettings,
      sourceLabel: filtered ? `${source} (filtered: ${searchFilteredCalls.length} of ${displayCalls.length} calls)` : source,
      pageUrl: viewedSession ? viewedSession.pageUrl : livePageUrl,
      extensionVersion: chrome.runtime.getManifest().version,
    });
    ExportUtils.downloadFile(html, `api-performance-${new Date().toISOString().slice(0, 10)}.html`, 'text/html');
  };

  // Search, method and type filters (shared by the Requests list and the Performance view)
  const searchFilteredCalls = useMemo(() => {
    let filtered = displayCalls;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(
        (call) =>
          call.url.toLowerCase().includes(searchTerm.toLowerCase()) ||
          call.method.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Method filter
    if (methodFilter.length > 0) {
      filtered = filtered.filter((call) => methodFilter.includes(call.method));
    }

    // Type filter (fetch/xhr)
    if (typeFilter.length > 0) {
      filtered = filtered.filter((call) => {
        const requestType = getRequestType(call);
        return typeFilter.includes(requestType);
      });
    }

    return filtered;
  }, [displayCalls, searchTerm, methodFilter, typeFilter]);

  // Requests list: the above, narrowed to an endpoint/issue if one was picked, then sorted
  const filteredCalls = useMemo(() => {
    const narrowed = idFilter ? searchFilteredCalls.filter((call) => idFilter.ids.has(call.id)) : searchFilteredCalls;
    return FormatUtils.sortApiCalls(narrowed, sortField, sortOrder);
  }, [searchFilteredCalls, idFilter, sortField, sortOrder]);

  const showCallsInList = (label: string, callIds: string[]) => {
    setIdFilter({ label, ids: new Set(callIds) });
    setSelectedCall(null);
    setMainView('requests');
  };

  const openCallInList = (call: ApiCall) => {
    setSelectedCall(call);
    setMainView('requests');
  };

  // Group by domain and/or type
  const groupedCalls = useMemo(() => {
    if (groupByDomain && groupByType) {
      // Hierarchical grouping: Domain -> Type
      const grouped: Record<string, Record<string, ApiCall[]>> = {};
      const domainGroups = FormatUtils.groupByDomain(filteredCalls);
      
      Object.entries(domainGroups).forEach(([domain, calls]) => {
        grouped[domain] = {};
        calls.forEach((call) => {
          const requestType = getRequestType(call);
          if (!grouped[domain][requestType]) {
            grouped[domain][requestType] = [];
          }
          grouped[domain][requestType].push(call);
        });
      });
      
      return grouped;
    } else if (groupByDomain) {
      return { single: FormatUtils.groupByDomain(filteredCalls) };
    } else if (groupByType) {
      // Group by fetch/xhr type
      const grouped: Record<string, ApiCall[]> = {};
      filteredCalls.forEach((call) => {
        const requestType = getRequestType(call);
        if (!grouped[requestType]) {
          grouped[requestType] = [];
        }
        grouped[requestType].push(call);
      });
      return { single: grouped };
    }
    return { single: { all: filteredCalls } };
  }, [filteredCalls, groupByDomain, groupByType]);

  /** Calls for the Export menu: the current filter, with credentials removed unless the user opted out. */
  const callsForExport = () => (redactExports ? filteredCalls.map((call) => redactApiCall(call)) : filteredCalls);

  const handleClearLogs = () => {
    // The store notifies every subscriber with 'cleared', which also resets this panel.
    storeRef.current?.clear();
    setApiCalls([]);
    setSelectedCall(null);
    setIdFilter(null);
  };

  const renderTiming = (call: ApiCall) => {
    const t = call.timings;
    const total = call.duration;
    const row = (label: string, value: React.ReactNode) => (
      <tr key={label}>
        <td className="p-2 border text-xs text-gray-600 w-48">{label}</td>
        <td className="p-2 border font-mono text-xs">{value}</td>
      </tr>
    );
    const bytes = (n?: number) => (n == null || n < 0 ? 'n/a' : FormatUtils.formatBytes(n));

    return (
      <div>
        {t ? (
          <div className="mb-6">
            <div className="text-xs font-semibold text-gray-500 mb-2">
              Timing breakdown (total {FormatUtils.formatDuration(total)})
            </div>
            <div className="space-y-1">
              {TIMING_PHASES.map(({ key, label, color }) => {
                const value = t[key];
                const applies = value >= 0;
                const width = applies && total > 0 ? Math.max(0.5, (value / total) * 100) : 0;
                return (
                  <div key={key} className="flex items-center gap-2 text-xs">
                    <span className="w-48 text-gray-600 whitespace-pre">{label}</span>
                    <div className="flex-1 h-3 bg-gray-100 rounded">
                      {applies && <div className={`h-3 rounded ${color}`} style={{ width: `${Math.min(100, width)}%` }} />}
                    </div>
                    <span className="w-20 text-right font-mono">
                      {applies ? FormatUtils.formatDuration(value) : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="text-xs text-gray-400 mt-2">
              "—" means the phase did not happen (for example, an existing connection was reused).
            </div>
          </div>
        ) : (
          <div className="text-gray-500 text-sm mb-6">No timing data for this request.</div>
        )}
        <div className="text-xs font-semibold text-gray-500 mb-2">Details</div>
        <table className="w-full text-sm border">
          <tbody>
            {row('Type', call.resourceType ?? 'n/a')}
            {row('Protocol', call.httpVersion ?? 'n/a')}
            {row('Response size', bytes(call.size))}
            {row('Transferred', call.fromCache ? 'served from cache' : bytes(call.transferSize))}
            {row('Content type', call.mimeType ?? 'n/a')}
            {row('Server IP', call.serverIPAddress ?? 'n/a')}
            {row('Initiator', <span className="break-all">{call.initiator ?? 'n/a'}</span>)}
            {row('Page', <span className="break-all">{call.pageUrl ?? 'n/a'}</span>)}
          </tbody>
        </table>
      </div>
    );
  };

  const handleMethodFilterToggle = (method: string) => {
    setMethodFilter((prev) =>
      prev.includes(method) ? prev.filter((m) => m !== method) : [...prev, method]
    );
  };

  const handleTypeFilterToggle = (type: string) => {
    setTypeFilter((prev) =>
      prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]
    );
  };

  const toggleRowExpansion = (id: string) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };


  const renderJsonViewer = (data: any, showCopyButton: boolean = true) => {
    if (data === null || data === undefined) {
      return <div className="text-gray-500 p-4">No data</div>;
    }
    
    // Handle empty string
    if (data === '') {
      return <div className="text-gray-500 p-4">Empty response</div>;
    }
    
    try {
      const formatted = FormatUtils.prettyPrintJson(data);
      const dataString = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
      
      return (
        <div className="relative">
          {showCopyButton && (
            <button
              onClick={() => copyToClipboard(dataString)}
              className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 bg-white rounded shadow-sm border z-10"
              title="Copy response body"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          )}
          <pre className="json-viewer text-xs overflow-auto p-4 bg-gray-50 rounded max-h-96">
            {formatted}
          </pre>
        </div>
      );
    } catch (error) {
      const rawData = String(data);
      return (
        <div className="relative">
          {showCopyButton && (
            <button
              onClick={() => copyToClipboard(rawData)}
              className="absolute top-2 right-2 p-1 text-gray-400 hover:text-gray-600 bg-white rounded shadow-sm border z-10"
              title="Copy response body"
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          )}
          <div className="p-4 bg-gray-50 rounded">
            <div className="text-gray-500 text-sm mb-2">Unable to parse as JSON</div>
            <pre className="text-xs text-gray-700 whitespace-pre-wrap break-words max-h-96 overflow-auto">
              {rawData}
            </pre>
          </div>
        </div>
      );
    }
  };

  const renderCallDetails = (call: ApiCall) => {
    return (
      <div className="flex-1 overflow-auto bg-white border-l">
        <div className="sticky top-0 bg-white border-b z-10">
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 text-xs font-semibold rounded border ${FormatUtils.getMethodColor(call.method)}`}>
                {call.method}
              </span>
              <span className={`px-2 py-1 text-xs font-semibold rounded border ${FormatUtils.getStatusColor(call.status)}`}>
                {call.status}
              </span>
              <span className={`text-sm ${durationTone(call.duration)}`}>{FormatUtils.formatDuration(call.duration)}</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const canReplay = await checkFeature('canReplayRequests', 'Request Replay');
                  if (!canReplay) return;
                  
                  // open modify & replay modal prefilled with current call
                  setReplayUrl(call.url);
                  setReplayMethod(call.method);
                  setReplayHeaders(JSON.stringify(call.requestHeaders || {}, null, 2));
                  setReplayBody(typeof call.requestBody === 'string' ? call.requestBody : (call.requestBody ? JSON.stringify(call.requestBody, null, 2) : ''));
                  setShowReplayModal(true);
                }}
                className="px-3 py-1 text-sm bg-purple-500 text-white rounded hover:bg-purple-600 flex items-center gap-1 disabled:opacity-50"
                disabled={isReplaying}
              >
                {isReplaying ? (
                  <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <ChevronRight size={14} />
                )}
                {isReplaying ? 'Replaying...' : 'Replay'}
                {!isProUser && <ProBadge size="sm" showText={false} />}
              </button>
              <button
                onClick={async () => {
                  const canGenerate = await checkFeature('canGenerateCode', 'Code Generation');
                  if (canGenerate) setShowCodeModal(true);
                }}
                className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-1"
              >
                <Code size={14} />
                Code
                {!isProUser && <ProBadge size="sm" showText={false} />}
              </button>
              <button
                onClick={() => copyToClipboard(call.url)}
                className="px-3 py-1 text-sm bg-gray-500 text-white rounded hover:bg-gray-600 flex items-center gap-1"
              >
                {copied ? <Check size={14} /> : <Copy size={14} />}
                Copy URL
              </button>
            </div>
          </div>
          <div className="flex border-b">
            {(['request', 'response', 'headers', 'timing', 'raw'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-2 text-sm font-medium capitalize ${
                  activeTab === tab
                    ? 'border-b-2 border-blue-500 text-blue-600'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4">
          <div className="mb-4">
            <div className="text-xs font-semibold text-gray-500 mb-1">URL</div>
            <div className="text-sm font-mono bg-gray-50 p-2 rounded break-all">{call.url}</div>
          </div>

          {activeTab === 'request' && (
            <div>
              <div className="mb-4">
                <div className="text-xs font-semibold text-gray-500 mb-2">Query Parameters</div>
                {Object.keys(call.queryParams).length > 0 ? (
                  <table className="w-full text-sm border">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left p-2 border">Key</th>
                        <th className="text-left p-2 border">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(call.queryParams).map(([key, value]) => (
                        <tr key={key}>
                          <td className="p-2 border font-mono text-xs">{key}</td>
                          <td className="p-2 border font-mono text-xs">{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-gray-500 text-sm">No query parameters</div>
                )}
              </div>
              <div>
                <div className="text-xs font-semibold text-gray-500 mb-2">Request Body</div>
                {renderJsonViewer(call.requestBody)}
              </div>
            </div>
          )}

          {activeTab === 'response' && (
            <div>
              {/* Replay Result */}
              {replayResult && (
                <div className="mb-4 p-3 bg-purple-50 border border-purple-200 rounded">
                  <div className="flex items-center gap-2 mb-2">
                    <ChevronRight className="w-4 h-4 text-purple-600" />
                    <span className="text-sm font-semibold text-purple-900">Replay Result</span>
                    <button
                      onClick={() => setReplayResult(null)}
                      className="ml-auto text-purple-600 hover:text-purple-800"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  {replayResult.success ? (
                    <div>
                      <div className="text-xs text-gray-700 mb-2">
                        <strong>Status:</strong> {replayResult.status} {replayResult.statusText}
                        {typeof replayResult.duration === 'number' && (
                          <span className="ml-3">
                            <strong>Time:</strong> {FormatUtils.formatDuration(replayResult.duration)}
                          </span>
                        )}
                        <span className="ml-3 text-gray-500">Sent from the page, with its cookies.</span>
                      </div>
                      <div className="text-xs font-semibold text-gray-500 mb-1">Response:</div>
                      {renderJsonViewer(replayResult.response)}
                    </div>
                  ) : (
                    <div className="text-sm text-red-600">
                      <strong>Error:</strong> {replayResult.error}
                    </div>
                  )}
                </div>
              )}
              
              {call.type === 'websocket' && (
                <div className="mb-4">
                  <div className="text-xs font-semibold text-gray-500 mb-2">
                    WebSocket messages ({call.websocketMessages?.length ?? 0}) — recorded when the connection closed
                  </div>
                  {call.websocketMessages && call.websocketMessages.length > 0 ? (
                    <div className="border rounded max-h-96 overflow-auto">
                      {call.websocketMessages.map((m) => (
                        <div key={m.id} className="flex gap-2 px-2 py-1 border-b text-xs font-mono">
                          <span className={m.direction === 'sent' ? 'text-blue-600' : 'text-green-700'}>
                            {m.direction === 'sent' ? '↑' : '↓'}
                          </span>
                          <span className="text-gray-400 whitespace-nowrap">
                            {m.timestamp ? FormatUtils.formatTimestamp(m.timestamp) : ''}
                          </span>
                          <span className="break-all">{m.type === 'binary' ? `[binary] ${m.data}` : m.data}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-gray-500 text-sm">No messages recorded.</div>
                  )}
                </div>
              )}

              {/* Response Body Section */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-semibold text-gray-500">Response Body</div>
                  <div className="flex items-center gap-2 text-xs text-gray-400">
                    {call.responseBody && (
                      <>
                        <span>
                          Size: {typeof call.responseBody === 'string' 
                            ? `${call.responseBody.length} chars`
                            : `${JSON.stringify(call.responseBody).length} chars`
                          }
                        </span>
                        <span>•</span>
                        <span>
                          Type: {call.responseHeaders?.['content-type']?.split(';')[0] || 'unknown'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {call.responseBody && call.responseBodyEncoding === 'base64' ? (
                  <div className="text-gray-500 text-sm p-4 bg-gray-50 rounded border">
                    Binary content ({call.mimeType || 'unknown type'}, {FormatUtils.formatBytes(call.size)}) is not shown.
                  </div>
                ) : call.responseBody ? (
                  <div className="border rounded">
                    {renderJsonViewer(call.responseBody)}
                  </div>
                ) : (
                  <div className="text-gray-500 text-sm p-4 bg-gray-50 rounded border">
                    No response body available
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'headers' && (
            <div>
              <div className="mb-4">
                <div className="text-xs font-semibold text-gray-500 mb-2">Request Headers</div>
                <table className="w-full text-sm border">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left p-2 border">Header</th>
                      <th className="text-left p-2 border">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(call.requestHeaders).map(([key, value]) => (
                      <tr key={key}>
                        <td className="p-2 border font-mono text-xs">{key}</td>
                        <td className="p-2 border font-mono text-xs break-all">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {call.responseHeaders && (
                <div>
                  <div className="text-xs font-semibold text-gray-500 mb-2">Response Headers</div>
                  <table className="w-full text-sm border">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left p-2 border">Header</th>
                        <th className="text-left p-2 border">Value</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(call.responseHeaders).map(([key, value]) => (
                        <tr key={key}>
                          <td className="p-2 border font-mono text-xs">{key}</td>
                          <td className="p-2 border font-mono text-xs break-all">{value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'timing' && renderTiming(call)}

          {activeTab === 'raw' && (
            <div>
              <div className="text-xs font-semibold text-gray-500 mb-2">Raw Data</div>
              {renderJsonViewer(call)}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-screen bg-gray-100">
      {/* Promotion / community banner. The free-PRO message shows only while the promotion runs (FREE_PRO_UNTIL). */}
      <div className="bg-gradient-to-r from-green-500 to-teal-600 text-white px-4 py-2 text-sm font-semibold flex items-center justify-between gap-4">
        <span className="flex-1 text-center">
          {isFreeProPromoActive()
            ? `🎉 FREE PRO ACCESS until ${FREE_PRO_UNTIL.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}! Trusted by 50+ users. Enjoy all premium features at no cost.`
            : '🔍 Trusted by 50+ users. Enjoying API Sniffer Pro? Share it with your team.'}
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => chrome.tabs.create({ url: PAID_VERSION_INTEREST_URL })}
            className="px-2 py-1 bg-white text-green-700 rounded hover:bg-gray-100 text-xs font-bold whitespace-nowrap"
          >
            Interested in Paid Version?
          </button>
          <div className="relative">
            <button
              onClick={handleShareClick}
              className="px-2 py-1 bg-white text-green-700 rounded hover:bg-gray-100 text-xs font-bold"
            >
              Share
            </button>
            {showShareMenu && (
              <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[160px]">
                <button
                  onClick={() => shareOnPlatform('email')}
                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                >
                  📧 Email
                </button>
                <button
                  onClick={() => shareOnPlatform('whatsapp')}
                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                >
                  💬 WhatsApp
                </button>
                <button
                  onClick={() => shareOnPlatform('linkedin')}
                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                >
                  💼 LinkedIn
                </button>
                <button
                  onClick={() => shareOnPlatform('twitter')}
                  className="w-full px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2 rounded-b-lg"
                >
                  🐦 Twitter
                </button>
              </div>
            )}
          </div>
          <button
            onClick={() => chrome.tabs.create({ url: CHROME_EXTENSION_URL })}
            className="px-2 py-1 bg-white text-green-700 rounded hover:bg-gray-100 text-xs font-bold"
          >
            Rate
          </button>
          <button
            onClick={() => chrome.tabs.create({ url: PRICING_PAGE_URL })}
            className="px-3 py-1 bg-white text-green-700 rounded hover:bg-gray-100 text-xs font-bold"
          >
            View Pricing Plans
          </button>
        </div>
      </div>

      {/* Shown only if the DevTools page's capture store could not be found */}
      {!storeConnected && (
        <div className="bg-orange-600 text-white px-4 py-2 text-center text-sm">
          Connecting to network capture… If this stays, close and reopen DevTools.
        </div>
      )}

      {showFeedbackBanner && (
        <div className="bg-blue-600 text-white px-4 py-2 text-sm flex items-center justify-center gap-3">
          <span>💬 Is API Sniffer Pro helping your testing? Tell us what to improve.</span>
          <button
            onClick={() => {
              FeedbackManager.openFeedbackForm();
              setShowFeedbackBanner(false);
            }}
            className="px-2 py-1 bg-white text-blue-700 rounded text-xs font-bold hover:bg-gray-100"
          >
            Give feedback
          </button>
          <button
            onClick={() => {
              FeedbackManager.markFeedbackDismissed();
              setShowFeedbackBanner(false);
            }}
            className="px-2 py-1 text-white hover:bg-blue-700 rounded text-xs"
            title="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b shadow-sm">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold text-gray-800">API Sniffer Pro</h1>
            <span className="text-sm text-gray-500">
              {apiCalls.length} {apiCalls.length === 1 ? 'request' : 'requests'}
              {!isProUser && featureLimits && Number.isFinite(featureLimits.maxApiLogs) && (
                <span
                  className="text-orange-600 ml-1"
                  title="The free plan shows the most recent requests only. Upgrade to PRO to keep all of them."
                >
                  {totalCaptured > apiCalls.length
                    ? `(latest ${featureLimits.maxApiLogs} of ${totalCaptured})`
                    : `(free plan shows the latest ${featureLimits.maxApiLogs})`}
                </span>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {!isProUser && (
              <>
                <button
                  onClick={() => chrome.tabs.create({ url: PRICING_PAGE_URL })}
                  className="px-3 py-1.5 bg-gradient-to-r from-yellow-400 to-orange-500 hover:from-yellow-500 hover:to-orange-600 text-white font-semibold rounded flex items-center gap-2 text-sm"
                >
                  <Crown className="w-4 h-4" />
                  Upgrade to PRO
                </button>
                <button
                  onClick={() => setShowLicenseModal(true)}
                  className="px-3 py-1.5 border border-gray-300 text-gray-700 rounded hover:bg-gray-50 text-sm"
                >
                  Enter License
                </button>
              </>
            )}
            <button
              onClick={() => setShowDonationModal(true)}
              className="px-3 py-1.5 text-sm bg-pink-500 text-white rounded hover:bg-pink-600 flex items-center gap-1"
              title="Support Development"
            >
              <Heart size={14} />
              Support
            </button>
            <button
              onClick={() => setShowBugReportModal(true)}
              className="px-3 py-1.5 text-sm bg-orange-500 text-white rounded hover:bg-orange-600 flex items-center gap-1"
              title="Export Report"
            >
              <Bug size={14} />
              Report
            </button>
            <button
              onClick={handleClearLogs}
              className="px-3 py-1.5 text-sm bg-red-500 text-white rounded hover:bg-red-600 flex items-center gap-1"
            >
              <Trash2 size={14} />
              Clear
            </button>
            <div className="relative">
              <button
                onClick={async () => {
                  const canExport = await checkFeature('canExport', 'Export');
                  if (canExport) setShowExportMenu(!showExportMenu);
                }}
                className="px-3 py-1.5 text-sm bg-green-500 text-white rounded hover:bg-green-600 flex items-center gap-1"
              >
                <Download size={14} />
                Export
                {!isProUser && <ProBadge size="sm" showText={false} />}
              </button>
              {showExportMenu && (
                <div className="absolute right-0 mt-1 w-56 bg-white border rounded shadow-lg z-20">
                  <label
                    className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 border-b bg-gray-50"
                    title="Replaces Authorization, Cookie, API-key headers, token/password fields and sensitive query parameters with ***REDACTED***"
                  >
                    <input
                      type="checkbox"
                      checked={redactExports}
                      onChange={(e) => setRedactExports(e.target.checked)}
                    />
                    Redact secrets (tokens, cookies)
                  </label>
                  <button
                    onClick={() => {
                      ExportUtils.exportPostman(callsForExport());
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    Postman Collection
                  </button>
                  <button
                    onClick={() => {
                      ExportUtils.exportOpenAPI(callsForExport());
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    OpenAPI 3.0
                  </button>
                  <button
                    onClick={() => {
                      ExportUtils.exportMarkdown(callsForExport());
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    Markdown
                  </button>
                  <button
                    onClick={() => {
                      ExportUtils.exportHAR(callsForExport());
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    HAR File
                  </button>
                  <button
                    onClick={() => {
                      ExportUtils.exportJSON(callsForExport());
                      setShowExportMenu(false);
                    }}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100"
                  >
                    Raw JSON
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 p-3 border-t bg-gray-50">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-2.5 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Search URL or method..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

      {/* Modify & Replay Modal */}
      {showReplayModal && selectedCall && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-3/4 h-4/5 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Modify & Replay</h2>
              <button onClick={() => setShowReplayModal(false)} className="text-gray-500 hover:text-gray-700">
                <X size={20} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4 p-4 overflow-auto">
              <div>
                <label className="text-xs font-semibold text-gray-500">URL</label>
                <input value={replayUrl} onChange={(e)=>setReplayUrl(e.target.value)} className="w-full mt-1 p-2 border rounded text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500">Method</label>
                <select value={replayMethod} onChange={(e)=>setReplayMethod(e.target.value)} className="w-full mt-1 p-2 border rounded text-sm">
                  {['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'].map(m=> (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-500">Headers (JSON)</label>
                <textarea value={replayHeaders} onChange={(e)=>setReplayHeaders(e.target.value)} className="w-full mt-1 p-2 border rounded text-xs font-mono h-32" />
              </div>
              <div className="col-span-2">
                <label className="text-xs font-semibold text-gray-500">Body</label>
                <textarea value={replayBody} onChange={(e)=>setReplayBody(e.target.value)} className="w-full mt-1 p-2 border rounded text-xs font-mono h-40" />
              </div>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button
                onClick={async ()=>{
                  const canReplay = await checkFeature('canReplayRequests','Request Replay');
                  if(!canReplay) return;
                  setIsReplaying(true);
                  setReplayResult(null);
                  let headers: Record<string,string> = {};
                  try { headers = JSON.parse(replayHeaders || '{}'); } catch { headers = {}; }
                  const result = await RequestReplay.replayWithModifications(selectedCall, {
                    url: replayUrl,
                    method: replayMethod,
                    headers,
                    body: replayBody
                  });
                  setReplayResult(result);
                  setIsReplaying(false);
                  setShowReplayModal(false);
                }}
                className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 flex items-center gap-2"
              >
                {isReplaying ? 'Replaying...' : 'Run Replay'}
              </button>
              <button onClick={()=>setShowReplayModal(false)} className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400">Cancel</button>
            </div>
          </div>
        </div>
      )}
          </div>
          <div className="flex gap-2">
            {['GET', 'POST', 'PUT', 'DELETE', 'PATCH'].map((method) => (
              <button
                key={method}
                onClick={() => handleMethodFilterToggle(method)}
                className={`px-2 py-1 text-xs font-semibold rounded border ${
                  methodFilter.includes(method)
                    ? FormatUtils.getMethodColor(method)
                    : 'bg-white text-gray-600 border-gray-300'
                }`}
              >
                {method}
              </button>
            ))}
          </div>
          <div className="flex gap-2 border-l pl-3">
            {['fetch', 'xhr', 'websocket'].map((type) => (
              <button
                key={type}
                onClick={() => handleTypeFilterToggle(type)}
                className={`px-2 py-1 text-xs font-semibold rounded border ${
                  typeFilter.includes(type)
                    ? 'bg-purple-500 text-white border-purple-600'
                    : 'bg-white text-gray-600 border-gray-300'
                }`}
              >
                {type === 'websocket' ? 'WS' : type.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 border-l pl-3 text-sm">
            <label htmlFor="sortField" className="text-gray-600">Sort</label>
            <select
              id="sortField"
              value={sortField}
              onChange={(e) => setSortField(e.target.value as typeof sortField)}
              className="px-1 py-1 text-xs border rounded bg-white"
            >
              <option value="timestamp">Time</option>
              <option value="duration">Duration</option>
              <option value="status">Status</option>
              <option value="url">URL</option>
            </select>
            <button
              onClick={() => setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
              className="px-2 py-1 text-xs border rounded bg-white hover:bg-gray-50"
              title={sortOrder === 'asc' ? 'Ascending (click for descending)' : 'Descending (click for ascending)'}
            >
              {sortOrder === 'asc' ? '↑' : '↓'}
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={groupByDomain}
              onChange={(e) => setGroupByDomain(e.target.checked)}
              className="rounded"
            />
            Group by Domain
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={groupByType}
              onChange={(e) => setGroupByType(e.target.checked)}
              className="rounded"
            />
            Group by Type
          </label>
          <label
            className="flex items-center gap-2 text-sm border-l pl-3"
            title="Records the page's console output for bug reports. While on, the DevTools console shows this wrapper as the source line of each message."
          >
            <input
              type="checkbox"
              checked={consoleCaptureOn}
              onChange={(e) => handleConsoleCaptureToggle(e.target.checked)}
              className="rounded"
            />
            Capture console
          </label>
        </div>
      </div>

      {/* View switch */}
      <div className="flex items-center gap-1 px-3 border-b bg-white">
        {([
          ['requests', 'Requests'],
          ['performance', 'Performance'],
          ['sessions', 'Sessions & compare'],
        ] as Array<[typeof mainView, string]>).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setMainView(id)}
            className={`px-3 py-1.5 text-sm font-medium ${
              mainView === id ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-600 hover:text-gray-800'
            }`}
          >
            {label}
          </button>
        ))}
        {mainView === 'requests' && idFilter && (
          <span className="ml-3 flex items-center gap-1 px-2 py-0.5 text-xs bg-blue-50 border border-blue-200 text-blue-700 rounded max-w-[60%]">
            <span className="truncate" title={idFilter.label}>
              Showing: {idFilter.label} ({filteredCalls.length})
            </span>
            <button onClick={() => setIdFilter(null)} className="ml-1 hover:text-blue-900" title="Show all requests">
              <X size={12} />
            </button>
          </span>
        )}
      </div>

      {viewedSession && mainView !== 'sessions' && (
        <div className="flex items-center gap-2 px-3 py-1.5 text-xs bg-amber-50 border-b border-amber-200 text-amber-800">
          <span>
            Viewing saved session <b>{viewedSession.name}</b> ({viewedSession.callCount} calls, saved{' '}
            {new Date(viewedSession.createdAt).toLocaleString()}). New traffic is still captured in the background.
          </span>
          <button onClick={backToLive} className="ml-auto px-2 py-0.5 border border-amber-300 rounded bg-white hover:bg-amber-100">
            Back to live capture
          </button>
        </div>
      )}

      {mainView === 'sessions' ? (
        <SessionsView
          liveCalls={apiCalls}
          livePageUrl={livePageUrl}
          settings={perfSettings}
          openSessionId={viewedSession?.id}
          onOpenSession={openSession}
          onSessionDeleted={(id) => {
            if (viewedSession?.id === id) backToLive();
          }}
        />
      ) : mainView === 'performance' ? (
        <PerformanceView
          calls={searchFilteredCalls}
          settings={perfSettings}
          onSettingsChange={handlePerfSettingsChange}
          onShowCalls={showCallsInList}
          onSelectCall={openCallInList}
          onDownloadReport={handleDownloadReport}
        />
      ) : (
      /* Main Content */
      <div className="flex flex-1 overflow-hidden">
        {/* API Calls List */}
        <div className="w-1/2 overflow-auto bg-white">
          {groupByDomain && groupByType ? (
            // Hierarchical grouping: Domain -> Type
            Object.entries(groupedCalls).map(([domain, typeGroups]) => (
              <div key={domain}>
                <div className="sticky top-0 bg-gray-200 px-4 py-2 font-bold text-sm border-b">
                  {domain} ({Object.values(typeGroups as Record<string, ApiCall[]>).reduce((sum, calls) => sum + calls.length, 0)} requests)
                </div>
                {Object.entries(typeGroups as Record<string, ApiCall[]>).map(([type, calls]) => (
                  <div key={`${domain}-${type}`}>
                    <div className="sticky top-8 bg-gray-100 px-6 py-1.5 text-xs font-semibold border-b flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded ${
                        type === 'fetch' ? 'bg-purple-500 text-white' : 'bg-blue-500 text-white'
                      }`}>
                        {type.toUpperCase()}
                      </span>
                      ({calls.length})
                    </div>
                    {calls.map((call) => (
                      <div
                        key={call.id}
                        onClick={() => setSelectedCall(call)}
                        className={`border-b cursor-pointer hover:bg-gray-50 ${
                          selectedCall?.id === call.id ? 'bg-blue-50' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2 p-3 pl-8">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleRowExpansion(call.id);
                            }}
                            className="text-gray-400 hover:text-gray-600"
                          >
                            {expandedRows.has(call.id) ? (
                              <ChevronDown size={16} />
                            ) : (
                              <ChevronRight size={16} />
                            )}
                          </button>
                          <span
                            className={`px-2 py-0.5 text-xs font-semibold rounded border ${FormatUtils.getMethodColor(
                              call.method
                            )}`}
                          >
                            {call.method}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-xs font-semibold rounded border ${FormatUtils.getStatusColor(
                              call.status
                            )}`}
                          >
                            {call.status}
                          </span>
                          <span className="flex-1 text-sm truncate">{call.path || call.url}</span>
                          {call.responseBody && (
                            <span className="text-xs text-green-600 bg-green-50 px-1 rounded" title="Response body available">
                              📄
                            </span>
                          )}
                          <span className={`text-xs ${durationTone(call.duration)}`}>{FormatUtils.formatDuration(call.duration)}</span>
                          <span className="text-xs text-gray-400">{FormatUtils.formatTimestamp(call.timestamp)}</span>
                        </div>
                        {expandedRows.has(call.id) && (
                          <div className="px-3 pb-3 text-xs text-gray-600 bg-gray-50 ml-8">
                            <div className="font-mono break-all mb-2">{call.url}</div>
                            {call.responseBody && (
                              <div className="mt-2 p-2 bg-white rounded border">
                                <div className="text-gray-500 mb-1">Response Preview:</div>
                                <div className="font-mono text-xs text-gray-700 max-h-20 overflow-hidden">
                                  {typeof call.responseBody === 'string' 
                                    ? call.responseBody.substring(0, 200) + (call.responseBody.length > 200 ? '...' : '')
                                    : JSON.stringify(call.responseBody, null, 2).substring(0, 200) + '...'
                                  }
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))
          ) : (
            // Single-level grouping or no grouping
            Object.entries(groupedCalls.single || {}).map(([groupKey, calls]) => (
              <div key={groupKey}>
                {(groupByDomain || groupByType) && groupKey !== 'all' && (
                  <div className="sticky top-0 bg-gray-100 px-4 py-2 font-semibold text-sm border-b">
                    {groupByType ? (
                      <span className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-xs rounded ${
                          groupKey === 'fetch' ? 'bg-purple-500 text-white' : 'bg-blue-500 text-white'
                        }`}>
                          {groupKey.toUpperCase()}
                        </span>
                        ({calls.length} requests)
                      </span>
                    ) : (
                      `${groupKey} (${calls.length})`
                    )}
                  </div>
                )}
                {calls.map((call) => (
                  <div
                    key={call.id}
                    onClick={() => setSelectedCall(call)}
                    className={`border-b cursor-pointer hover:bg-gray-50 ${
                      selectedCall?.id === call.id ? 'bg-blue-50' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 p-3">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRowExpansion(call.id);
                        }}
                        className="text-gray-400 hover:text-gray-600"
                      >
                        {expandedRows.has(call.id) ? (
                          <ChevronDown size={16} />
                        ) : (
                          <ChevronRight size={16} />
                        )}
                      </button>
                      <span
                        className={`px-2 py-0.5 text-xs font-semibold rounded border ${FormatUtils.getMethodColor(
                          call.method
                        )}`}
                      >
                        {call.method}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs font-semibold rounded border ${FormatUtils.getStatusColor(
                          call.status
                        )}`}
                      >
                        {call.status}
                      </span>
                      <span className="flex-1 text-sm truncate">{call.path || call.url}</span>
                      {call.responseBody && (
                        <span className="text-xs text-green-600 bg-green-50 px-1 rounded" title="Response body available">
                          📄
                        </span>
                      )}
                      <span className={`text-xs ${durationTone(call.duration)}`}>{FormatUtils.formatDuration(call.duration)}</span>
                      <span className="text-xs text-gray-400">{FormatUtils.formatTimestamp(call.timestamp)}</span>
                    </div>
                    {expandedRows.has(call.id) && (
                      <div className="px-3 pb-3 text-xs text-gray-600 bg-gray-50">
                        <div className="font-mono break-all mb-2">{call.url}</div>
                        {call.responseBody && (
                          <div className="mt-2 p-2 bg-white rounded border">
                            <div className="text-gray-500 mb-1">Response Preview:</div>
                            <div className="font-mono text-xs text-gray-700 max-h-20 overflow-hidden">
                              {typeof call.responseBody === 'string' 
                                ? call.responseBody.substring(0, 200) + (call.responseBody.length > 200 ? '...' : '')
                                : JSON.stringify(call.responseBody, null, 2).substring(0, 200) + '...'
                              }
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ))
          )}
          {filteredCalls.length === 0 && (
            <div className="flex items-center justify-center h-full text-gray-500">
              No API calls captured yet
            </div>
          )}
        </div>

        {/* Details Panel */}
        {selectedCall ? (
          renderCallDetails(selectedCall)
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500 border-l">
            Select an API call to view details
          </div>
        )}
      </div>
      )}

      {/* Footer - Powered by Avail404 */}
      <div className="border-t bg-gray-50 px-4 py-2 text-center">
        <div className="text-xs text-gray-500">
          Powered by{' '}
          <a
            href="https://avail404.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:text-blue-700 font-semibold"
          >
            Avail404
          </a>
          {' '}| Support:{' '}
          <a
            href="mailto:hi@avail404.com"
            className="text-blue-600 hover:text-blue-700"
          >
            hi@avail404.com
          </a>
        </div>
      </div>

      {/* Code Generation Modal */}
      {showCodeModal && selectedCall && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-3/4 h-3/4 flex flex-col">
            <div className="flex items-center justify-between p-4 border-b">
              <h2 className="text-lg font-semibold">Generate Code</h2>
              <button
                onClick={() => setShowCodeModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex gap-2 p-4 border-b">
              {(['curl', 'javascript', 'axios', 'python', 'java', 'dart', 'nextjs'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setCodeLanguage(lang)}
                  className={`px-3 py-1 text-sm rounded capitalize ${
                    codeLanguage === lang
                      ? 'bg-blue-500 text-white'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>
            <div className="flex-1 overflow-auto p-4">
              <pre className="text-xs font-mono bg-gray-900 text-green-400 p-4 rounded">
                {CodeGenerator.generate(selectedCall, codeLanguage)}
              </pre>
            </div>
            <div className="flex justify-end gap-2 p-4 border-t">
              <button
                onClick={() => copyToClipboard(CodeGenerator.generate(selectedCall, codeLanguage))}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 flex items-center gap-2"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
              <button
                onClick={() => setShowCodeModal(false)}
                className="px-4 py-2 bg-gray-300 text-gray-700 rounded hover:bg-gray-400"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Paywall Modal */}
      <PaywallModal
        isOpen={showPaywall}
        onClose={() => setShowPaywall(false)}
        featureName={paywallFeature}
        onEnterLicense={() => {
          setShowPaywall(false);
          setShowLicenseModal(true);
        }}
      />

      {/* License Modal */}
      <LicenseModal
        isOpen={showLicenseModal}
        onClose={() => setShowLicenseModal(false)}
        onSuccess={() => {
          // Reload API calls with the new plan's limit
          loadLicenseInfo().then(() => {
            if (storeRef.current) setApiCalls(keepNewest(storeRef.current.getCalls(), maxLogsRef.current));
          });
        }}
      />

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b">
              <div className="flex items-center gap-2">
                {shareModalPlatform === 'twitter' && <span className="text-2xl">🐦</span>}
                {shareModalPlatform === 'linkedin' && <span className="text-2xl">💼</span>}
                {shareModalPlatform === 'email' && <span className="text-2xl">📧</span>}
                {shareModalPlatform === 'whatsapp' && <span className="text-2xl">💬</span>}
                <h2 className="text-xl font-bold text-gray-900">
                  Share on {shareModalPlatform === 'twitter' ? 'Twitter' : shareModalPlatform === 'linkedin' ? 'LinkedIn' : shareModalPlatform === 'whatsapp' ? 'WhatsApp' : 'Email'}
                </h2>
              </div>
              <button
                onClick={() => setShowShareModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {shareModalPlatform === 'email' ? 'Email Content:' : 'Post Content:'}
                </label>
                <div className="border rounded-lg p-4 bg-gray-50 max-h-60 overflow-y-auto">
                  <pre className="whitespace-pre-wrap text-sm text-gray-800 font-mono">
                    {shareContent}
                  </pre>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  onClick={() => copyToClipboard()}
                  className="flex-1 px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 flex items-center justify-center gap-2 transition-colors"
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? 'Copied!' : 'Copy Content'}
                </button>
                
                {shareModalPlatform !== 'email' && (
                  <button
                    onClick={navigateToShare}
                    className={`flex-1 px-4 py-2 text-white rounded flex items-center justify-center gap-2 transition-colors ${
                      shareModalPlatform === 'twitter' 
                        ? 'bg-blue-500 hover:bg-blue-600' 
                        : shareModalPlatform === 'whatsapp'
                        ? 'bg-green-500 hover:bg-green-600'
                        : 'bg-blue-700 hover:bg-blue-800'
                    }`}
                  >
                    <span>🚀</span>
                    Open {shareModalPlatform === 'twitter' ? 'Twitter' : shareModalPlatform === 'whatsapp' ? 'WhatsApp' : 'LinkedIn'}
                  </button>
                )}
              </div>

              {shareModalPlatform === 'email' && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <p className="text-sm text-blue-800">
                    <strong>Tip:</strong> The email client should have opened automatically. If not, copy the content above and paste it into your email.
                  </p>
                </div>
              )}

              {shareModalPlatform !== 'email' && (
                <div className="mt-4 p-4 bg-green-50 rounded-lg">
                  <p className="text-sm text-green-800">
                    <strong>How to use:</strong> 
                    {shareModalPlatform === 'linkedin' ? (
                      <>Copy the content above, then click "Open LinkedIn" to go to LinkedIn and paste it into a new post.</>
                    ) : (
                      <>Copy the content above and paste it into your {shareModalPlatform === 'twitter' ? 'tweet' : 'WhatsApp message'}, or click the button to open {shareModalPlatform === 'twitter' ? 'Twitter' : 'WhatsApp'} with pre-filled content.</>
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      <BugReportModal
        isOpen={showBugReportModal}
        onClose={() => setShowBugReportModal(false)}
        apiCalls={apiCalls}
        selectedCall={selectedCall}
        filteredCalls={filteredCalls}
        tabId={tabId}
      />

      {/* Donation Modal */}
      <DonationModal
        isOpen={showDonationModal}
        onClose={() => setShowDonationModal(false)}
        autoTriggered={false}
      />
    </div>
  );
};

export default App;
