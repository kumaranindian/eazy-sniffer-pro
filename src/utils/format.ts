import { ApiCall } from '../types/apiTypes';

export const FormatUtils = {
  formatBytes(bytes?: number): string {
    if (!bytes || bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  },

  formatDuration(ms: number): string {
    if (ms < 1000) return `${ms.toFixed(0)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  },

  formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp);
    const timeStr = date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const ms = date.getMilliseconds().toString().padStart(3, '0');
    return `${timeStr}.${ms}`;
  },

  formatDate(timestamp: number): string {
    const date = new Date(timestamp);
    return date.toISOString();
  },

  parseUrl(url: string): { baseUrl: string; path: string; queryParams: Record<string, string> } {
    try {
      const urlObj = new URL(url);
      const queryParams: Record<string, string> = {};
      urlObj.searchParams.forEach((value, key) => {
        queryParams[key] = value;
      });

      return {
        baseUrl: `${urlObj.protocol}//${urlObj.host}`,
        path: urlObj.pathname,
        queryParams,
      };
    } catch (error) {
      return {
        baseUrl: url,
        path: '',
        queryParams: {},
      };
    }
  },

  getDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch (error) {
      return url;
    }
  },

  prettyPrintJson(obj: any): string {
    try {
      return JSON.stringify(obj, null, 2);
    } catch (error) {
      return String(obj);
    }
  },

  parseJson(str: string): any {
    try {
      return JSON.parse(str);
    } catch (error) {
      return str;
    }
  },

  objectToHeaders(obj: Record<string, string>): Array<{ name: string; value: string }> {
    return Object.entries(obj).map(([name, value]) => ({ name, value }));
  },

  getMethodColor(method: string): string {
    const colors: Record<string, string> = {
      GET: 'text-green-600 bg-green-50 border-green-200',
      POST: 'text-blue-600 bg-blue-50 border-blue-200',
      PUT: 'text-yellow-600 bg-yellow-50 border-yellow-200',
      DELETE: 'text-red-600 bg-red-50 border-red-200',
      PATCH: 'text-purple-600 bg-purple-50 border-purple-200',
      OPTIONS: 'text-gray-600 bg-gray-50 border-gray-200',
      HEAD: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    };
    return colors[method.toUpperCase()] || 'text-gray-600 bg-gray-50 border-gray-200';
  },

  getStatusColor(status: number): string {
    if (status >= 200 && status < 300) return 'text-green-600 bg-green-50 border-green-200';
    if (status >= 300 && status < 400) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (status >= 400 && status < 500) return 'text-orange-600 bg-orange-50 border-orange-200';
    if (status >= 500) return 'text-red-600 bg-red-50 border-red-200';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  },

  filterApiCalls(
    calls: ApiCall[],
    filters: {
      method?: string[];
      domain?: string;
      statusRange?: { min: number; max: number };
      urlSubstring?: string;
      bodySubstring?: string;
    }
  ): ApiCall[] {
    return calls.filter((call) => {
      if (filters.method && filters.method.length > 0) {
        if (!filters.method.includes(call.method.toUpperCase())) return false;
      }

      if (filters.domain) {
        const domain = this.getDomain(call.url);
        if (!domain.includes(filters.domain)) return false;
      }

      if (filters.statusRange) {
        if (call.status < filters.statusRange.min || call.status > filters.statusRange.max) {
          return false;
        }
      }

      if (filters.urlSubstring) {
        if (!call.url.toLowerCase().includes(filters.urlSubstring.toLowerCase())) {
          return false;
        }
      }

      if (filters.bodySubstring) {
        const bodyStr = JSON.stringify(call.requestBody || call.responseBody || '').toLowerCase();
        if (!bodyStr.includes(filters.bodySubstring.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  },

  sortApiCalls(
    calls: ApiCall[],
    field: 'timestamp' | 'duration' | 'status' | 'url',
    order: 'asc' | 'desc'
  ): ApiCall[] {
    const sorted = [...calls].sort((a, b) => {
      let comparison = 0;
      switch (field) {
        case 'timestamp':
          comparison = a.timestamp - b.timestamp;
          break;
        case 'duration':
          comparison = a.duration - b.duration;
          break;
        case 'status':
          comparison = a.status - b.status;
          break;
        case 'url':
          comparison = a.url.localeCompare(b.url);
          break;
      }
      return order === 'asc' ? comparison : -comparison;
    });
    return sorted;
  },

  groupByDomain(calls: ApiCall[]): Record<string, ApiCall[]> {
    const grouped: Record<string, ApiCall[]> = {};
    calls.forEach((call) => {
      const domain = this.getDomain(call.url);
      if (!grouped[domain]) {
        grouped[domain] = [];
      }
      grouped[domain].push(call);
    });
    return grouped;
  },
};
