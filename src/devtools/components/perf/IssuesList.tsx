import React from 'react';
import { Insight, Severity } from '../../../analysis/insights';

const SEVERITY_STYLE: Record<Severity, { badge: string; border: string; label: string }> = {
  high: { badge: 'bg-red-500 text-white', border: 'border-l-red-500', label: 'High' },
  medium: { badge: 'bg-orange-400 text-white', border: 'border-l-orange-400', label: 'Medium' },
  low: { badge: 'bg-gray-400 text-white', border: 'border-l-gray-400', label: 'Low' },
};

export const IssuesList: React.FC<{
  issues: Insight[];
  onShowCalls: (label: string, callIds: string[]) => void;
}> = ({ issues, onShowCalls }) => {
  if (issues.length === 0) {
    return (
      <div className="p-6 text-sm text-gray-500 text-center">
        No issues found: no errors, slow endpoints, duplicate or burst requests, retries, or oversized responses.
      </div>
    );
  }

  return (
    <div className="p-3 space-y-2">
      {issues.map((issue) => {
        const style = SEVERITY_STYLE[issue.severity];
        return (
          <div key={issue.id} className={`border border-l-4 ${style.border} rounded bg-white p-3`}>
            <div className="flex items-start gap-2">
              <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase ${style.badge}`}>{style.label}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-gray-800 break-all">{issue.title}</div>
                <div className="text-xs text-gray-600 mt-1">{issue.detail}</div>
              </div>
              <button
                onClick={() => onShowCalls(issue.title, issue.callIds)}
                className="shrink-0 px-2 py-1 text-xs border rounded hover:bg-gray-50 whitespace-nowrap"
              >
                Show {issue.callIds.length} {issue.callIds.length === 1 ? 'call' : 'calls'}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
