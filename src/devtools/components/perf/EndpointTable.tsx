import React, { useMemo, useState } from 'react';
import { EndpointStats } from '../../../analysis/stats';
import { classifyDuration, PerfSettings } from '../../../analysis/perfSettings';
import { FormatUtils } from '../../../utils/format';

type SortKey = 'key' | 'count' | 'median' | 'p95' | 'p99' | 'max' | 'medianWait' | 'errorRate' | 'avgSize' | 'totalTransfer';

const COLUMNS: Array<{ key: SortKey; label: string; title?: string; numeric?: boolean }> = [
  { key: 'key', label: 'Endpoint' },
  { key: 'count', label: 'Calls', numeric: true },
  { key: 'median', label: 'Median', numeric: true },
  { key: 'p95', label: 'p95', numeric: true, title: '95% of calls finished within this time' },
  { key: 'p99', label: 'p99', numeric: true, title: '99% of calls finished within this time' },
  { key: 'max', label: 'Max', numeric: true },
  { key: 'medianWait', label: 'Server wait', numeric: true, title: 'Median time to first byte: time spent waiting for the server' },
  { key: 'errorRate', label: 'Errors', numeric: true },
  { key: 'avgSize', label: 'Avg size', numeric: true },
  { key: 'totalTransfer', label: 'Transferred', numeric: true },
];

const TONE = {
  ok: 'text-gray-800',
  slow: 'text-orange-600 font-semibold',
  critical: 'text-red-600 font-semibold',
};

export const EndpointTable: React.FC<{
  endpoints: EndpointStats[];
  settings: PerfSettings;
  onShowCalls: (label: string, callIds: string[]) => void;
}> = ({ endpoints, settings, onShowCalls }) => {
  const [sortKey, setSortKey] = useState<SortKey>('p95');
  const [descending, setDescending] = useState(true);

  const sorted = useMemo(() => {
    const value = (e: EndpointStats) => {
      const v = e[sortKey];
      return typeof v === 'string' ? v : v ?? -1;
    };
    return [...endpoints].sort((a, b) => {
      const va = value(a);
      const vb = value(b);
      const cmp = typeof va === 'string' && typeof vb === 'string' ? va.localeCompare(vb) : (va as number) - (vb as number);
      return descending ? -cmp : cmp;
    });
  }, [endpoints, sortKey, descending]);

  const sortBy = (key: SortKey) => {
    if (key === sortKey) setDescending((d) => !d);
    else {
      setSortKey(key);
      setDescending(key !== 'key');
    }
  };

  const duration = (ms: number) => (
    <span className={TONE[classifyDuration(ms, settings)]}>{FormatUtils.formatDuration(ms)}</span>
  );

  return (
    <table className="w-full text-xs">
      <thead className="sticky top-0 bg-gray-100 z-10">
        <tr>
          {COLUMNS.map((c) => (
            <th
              key={c.key}
              onClick={() => sortBy(c.key)}
              title={c.title}
              className={`px-2 py-2 border-b font-semibold text-gray-600 cursor-pointer select-none whitespace-nowrap ${
                c.numeric ? 'text-right' : 'text-left'
              }`}
            >
              {c.label}
              {sortKey === c.key ? (descending ? ' ↓' : ' ↑') : ''}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {sorted.map((e) => (
          <tr
            key={e.key}
            onClick={() => onShowCalls(e.key, e.callIds)}
            className="border-b hover:bg-blue-50 cursor-pointer"
            title="Show these calls in the Requests view"
          >
            <td className="px-2 py-1.5 font-mono max-w-md">
              <div className="truncate">
                <span className="font-semibold mr-1">{e.method}</span>
                <span className="text-gray-400">{e.host}</span>
                {e.pathPattern}
                {e.operation && <span className="ml-1 text-purple-600">#{e.operation}</span>}
              </div>
            </td>
            <td className="px-2 py-1.5 text-right">{e.count}</td>
            <td className="px-2 py-1.5 text-right">{duration(e.median)}</td>
            <td className="px-2 py-1.5 text-right">{duration(e.p95)}</td>
            <td className="px-2 py-1.5 text-right">{duration(e.p99)}</td>
            <td className="px-2 py-1.5 text-right">{duration(e.max)}</td>
            <td className="px-2 py-1.5 text-right">
              {e.medianWait !== undefined ? FormatUtils.formatDuration(e.medianWait) : '—'}
            </td>
            <td className={`px-2 py-1.5 text-right ${e.errorCount ? 'text-red-600 font-semibold' : 'text-gray-400'}`}>
              {e.errorCount ? `${e.errorCount} (${Math.round(e.errorRate * 100)}%)` : '0'}
            </td>
            <td className="px-2 py-1.5 text-right">{e.avgSize !== undefined ? FormatUtils.formatBytes(e.avgSize) : '—'}</td>
            <td className="px-2 py-1.5 text-right">{FormatUtils.formatBytes(e.totalTransfer)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
};
