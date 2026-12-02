import React, { useMemo, useState } from 'react';
import { ApiCall } from '../../../types/apiTypes';
import { axisTicks, layoutWaterfall, WaterfallPhase } from '../../../analysis/waterfall';
import { classifyDuration, PerfSettings } from '../../../analysis/perfSettings';
import { isTimedRequest } from '../../../analysis/stats';
import { FormatUtils } from '../../../utils/format';

const PHASE_STYLE: Record<WaterfallPhase, { color: string; label: string }> = {
  blocked: { color: 'bg-gray-300', label: 'Queued' },
  dns: { color: 'bg-teal-500', label: 'DNS' },
  connect: { color: 'bg-orange-400', label: 'Connect + TLS' },
  send: { color: 'bg-gray-500', label: 'Send' },
  wait: { color: 'bg-green-500', label: 'Server wait' },
  receive: { color: 'bg-blue-500', label: 'Download' },
  total: { color: 'bg-indigo-400', label: 'Total (no breakdown)' },
};

type Range = 'all' | 'page' | 'last30';
const MAX_ROWS = 500;
const LABEL_WIDTH = 280;

export const Waterfall: React.FC<{
  calls: ApiCall[];
  settings: PerfSettings;
  onSelectCall: (call: ApiCall) => void;
}> = ({ calls, settings, onSelectCall }) => {
  const [range, setRange] = useState<Range>('page');

  const visible = useMemo(() => {
    const timed = calls.filter(isTimedRequest);
    if (timed.length === 0) return timed;
    if (range === 'page') {
      // The most recent page load: calls made from the same page URL as the latest call.
      const latest = timed.reduce((a, b) => (b.timestamp > a.timestamp ? b : a));
      return latest.pageUrl ? timed.filter((c) => c.pageUrl === latest.pageUrl) : timed;
    }
    if (range === 'last30') {
      const newest = Math.max(...timed.map((c) => c.timestamp));
      return timed.filter((c) => c.timestamp >= newest - 30_000);
    }
    return timed;
  }, [calls, range]);

  const layout = useMemo(() => layoutWaterfall(visible.slice(-MAX_ROWS)), [visible]);
  const ticks = useMemo(() => axisTicks(layout.span), [layout.span]);
  const pct = (ms: number) => (layout.span > 0 ? (ms / layout.span) * 100 : 0);

  return (
    <div className="text-xs">
      <div className="sticky top-0 z-10 bg-white">
      <div className="flex items-center gap-3 px-3 py-2 border-b flex-wrap">
        <span className="text-gray-600">Show</span>
        {([
          ['page', 'Current page'],
          ['last30', 'Last 30 seconds'],
          ['all', 'Whole session'],
        ] as Array<[Range, string]>).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setRange(id)}
            className={`px-2 py-0.5 rounded border ${range === id ? 'bg-blue-500 text-white border-blue-600' : 'bg-white text-gray-700'}`}
          >
            {label}
          </button>
        ))}
        <span className="text-gray-400">
          {layout.rows.length} calls over {FormatUtils.formatDuration(layout.span)}
          {visible.length > MAX_ROWS && ` (latest ${MAX_ROWS} of ${visible.length})`}
        </span>
        <div className="ml-auto flex items-center gap-2 flex-wrap">
          {(['blocked', 'dns', 'connect', 'send', 'wait', 'receive'] as WaterfallPhase[]).map((p) => (
            <span key={p} className="flex items-center gap-1 text-gray-600">
              <span className={`inline-block w-3 h-2 rounded-sm ${PHASE_STYLE[p].color}`} />
              {PHASE_STYLE[p].label}
            </span>
          ))}
        </div>
      </div>

      {/* Axis */}
      <div className="flex border-b bg-gray-50">
        <div style={{ width: LABEL_WIDTH }} className="shrink-0 px-2 py-1 text-gray-500">Request</div>
        <div className="relative flex-1 h-6 mr-16">
          {ticks.map((t) => (
            <span key={t} className="absolute top-1 -translate-x-1/2 text-gray-400" style={{ left: `${pct(t)}%` }}>
              {FormatUtils.formatDuration(t)}
            </span>
          ))}
        </div>
      </div>
      </div>

      {layout.rows.map(({ call, offset, segments }) => {
        const speed = classifyDuration(call.duration, settings);
        const failed = call.status === 0 || call.status >= 400;
        return (
          <div
            key={call.id}
            onClick={() => onSelectCall(call)}
            className="flex items-center border-b hover:bg-blue-50 cursor-pointer"
            title={`${call.method} ${call.url}\n${call.status} · ${FormatUtils.formatDuration(call.duration)} · started +${FormatUtils.formatDuration(offset)}`}
          >
            <div style={{ width: LABEL_WIDTH }} className="shrink-0 px-2 py-1 truncate font-mono">
              <span className={failed ? 'text-red-600' : 'text-gray-500'}>{call.status || 'ERR'}</span>{' '}
              <span className="font-semibold">{call.method}</span> {call.path || call.url}
            </div>
            <div className="relative flex-1 h-5">
              {ticks.map((t) => (
                <span key={t} className="absolute top-0 bottom-0 border-l border-gray-100" style={{ left: `${pct(t)}%` }} />
              ))}
              <div
                className={`absolute top-1 bottom-1 flex rounded-sm overflow-hidden ${
                  speed === 'critical' ? 'ring-2 ring-red-500' : speed === 'slow' ? 'ring-2 ring-orange-400' : ''
                }`}
                style={{ left: `${pct(offset)}%`, width: `max(2px, ${pct(Math.max(0, call.duration))}%)` }}
              >
                {segments.map((s) => (
                  <div
                    key={s.phase}
                    className={PHASE_STYLE[s.phase].color}
                    style={{ width: call.duration > 0 ? `${(s.length / call.duration) * 100}%` : '100%' }}
                    title={`${PHASE_STYLE[s.phase].label}: ${FormatUtils.formatDuration(s.length)}`}
                  />
                ))}
              </div>
            </div>
            <div
              className={`w-16 shrink-0 text-right pr-2 ${
                speed === 'critical' ? 'text-red-600 font-semibold' : speed === 'slow' ? 'text-orange-600 font-semibold' : 'text-gray-500'
              }`}
            >
              {FormatUtils.formatDuration(call.duration)}
            </div>
          </div>
        );
      })}
    </div>
  );
};
