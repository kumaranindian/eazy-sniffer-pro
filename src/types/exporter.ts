/**
 * Bug Report Exporter Type Definitions
 */

/**
 * Export scope options for bug report generation
 */
export type ExportScope = 
  | 'selected'        // Single selected request
  | 'failed'          // Failed requests only (status >= 400)
  | 'filtered'        // Currently visible filtered requests
  | 'session';        // Entire session

/**
 * Artifact options for bug report
 */
export interface ArtifactOptions {
  includeScreenshot: boolean;
  includeConsoleLogs: boolean;
  includeHAR: boolean;
  includeCurl: boolean;
  includeEnvironment: boolean;
  includeSummary: boolean;
}

/**
 * Console log entry captured from content script
 */
export interface ConsoleLogEntry {
  timestamp: number;
  level: 'log' | 'warn' | 'error' | 'info' | 'debug';
  message: string;
  args?: string[];
}

/**
 * Environment metadata for bug report
 */
export interface EnvironmentMetadata {
  pageUrl: string;
  timestamp: string;
  userAgent: string;
  extensionVersion: string;
  timezone: string;
  viewportWidth: number;
  viewportHeight: number;
  platform: string;
}

/**
 * HAR 1.2 format request entry
 */
export interface HARRequest {
  method: string;
  url: string;
  httpVersion: string;
  cookies: HARCookie[];
  headers: HARNameValue[];
  queryString: HARNameValue[];
  postData?: HARPostData;
  headersSize: number;
  bodySize: number;
}

/**
 * HAR 1.2 format response entry
 */
export interface HARResponse {
  status: number;
  statusText: string;
  httpVersion: string;
  cookies: HARCookie[];
  headers: HARNameValue[];
  content: HARContent;
  redirectURL: string;
  headersSize: number;
  bodySize: number;
}

/**
 * HAR name-value pair
 */
export interface HARNameValue {
  name: string;
  value: string;
  comment?: string;
}

/**
 * HAR cookie entry
 */
export interface HARCookie {
  name: string;
  value: string;
  path?: string;
  domain?: string;
  expires?: string;
  httpOnly?: boolean;
  secure?: boolean;
  comment?: string;
}

/**
 * HAR post data
 */
export interface HARPostData {
  mimeType: string;
  params?: HARParam[];
  text?: string;
  comment?: string;
}

/**
 * HAR parameter
 */
export interface HARParam {
  name: string;
  value?: string;
  fileName?: string;
  contentType?: string;
  comment?: string;
}

/**
 * HAR content
 */
export interface HARContent {
  size: number;
  compression?: number;
  mimeType: string;
  text?: string;
  encoding?: string;
  comment?: string;
}

/**
 * HAR timings
 */
export interface HARTimings {
  blocked?: number;
  dns?: number;
  connect?: number;
  send: number;
  wait: number;
  receive: number;
  ssl?: number;
  comment?: string;
}

/**
 * HAR entry (single request/response pair)
 */
export interface HAREntryFull {
  startedDateTime: string;
  time: number;
  request: HARRequest;
  response: HARResponse;
  cache: Record<string, unknown>;
  timings: HARTimings;
  serverIPAddress?: string;
  connection?: string;
  comment?: string;
}

/**
 * Complete HAR log structure
 */
export interface HARLogFull {
  log: {
    version: string;
    creator: {
      name: string;
      version: string;
    };
    browser?: {
      name: string;
      version: string;
    };
    pages?: HARPage[];
    entries: HAREntryFull[];
    comment?: string;
  };
}

/**
 * HAR page entry
 */
export interface HARPage {
  startedDateTime: string;
  id: string;
  title: string;
  pageTimings: {
    onContentLoad?: number;
    onLoad?: number;
    comment?: string;
  };
  comment?: string;
}

/**
 * Bug report artifacts collection
 */
export interface BugReportArtifacts {
  summary: string;
  har: string;
  curl: string;
  environment: string;
  consoleLogs: string;
  screenshot: Blob | null;
}

/**
 * Export progress callback
 */
export type ExportProgressCallback = (stage: string, progress: number) => void;

/**
 * Export result
 */
export interface ExportResult {
  success: boolean;
  filename?: string;
  error?: string;
}

/**
 * Screenshot capture result from service worker
 */
export interface ScreenshotResult {
  success: boolean;
  dataUrl?: string;
  error?: string;
}

/**
 * Message types for service worker communication
 */
export interface BugReportMessage {
  type: 'CAPTURE_SCREENSHOT' | 'GET_TAB_INFO';
  tabId?: number;
}

export interface BugReportResponse {
  success: boolean;
  data?: unknown;
  error?: string;
}

/**
 * Redaction configuration
 */
export interface RedactionConfig {
  headers: string[];
  bodyPatterns: RegExp[];
  redactedValue: string;
}

/**
 * Default redaction configuration
 */
export const DEFAULT_REDACTION_CONFIG: RedactionConfig = {
  headers: [
    'authorization',
    'cookie',
    'set-cookie',
    'x-api-key',
    'x-auth-token',
    'x-access-token',
    'api-key',
    'apikey',
    'token',
    'password',
    'secret',
    'credential',
    'bearer',
  ],
  bodyPatterns: [
    /("password"\s*:\s*)"[^"]*"/gi,
    /("token"\s*:\s*)"[^"]*"/gi,
    /("secret"\s*:\s*)"[^"]*"/gi,
    /("apiKey"\s*:\s*)"[^"]*"/gi,
    /("api_key"\s*:\s*)"[^"]*"/gi,
    /("access_token"\s*:\s*)"[^"]*"/gi,
    /("refresh_token"\s*:\s*)"[^"]*"/gi,
  ],
  redactedValue: '***REDACTED***',
};
