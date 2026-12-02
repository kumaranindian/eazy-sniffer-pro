/** How the request was issued, from Chrome's HAR `_resourceType`. */
export type ApiResourceType = 'fetch' | 'xhr' | 'websocket' | 'eventsource' | 'other';

/**
 * Network timing phases in milliseconds, as reported by Chrome DevTools (HAR 1.2).
 * -1 means the phase does not apply (e.g. a reused connection has no dns/connect).
 * `ssl` is already included in `connect`.
 */
export interface NetworkTimings {
  blocked: number;
  dns: number;
  connect: number;
  ssl: number;
  send: number;
  wait: number;
  receive: number;
}

export interface ApiCall {
  id: string;
  timestamp: number;
  method: string;
  url: string;
  baseUrl: string;
  path: string;
  queryParams: Record<string, string>;
  requestHeaders: Record<string, string>;
  requestBody?: any;
  responseHeaders?: Record<string, string>;
  responseBody?: any;
  /** Set when responseBody holds base64 (binary content). */
  responseBodyEncoding?: 'base64';
  status: number;
  statusText: string;
  /** Total time in ms, from request start to the last byte received. */
  duration: number;
  tabId: number;
  /** Decoded response body size in bytes. */
  size?: number;
  /** Bytes received over the network, headers included. 0 when served from cache. */
  transferSize?: number;
  type?: 'http' | 'websocket';
  resourceType?: ApiResourceType;
  timings?: NetworkTimings;
  httpVersion?: string;
  mimeType?: string;
  fromCache?: boolean;
  serverIPAddress?: string;
  /** URL of the page that made the request. */
  pageUrl?: string;
  websocketMessages?: WebSocketMessage[];
  initiator?: string;
}

export interface WebSocketMessage {
  id: string;
  timestamp: number;
  direction: 'sent' | 'received';
  data: string;
  type: 'text' | 'binary';
}

export interface FilterOptions {
  method?: string[];
  domain?: string;
  statusRange?: { min: number; max: number };
  urlSubstring?: string;
  bodySubstring?: string;
}

export interface SortOptions {
  field: 'timestamp' | 'duration' | 'status' | 'url';
  order: 'asc' | 'desc';
}

export interface ExportFormat {
  type: 'postman' | 'openapi' | 'markdown' | 'har' | 'json';
  data: any;
}

export interface CodeSnippet {
  language: 'curl' | 'javascript' | 'axios' | 'python' | 'java';
  code: string;
}

export interface PostmanCollection {
  info: {
    name: string;
    schema: string;
  };
  item: PostmanItem[];
}

export interface PostmanItem {
  name: string;
  request: {
    method: string;
    header: Array<{ key: string; value: string }>;
    body?: {
      mode: string;
      raw?: string;
    };
    url: {
      raw: string;
      protocol: string;
      host: string[];
      path: string[];
      query?: Array<{ key: string; value: string }>;
    };
  };
  response: any[];
}

export interface OpenAPISpec {
  openapi: string;
  info: {
    title: string;
    version: string;
    description: string;
  };
  servers: Array<{ url: string }>;
  paths: Record<string, any>;
}

export interface HARLog {
  log: {
    version: string;
    creator: {
      name: string;
      version: string;
    };
    entries: HAREntry[];
  };
}

export interface HAREntry {
  startedDateTime: string;
  time: number;
  request: {
    method: string;
    url: string;
    httpVersion: string;
    headers: Array<{ name: string; value: string }>;
    queryString: Array<{ name: string; value: string }>;
    postData?: {
      mimeType: string;
      text: string;
    };
  };
  response: {
    status: number;
    statusText: string;
    httpVersion: string;
    headers: Array<{ name: string; value: string }>;
    content: {
      size: number;
      mimeType: string;
      text?: string;
      encoding?: string;
    };
  };
  cache: {};
  timings: {
    blocked?: number;
    dns?: number;
    connect?: number;
    ssl?: number;
    send: number;
    wait: number;
    receive: number;
  };
}
