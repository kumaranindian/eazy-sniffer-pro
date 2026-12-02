/**
 * Bug Report Exporter - Main Module
 * Orchestrates the collection and packaging of bug report artifacts
 */

import { ApiCall } from '../types/apiTypes';
import {
  ExportScope,
  ArtifactOptions,
  BugReportArtifacts,
  EnvironmentMetadata,
  ConsoleLogEntry,
  ExportResult,
  ExportProgressCallback,
} from '../types/exporter';
import { generateHARString, getFirstFailedRequest } from './harGenerator';
import { generateCurlFile, generateFailingRequestCurl } from './curlGenerator';
import { generateSummary, generateMinimalSummary } from './summaryGenerator';
import { buildAndDownloadZip, generateFilename } from './zipBuilder';
import { readConsoleLogs } from '../devtools/consoleCapture';

const EXTENSION_VERSION = chrome.runtime.getManifest().version;

/**
 * Default artifact options
 */
export const DEFAULT_ARTIFACT_OPTIONS: ArtifactOptions = {
  includeScreenshot: true,
  includeConsoleLogs: false,
  includeHAR: true,
  includeCurl: true,
  includeEnvironment: true,
  includeSummary: true,
};

/**
 * Collect requests based on export scope
 */
export function collectRequests(
  allCalls: ApiCall[],
  scope: ExportScope,
  selectedCall?: ApiCall | null,
  filteredCalls?: ApiCall[]
): ApiCall[] {
  switch (scope) {
    case 'selected':
      return selectedCall ? [selectedCall] : [];
    case 'failed':
      return allCalls.filter((call) => call.status >= 400);
    case 'filtered':
      return filteredCalls || allCalls;
    case 'session':
    default:
      return allCalls;
  }
}

/**
 * Collect environment metadata
 */
export async function collectEnvironmentMetadata(
  pageUrl?: string
): Promise<EnvironmentMetadata> {
  let url = pageUrl || 'Unknown';
  let viewportWidth = window.innerWidth || 0;
  let viewportHeight = window.innerHeight || 0;

  // Use the tab DevTools is inspecting. "Active tab in current window" is wrong when DevTools is undocked.
  try {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      const inspectedTabId = chrome.devtools?.inspectedWindow?.tabId;
      const tab = inspectedTabId != null
        ? await chrome.tabs.get(inspectedTabId)
        : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
      if (tab?.url) {
        url = tab.url;
      }
      if (tab?.width) {
        viewportWidth = tab.width;
      }
      if (tab?.height) {
        viewportHeight = tab.height;
      }
    }
  } catch {
    // Ignore errors, use defaults
  }

  return {
    pageUrl: url,
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    extensionVersion: EXTENSION_VERSION,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    viewportWidth,
    viewportHeight,
    platform: navigator.platform || 'Unknown',
  };
}

/**
 * Capture screenshot via service worker
 * @param tabId - Optional tab ID to capture. If not provided, uses inspected window tab.
 */
export async function captureScreenshot(tabId?: number): Promise<Blob | null> {
  try {
    if (typeof chrome === 'undefined' || !chrome.runtime) {
      console.warn('Screenshot: Chrome runtime not available');
      return null;
    }

    // Get the tab ID from inspected window if not provided
    let targetTabId = tabId;
    if (!targetTabId && typeof chrome !== 'undefined' && chrome.devtools?.inspectedWindow) {
      targetTabId = chrome.devtools.inspectedWindow.tabId;
    }

    console.log('Requesting screenshot from service worker for tab:', targetTabId);
    const response = await chrome.runtime.sendMessage({
      type: 'CAPTURE_SCREENSHOT',
      tabId: targetTabId,
    });

    console.log('Screenshot response:', response);

    if (!response?.success) {
      console.warn('Screenshot capture failed:', response?.error || 'Unknown error');
      return null;
    }

    if (!response?.dataUrl) {
      console.warn('Screenshot response missing dataUrl');
      return null;
    }

    // Convert data URL to Blob
    const dataUrl = response.dataUrl as string;
    if (!dataUrl.startsWith('data:image/png;base64,')) {
      console.warn('Invalid screenshot data URL format');
      return null;
    }

    const base64 = dataUrl.split(',')[1];
    if (!base64) {
      console.warn('No base64 data in screenshot URL');
      return null;
    }

    const binary = atob(base64);
    const array = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      array[i] = binary.charCodeAt(i);
    }
    
    const blob = new Blob([array], { type: 'image/png' });
    console.log('Screenshot blob created:', blob.size, 'bytes');
    return blob;
  } catch (error) {
    console.error('Screenshot capture error:', error);
    return null;
  }
}

/**
 * Collect console logs captured in the inspected page (see devtools/consoleCapture.ts).
 */
export async function collectConsoleLogs(): Promise<string> {
  try {
    const logs: ConsoleLogEntry[] | null = await readConsoleLogs();

    if (logs === null) {
      return '# Console capture is off for this page\n# Turn on "Capture console" in the API Sniffer Pro panel, reproduce the issue, then export again.\n';
    }

    if (logs.length === 0) {
      return '# No console output captured\n# Capture records output from when "Capture console" was turned on (or the page was last loaded).\n';
    }

    const header = `# Console Logs
# Captured by API Sniffer Pro
# Total entries: ${logs.length}
# ----------------------------------------

`;

    const formattedLogs = logs
      .map((log) => {
        const timestamp = new Date(log.timestamp).toISOString();
        const level = log.level.toUpperCase().padEnd(5);
        return `[${timestamp}] ${level} ${log.message}`;
      })
      .join('\n');

    return header + formattedLogs;
  } catch (error) {
    console.warn('Console log collection error:', error);
    return `# Error collecting console logs
# Error: ${error instanceof Error ? error.message : 'Unknown error'}
`;
  }
}

/**
 * Generate HAR file content
 */
export function generateHAR(calls: ApiCall[], pageUrl?: string): string {
  if (calls.length === 0) {
    return JSON.stringify(
      {
        log: {
          version: '1.2',
          creator: { name: 'API Sniffer Pro', version: EXTENSION_VERSION },
          entries: [],
        },
      },
      null,
      2
    );
  }

  return generateHARString(calls, { redact: true, pageUrl, pretty: true });
}

/**
 * Generate cURL file content
 */
export function generateCurl(calls: ApiCall[]): string {
  const failingRequest = getFirstFailedRequest(calls);

  if (failingRequest) {
    return generateCurlFile(failingRequest, { redact: true });
  }

  return generateFailingRequestCurl(calls, { redact: true });
}

/**
 * Generate summary markdown
 */
export function generateSummaryMarkdown(
  calls: ApiCall[],
  environment: EnvironmentMetadata,
  scope?: ExportScope
): string {
  if (calls.length === 0) {
    return generateMinimalSummary(environment.pageUrl, environment.timestamp);
  }

  return generateSummary(calls, environment, { includeStats: true, scope });
}

/**
 * Generate environment JSON
 */
export function generateEnvironmentJson(
  environment: EnvironmentMetadata
): string {
  return JSON.stringify(environment, null, 2);
}

/**
 * Main export function - orchestrates the entire bug report generation
 */
export async function exportBugReport(
  allCalls: ApiCall[],
  scope: ExportScope,
  options: Partial<ArtifactOptions> = {},
  callbacks?: {
    onProgress?: ExportProgressCallback;
    selectedCall?: ApiCall | null;
    filteredCalls?: ApiCall[];
    tabId?: number;
  }
): Promise<ExportResult> {
  const artifactOptions = { ...DEFAULT_ARTIFACT_OPTIONS, ...options };
  const { onProgress, selectedCall, filteredCalls, tabId } = callbacks || {};

  try {
    // Step 1: Collect requests based on scope
    onProgress?.('Collecting requests...', 10);
    const calls = collectRequests(allCalls, scope, selectedCall, filteredCalls);

    if (calls.length === 0 && scope !== 'session') {
      return {
        success: false,
        error: 'No requests found for the selected scope',
      };
    }

    // Step 2: Collect environment metadata
    onProgress?.('Collecting environment info...', 20);
    const environment = await collectEnvironmentMetadata();

    // Step 3: Build artifacts
    const artifacts: BugReportArtifacts = {
      summary: '',
      har: '',
      curl: '',
      environment: '',
      consoleLogs: '',
      screenshot: null,
    };

    // Generate summary
    if (artifactOptions.includeSummary) {
      onProgress?.('Generating summary...', 30);
      artifacts.summary = generateSummaryMarkdown(calls, environment, scope);
    }

    // Generate HAR
    if (artifactOptions.includeHAR) {
      onProgress?.('Generating HAR file...', 40);
      artifacts.har = generateHAR(calls, environment.pageUrl);
    }

    // Generate cURL
    if (artifactOptions.includeCurl) {
      onProgress?.('Generating cURL command...', 50);
      artifacts.curl = generateCurl(calls);
    }

    // Generate environment JSON
    if (artifactOptions.includeEnvironment) {
      onProgress?.('Collecting environment data...', 60);
      artifacts.environment = generateEnvironmentJson(environment);
    }

    // Collect console logs
    if (artifactOptions.includeConsoleLogs) {
      onProgress?.('Collecting console logs...', 70);
      artifacts.consoleLogs = await collectConsoleLogs();
    }

    // Capture screenshot
    if (artifactOptions.includeScreenshot) {
      onProgress?.('Capturing screenshot...', 80);
      artifacts.screenshot = await captureScreenshot(tabId);
    }

    // Step 4: Build and download ZIP
    onProgress?.('Creating ZIP archive...', 90);
    const filename = generateFilename('bug-report');
    const result = await buildAndDownloadZip(artifacts, filename);

    onProgress?.('Export complete!', 100);

    return result;
  } catch (error) {
    console.error('Bug report export error:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Export failed',
    };
  }
}

/**
 * Quick export - exports with default options
 */
export async function quickExportBugReport(
  allCalls: ApiCall[],
  scope: ExportScope = 'failed'
): Promise<ExportResult> {
  return exportBugReport(allCalls, scope);
}
