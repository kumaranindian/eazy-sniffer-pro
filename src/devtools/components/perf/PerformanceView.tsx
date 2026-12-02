import React, { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, Clock, FileText, Settings } from 'lucide-react';
import { ApiCall } from '../../../types/apiTypes';
import { computeEndpointStats, summarize } from '../../../analysis/stats';
import { detectIssues } from '../../../analysis/insights';
import { PerfSettings, sanitizePerfSettings } from '../../../analysis/perfSettings';
import { FormatUtils } from '../../../utils/format';
import { EndpointTable } from './EndpointTable';
import { Waterfall } from './Waterfall';
import { IssuesList } from './IssuesList';

interface PerformanceViewProps {
  calls: ApiCall[];
  settings: PerfSettings;
  onSettingsChange: (settings: PerfSettings) => void;
  /** Show these calls in the Requests view. */
  onShowCalls: (label: string, callIds: string[]) => void;
  /** Open one call's details in the Requests view. */
  onSelectCall: (call: ApiCall) => void;
  /** Download a standalone HTML report of these calls. */
  onDownloadReport: () => void;
}

type SubTab = 'endpoints' | 'waterfall' | 'issues';

const fmtMs = (value: number) => (Number.isFinite(value) ? FormatUtils.formatDuration(value) : '—');

export const PerformanceView: React.FC<PerformanceViewProps> = ({
  calls,
  settings,
  onSettingsChange,
  onShowCalls,
  onSelectCall,
  onDownloadReport,
}) => {
  const [tab, setTab] = useState<SubTab>('endpoints');
  const [showSettings, setShowSettings] = useState(false);

  const endpoints = useMemo(() => computeEndpointStats(calls, settings), [calls, settings]);
  const summary = useMemo(() => summarize(calls, endpoints, settings), [calls, endpoints, settings]);
  const issues = useMemo(() => detectIssues(calls, endpoints, settings), [calls, endpoints, settings]);
  const highIssues = issues.filter((i) => i.severity === 'high').length;

  const stat = (label: string, value: React.ReactNode, tone = 'text-gray-800') => (
    <div className="px-3 py-1.5 border-r last:border-r-0">
      <div className="text-[10px] uppercase tracking-wide text-gray-500">{label}</div>
      <div className={`text-sm font-semibold ${tone}`}>{value}</div>
    </div>
  );

  const tabButton = (id: SubTab, label: string, icon: React.ReactNode, badge?: React.ReactNode) => (
    <button
      onClick={() => setTab(id)}
      className={`px-4 py-2 text-sm font-medium flex items-center gap-1.5 ${
        tab === id ? 'border-b-2 border-blue-500 text-blue-600' : 'text-gray-600 hover:text-gray-800'
      }`}
    >
      {icon}
      {label}
      {badge}
    </button>
  );

  return (
    <div className="flex flex-col flex-1 overflow-hidden bg-white">
      {/* Summary */}
      <div className="flex items-stretch border-b bg-gray-50 overflow-x-auto">
        {stat('Requests', summary.requestCount)}
        {stat('Endpoints', summary.endpointCount)}
        {stat('Median', fmtMs(summary.median))}
        {stat('p95', fmtMs(summary.p95), summary.p95 >= settings.criticalMs ? 'text-red-600' : summary.p95 >= settings.slowMs ? 'text-orange-600' : 'text-gray-800')}
        {stat('Slow (≥ ' + fmtMs(settings.slowMs) + ')', summary.slowCount, summary.slowCount ? 'text-orange-600' : 'text-gray-800')}
        {stat('Errors', `${summary.errorCount} (${(summary.errorRate * 100).toFixed(1)}%)`, summary.errorCount ? 'text-red-600' : 'text-gray-800')}
        {stat('Transferred', FormatUtils.formatBytes(summary.totalTransfer))}
        <div className="ml-auto relative flex items-center gap-2 px-3">
          <button
            onClick={onDownloadReport}
            disabled={summary.requestCount === 0}
            className="flex items-center gap-1 px-2 py-1 text-xs border rounded bg-white hover:bg-gray-100 disabled:opacity-50"
            title="A standalone HTML page with these statistics and issues, to attach to a ticket. Contains no headers or bodies."
          >
            <FileText size={12} />
            Report
          </button>
          <button
            onClick={() => setShowSettings((v) => !v)}
            className="flex items-center gap-1 px-2 py-1 text-xs border rounded bg-white hover:bg-gray-100"
            title="Thresholds for slow calls and issue detection"
          >
            <Settings size={12} />
            Thresholds
          </button>
          {showSettings && (
            <ThresholdSettings
              settings={settings}
              onChange={(s) => onSettingsChange(s)}
              onClose={() => setShowSettings(false)}
            />
          )}
        </div>
      </div>

      {/* Sub tabs */}
      <div className="flex border-b">
        {tabButton('endpoints', 'Endpoints', <BarChart3 size={14} />)}
        {tabButton('waterfall', 'Waterfall', <Clock size={14} />)}
        {tabButton(
          'issues',
          'Issues',
          <AlertTriangle size={14} />,
          issues.length > 0 && (
            <span className={`ml-1 px-1.5 rounded-full text-xs text-white ${highIssues ? 'bg-red-500' : 'bg-orange-400'}`}>
              {issues.length}
            </span>
          )
        )}
      </div>

      <div className="flex-1 overflow-auto">
        {summary.requestCount === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm">
            No requests to analyse yet. Use the page (or reload it) with DevTools open.
          </div>
        ) : tab === 'endpoints' ? (
          <EndpointTable endpoints={endpoints} settings={settings} onShowCalls={onShowCalls} />
        ) : tab === 'waterfall' ? (
          <Waterfall calls={calls} settings={settings} onSelectCall={onSelectCall} />
        ) : (
          <IssuesList issues={issues} onShowCalls={onShowCalls} />
        )}
      </div>
    </div>
  );
};

const ThresholdSettings: React.FC<{
  settings: PerfSettings;
  onChange: (settings: PerfSettings) => void;
  onClose: () => void;
}> = ({ settings, onChange, onClose }) => {
  const [draft, setDraft] = useState({
    slowMs: String(settings.slowMs),
    criticalMs: String(settings.criticalMs),
    largeKb: String(Math.round(settings.largeResponseBytes / 1024)),
    burstCount: String(settings.burstCount),
  });

  const field = (key: keyof typeof draft, label: string, unit: string) => (
    <label className="flex items-center justify-between gap-2 text-xs">
      <span className="text-gray-600">{label}</span>
      <span className="flex items-center gap-1">
        <input
          type="number"
          min={1}
          value={draft[key]}
          onChange={(e) => setDraft((d) => ({ ...d, [key]: e.target.value }))}
          className="w-20 px-1 py-0.5 border rounded text-right"
        />
        <span className="w-6 text-gray-400">{unit}</span>
      </span>
    </label>
  );

  const apply = () => {
    onChange(
      sanitizePerfSettings({
        ...settings,
        slowMs: Number(draft.slowMs),
        criticalMs: Number(draft.criticalMs),
        largeResponseBytes: Number(draft.largeKb) * 1024,
        burstCount: Number(draft.burstCount),
      })
    );
    onClose();
  };

  return (
    <div className="absolute right-3 top-full mt-1 w-72 bg-white border rounded shadow-lg z-30 p-3 space-y-2">
      {field('slowMs', 'Slow call at', 'ms')}
      {field('criticalMs', 'Critical call at', 'ms')}
      {field('largeKb', 'Large response at', 'KB')}
      {field('burstCount', `N+1 burst: calls within ${settings.burstWindowMs / 1000}s`, '')}
      <div className="flex justify-end gap-2 pt-1">
        <button onClick={onClose} className="px-2 py-1 text-xs border rounded hover:bg-gray-50">
          Cancel
        </button>
        <button onClick={apply} className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600">
          Apply
        </button>
      </div>
    </div>
  );
};
