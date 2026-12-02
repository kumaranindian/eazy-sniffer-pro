import React, { useMemo, useState } from 'react';
import { ApiCall } from '../../../types/apiTypes';
import { ChangeStatus, compareCalls, summarizeComparison } from '../../../analysis/compare';
import { PerfSettings } from '../../../analysis/perfSettings';
import { FormatUtils } from '../../../utils/format';

const STATUS: Record<ChangeStatus, { label: string; cls: string }> = {
  regressed: { label: 'Regressed', cls: 'bg-red-100 text-red-700' },
  improved: { label: 'Improved', cls: 'bg-green-100 text-green-700' },
  new: { label: 'New', cls: 'bg-blue-100 text-blue-700' },
  removed: { label: 'Removed', cls: 'bg-gray-100 text-gray-600' },
  unchanged: { label: 'Unchanged', cls: 'text-gray-500' },
  'too-few-calls': { label: 'Too few calls', cls: 'text-gray-400' },
};

const ms = (v: number | undefined) => (v === undefined || !Number.isFinite(v) ? '—' : FormatUtils.formatDuration(v));
const signed = (v: number | undefined, unit: string) =>
  v === undefined || !Number.isFinite(v) ? '—' : `${v > 0 ? '+' : ''}${Math.round(v)}${unit}`;

export const ComparisonTable: React.FC<{
  baseLabel: string;
  targetLabel: string;
  baseCalls: ApiCall[];
  targetCalls: ApiCall[];
  settings: PerfSettings;
}> = ({ baseLabel, targetLabel, baseCalls, targetCalls, settings }) => {
  const [showUnchanged, setShowUnchanged] = useState(false);
  const rows = useMemo(() => compareCalls(baseCalls, targetCalls, settings), [baseCalls, targetCalls, settings]);
  const summary = summarizeComparison(rows);
  const visible = showUnchanged ? rows : rows.filter((r) => r.status !== 'unchanged' && r.status !== 'too-few-calls');

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-2 text-xs">
        <span className="text-gray-600">
          <b>{baseLabel}</b> → <b>{targetLabel}</b>:
        </span>
        <span className="text-red-600 font-semibold">{summary.regressed} regressed</span>
        <span className="text-green-600 font-semibold">{summary.improved} improved</span>
        <span className="text-blue-600">{summary.added} new</span>
        <span className="text-gray-500">{summary.removed} removed</span>
        <span className="text-gray-400">{summary.unchanged} unchanged</span>
        <label className="ml-auto flex items-center gap-1 text-gray-600">
          <input type="checkbox" checked={showUnchanged} onChange={(e) => setShowUnchanged(e.target.checked)} />
          Show unchanged
        </label>
      </div>
      <div className="text-[11px] text-gray-500 mb-2">
        Regressed means p95 grew by at least 20% and 100ms, or the error rate by 5 points. Browser timings vary, so
        compare captures of the same flow made under similar conditions.
      </div>
      {visible.length === 0 ? (
        <div className="p-4 text-center text-gray-500 border rounded">
          No significant differences{rows.length ? '' : ': neither side has any requests'}.
        </div>
      ) : (
        <table className="w-full text-xs border">
          <thead className="bg-gray-100">
            <tr>
              <th className="px-2 py-1.5 text-left">Endpoint</th>
              <th className="px-2 py-1.5 text-left">Change</th>
              <th className="px-2 py-1.5 text-right">p95 before</th>
              <th className="px-2 py-1.5 text-right">p95 after</th>
              <th className="px-2 py-1.5 text-right">Δ p95</th>
              <th className="px-2 py-1.5 text-right">Δ median</th>
              <th className="px-2 py-1.5 text-right">Errors before → after</th>
              <th className="px-2 py-1.5 text-right">Calls</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((r) => (
              <tr key={r.key} className="border-t" title={r.reasons.join('; ')}>
                <td className="px-2 py-1.5 font-mono break-all">
                  <span className="font-semibold mr-1">{r.method}</span>
                  <span className="text-gray-400">{r.host}</span>
                  {r.pathPattern}
                  {r.operation && <span className="ml-1 text-purple-600">#{r.operation}</span>}
                </td>
                <td className="px-2 py-1.5">
                  <span className={`px-1.5 py-0.5 rounded ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span>
                  {r.reasons.length > 0 && <div className="text-[10px] text-gray-500 mt-0.5">{r.reasons.join('; ')}</div>}
                </td>
                <td className="px-2 py-1.5 text-right">{ms(r.base?.p95)}</td>
                <td className="px-2 py-1.5 text-right">{ms(r.current?.p95)}</td>
                <td
                  className={`px-2 py-1.5 text-right ${
                    r.status === 'regressed' ? 'text-red-600 font-semibold' : r.status === 'improved' ? 'text-green-600 font-semibold' : ''
                  }`}
                >
                  {signed(r.p95Delta, 'ms')}
                </td>
                <td className="px-2 py-1.5 text-right">{signed(r.medianDelta, 'ms')}</td>
                <td className="px-2 py-1.5 text-right">
                  {r.base ? `${Math.round(r.base.errorRate * 100)}%` : '—'} → {r.current ? `${Math.round(r.current.errorRate * 100)}%` : '—'}
                </td>
                <td className="px-2 py-1.5 text-right">
                  {r.base?.count ?? 0} → {r.current?.count ?? 0}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};
