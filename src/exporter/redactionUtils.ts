/**
 * Redaction Utilities for Bug Report Exporter
 * Handles sensitive data redaction before export
 */

import { DEFAULT_REDACTION_CONFIG, RedactionConfig } from '../types/exporter';
import type { ApiCall } from '../types/apiTypes';

/**
 * Check if a header name should be redacted
 */
export function isSensitiveHeader(
  headerName: string,
  config: RedactionConfig = DEFAULT_REDACTION_CONFIG
): boolean {
  const lowerName = headerName.toLowerCase();
  return config.headers.some(
    (sensitive) =>
      lowerName === sensitive.toLowerCase() ||
      lowerName.includes(sensitive.toLowerCase())
  );
}

/**
 * Redact sensitive headers from a headers object
 */
export function redactHeaders(
  headers: Record<string, string>,
  config: RedactionConfig = DEFAULT_REDACTION_CONFIG
): Record<string, string> {
  const redacted: Record<string, string> = {};

  for (const [key, value] of Object.entries(headers)) {
    if (isSensitiveHeader(key, config)) {
      redacted[key] = config.redactedValue;
    } else {
      redacted[key] = value;
    }
  }

  return redacted;
}

/**
 * Redact sensitive headers from an array of name-value pairs
 */
export function redactHeadersArray(
  headers: Array<{ name: string; value: string }>,
  config: RedactionConfig = DEFAULT_REDACTION_CONFIG
): Array<{ name: string; value: string }> {
  return headers.map((header) => ({
    name: header.name,
    value: isSensitiveHeader(header.name, config)
      ? config.redactedValue
      : header.value,
  }));
}

/**
 * Redact sensitive data from request/response body
 */
export function redactBody(
  body: string | undefined,
  config: RedactionConfig = DEFAULT_REDACTION_CONFIG
): string | undefined {
  if (!body) return body;

  let redactedBody = body;

  for (const pattern of config.bodyPatterns) {
    redactedBody = redactedBody.replace(pattern, `$1"${config.redactedValue}"`);
  }

  return redactedBody;
}

/**
 * Redact sensitive data from a JSON object body
 */
export function redactJsonBody(
  body: unknown,
  config: RedactionConfig = DEFAULT_REDACTION_CONFIG
): unknown {
  if (!body) return body;
  // String bodies stay strings (previously a non-JSON string failed JSON.parse and came back unredacted).
  if (typeof body === 'string') return redactBody(body, config);

  try {
    const redactedStr = redactBody(JSON.stringify(body), config);
    return redactedStr ? JSON.parse(redactedStr) : body;
  } catch {
    return body;
  }
}

const SENSITIVE_QUERY_PARAMS = ['token', 'key', 'apikey', 'api_key', 'access_token', 'password', 'secret'];

/**
 * Returns a copy of an API call with credentials removed from headers, bodies, URL and query
 * parameters. Used for every export unless the user turns redaction off.
 */
export function redactApiCall(call: ApiCall, config: RedactionConfig = DEFAULT_REDACTION_CONFIG): ApiCall {
  const queryParams: Record<string, string> = {};
  for (const [name, value] of Object.entries(call.queryParams || {})) {
    queryParams[name] = SENSITIVE_QUERY_PARAMS.includes(name.toLowerCase()) ? config.redactedValue : value;
  }
  return {
    ...call,
    url: redactUrl(call.url, SENSITIVE_QUERY_PARAMS, config.redactedValue),
    queryParams,
    requestHeaders: redactHeaders(call.requestHeaders || {}, config),
    responseHeaders: call.responseHeaders ? redactHeaders(call.responseHeaders, config) : call.responseHeaders,
    requestBody: redactJsonBody(call.requestBody, config),
    responseBody:
      call.responseBodyEncoding === 'base64' ? call.responseBody : redactJsonBody(call.responseBody, config),
  };
}

/**
 * Redact URL query parameters that may contain sensitive data
 */
export function redactUrl(
  url: string,
  sensitiveParams: string[] = ['token', 'key', 'apikey', 'api_key', 'access_token', 'password', 'secret'],
  redactedValue: string = '***REDACTED***'
): string {
  try {
    const urlObj = new URL(url);
    const params = new URLSearchParams(urlObj.search);

    for (const param of sensitiveParams) {
      if (params.has(param)) {
        params.set(param, redactedValue);
      }
    }

    urlObj.search = params.toString();
    return urlObj.toString();
  } catch {
    return url;
  }
}

/**
 * Create a custom redaction config with additional headers
 */
export function createRedactionConfig(
  additionalHeaders: string[] = [],
  additionalPatterns: RegExp[] = []
): RedactionConfig {
  return {
    headers: [...DEFAULT_REDACTION_CONFIG.headers, ...additionalHeaders],
    bodyPatterns: [...DEFAULT_REDACTION_CONFIG.bodyPatterns, ...additionalPatterns],
    redactedValue: DEFAULT_REDACTION_CONFIG.redactedValue,
  };
}
