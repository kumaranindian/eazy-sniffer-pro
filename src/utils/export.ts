import { ApiCall, PostmanCollection, OpenAPISpec, HARLog, HAREntry } from '../types/apiTypes';
import { FormatUtils } from './format';
import { toHarTimings } from '../exporter/harGenerator';

export const ExportUtils = {
  toPostman(calls: ApiCall[]): PostmanCollection {
    const collection: PostmanCollection = {
      info: {
        name: 'API Sniffer Pro Export',
        schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
      },
      item: [],
    };

    calls.forEach((call) => {
      const urlObj = new URL(call.url);
      const queryParams = Array.from(urlObj.searchParams.entries()).map(([key, value]) => ({
        key,
        value,
      }));

      const item = {
        name: `${call.method} ${call.path}`,
        request: {
          method: call.method,
          header: Object.entries(call.requestHeaders).map(([key, value]) => ({ key, value })),
          body: call.requestBody
            ? {
                mode: 'raw',
                raw: JSON.stringify(call.requestBody, null, 2),
              }
            : undefined,
          url: {
            raw: call.url,
            protocol: urlObj.protocol.replace(':', ''),
            host: urlObj.hostname.split('.'),
            path: urlObj.pathname.split('/').filter((p) => p),
            query: queryParams.length > 0 ? queryParams : undefined,
          },
        },
        response: [],
      };

      collection.item.push(item);
    });

    return collection;
  },

  toOpenAPI(calls: ApiCall[]): OpenAPISpec {
    const spec: OpenAPISpec = {
      openapi: '3.0.0',
      info: {
        title: 'API Sniffer Pro Export',
        version: '1.0.0',
        description: 'API documentation generated from captured requests',
      },
      servers: [],
      paths: {},
    };

    // Extract unique base URLs
    const baseUrls = new Set<string>();
    calls.forEach((call) => {
      baseUrls.add(call.baseUrl);
    });
    spec.servers = Array.from(baseUrls).map((url) => ({ url }));

    // Group calls by path and method
    calls.forEach((call) => {
      const path = call.path || '/';
      if (!spec.paths[path]) {
        spec.paths[path] = {};
      }

      const method = call.method.toLowerCase();
      spec.paths[path][method] = {
        summary: `${call.method} ${path}`,
        parameters: Object.entries(call.queryParams).map(([name, value]) => ({
          name,
          in: 'query',
          schema: { type: 'string' },
          example: value,
        })),
        requestBody: call.requestBody
          ? {
              content: {
                'application/json': {
                  schema: { type: 'object' },
                  example: call.requestBody,
                },
              },
            }
          : undefined,
        responses: {
          [call.status]: {
            description: call.statusText,
            content: call.responseBody
              ? {
                  'application/json': {
                    schema: { type: 'object' },
                    example: call.responseBody,
                  },
                }
              : undefined,
          },
        },
      };
    });

    return spec;
  },

  toMarkdown(calls: ApiCall[]): string {
    let markdown = '# API Documentation\n\n';
    markdown += `Generated: ${new Date().toISOString()}\n\n`;
    markdown += `Total Requests: ${calls.length}\n\n`;

    const grouped = FormatUtils.groupByDomain(calls);

    Object.entries(grouped).forEach(([domain, domainCalls]) => {
      markdown += `## ${domain}\n\n`;

      domainCalls.forEach((call) => {
        markdown += `### ${call.method} ${call.path}\n\n`;
        markdown += `**URL:** \`${call.url}\`\n\n`;
        markdown += `**Status:** ${call.status} ${call.statusText}\n\n`;
        markdown += `**Duration:** ${FormatUtils.formatDuration(call.duration)}\n\n`;

        if (Object.keys(call.queryParams).length > 0) {
          markdown += '**Query Parameters:**\n\n';
          markdown += '| Parameter | Value |\n';
          markdown += '|-----------|-------|\n';
          Object.entries(call.queryParams).forEach(([key, value]) => {
            markdown += `| ${key} | ${value} |\n`;
          });
          markdown += '\n';
        }

        if (Object.keys(call.requestHeaders).length > 0) {
          markdown += '**Request Headers:**\n\n';
          markdown += '```json\n';
          markdown += JSON.stringify(call.requestHeaders, null, 2);
          markdown += '\n```\n\n';
        }

        if (call.requestBody) {
          markdown += '**Request Body:**\n\n';
          markdown += '```json\n';
          markdown += JSON.stringify(call.requestBody, null, 2);
          markdown += '\n```\n\n';
        }

        if (call.responseBody) {
          markdown += '**Response Body:**\n\n';
          markdown += '```json\n';
          markdown += JSON.stringify(call.responseBody, null, 2);
          markdown += '\n```\n\n';
        }

        markdown += '---\n\n';
      });
    });

    return markdown;
  },

  toHAR(calls: ApiCall[]): HARLog {
    const entries: HAREntry[] = calls.map((call) => ({
      startedDateTime: FormatUtils.formatDate(call.timestamp),
      time: call.duration,
      request: {
        method: call.method,
        url: call.url,
        httpVersion: call.httpVersion || 'HTTP/1.1',
        headers: FormatUtils.objectToHeaders(call.requestHeaders),
        queryString: Object.entries(call.queryParams).map(([name, value]) => ({
          name,
          value,
        })),
        postData: call.requestBody
          ? {
              mimeType: 'application/json',
              text: JSON.stringify(call.requestBody),
            }
          : undefined,
      },
      response: {
        status: call.status,
        statusText: call.statusText,
        httpVersion: call.httpVersion || 'HTTP/1.1',
        headers: call.responseHeaders
          ? FormatUtils.objectToHeaders(call.responseHeaders)
          : [],
        content: {
          size: call.size || 0,
          mimeType: call.mimeType || 'application/json',
          text:
            call.responseBody == null
              ? undefined
              : typeof call.responseBody === 'string'
                ? call.responseBody
                : JSON.stringify(call.responseBody),
          ...(call.responseBodyEncoding === 'base64' ? { encoding: 'base64' } : {}),
        },
      },
      cache: {},
      timings: toHarTimings(call),
    }));

    return {
      log: {
        version: '1.2',
        creator: {
          name: 'API Sniffer Pro',
          version: chrome.runtime.getManifest().version,
        },
        entries,
      },
    };
  },

  toJSON(calls: ApiCall[]): string {
    return JSON.stringify(calls, null, 2);
  },

  downloadFile(content: string, filename: string, mimeType: string = 'application/json'): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  exportPostman(calls: ApiCall[]): void {
    const collection = this.toPostman(calls);
    const content = JSON.stringify(collection, null, 2);
    this.downloadFile(content, 'api-sniffer-postman.json', 'application/json');
  },

  exportOpenAPI(calls: ApiCall[]): void {
    const spec = this.toOpenAPI(calls);
    const content = JSON.stringify(spec, null, 2);
    this.downloadFile(content, 'api-sniffer-openapi.json', 'application/json');
  },

  exportMarkdown(calls: ApiCall[]): void {
    const markdown = this.toMarkdown(calls);
    this.downloadFile(markdown, 'api-sniffer-docs.md', 'text/markdown');
  },

  exportHAR(calls: ApiCall[]): void {
    const har = this.toHAR(calls);
    const content = JSON.stringify(har, null, 2);
    this.downloadFile(content, 'api-sniffer.har', 'application/json');
  },

  exportJSON(calls: ApiCall[]): void {
    const content = this.toJSON(calls);
    this.downloadFile(content, 'api-sniffer-raw.json', 'application/json');
  },
};
