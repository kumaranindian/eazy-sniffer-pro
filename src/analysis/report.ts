// A self-contained HTML performance report (no scripts, no external resources) that can be
// attached to a ticket or sent to someone without the extension.
// It holds statistics, endpoint patterns and issue texts only: no headers, bodies or query values.
// Pure functions, no chrome.* access.

import type { ApiCall } from '../types/apiTypes';
import { PerfSettings, classifyDuration } from './perfSettings';
import { computeEndpointStats, summarize } from './stats';
import { detectIssues } from './insights';
import { compareCalls, EndpointComparison, summarizeComparison } from './compare';
import { FormatUtils } from '../utils/format';

export interface ReportInput {
  title: string;
  calls: ApiCall[];
  settings: PerfSettings;
  /** Where the calls came from, e.g. "Live capture" or a session name. */
  sourceLabel: string;
  pageUrl?: string;
  extensionVersion: string;
  generatedAt?: Date;
  /** Optional baseline to compare against. */
  baseline?: { label: string; calls: ApiCall[] };
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Page URL without query string or fragment, which can carry tokens. */
export function safePageUrl(url: string | undefined): string {
  if (!url) return '';
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return url.split(/[?#]/)[0];
  }
}

const ms = (v: number | undefined) => (v === undefined || !Number.isFinite(v) ? '—' : FormatUtils.formatDuration(v));

const CSS = `
body{font:14px/1.45 -apple-system,Segoe UI,Roboto,sans-serif;color:#1f2937;margin:0;background:#f9fafb}
main{max-width:1200px;margin:0 auto;padding:24px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 8px}
.meta{color:#6b7280;font-size:13px}
.cards{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:6px;padding:8px 14px;min-width:110px}
.card b{display:block;font-size:18px}.card span{font-size:11px;text-transform:uppercase;color:#6b7280;letter-spacing:.03em}
table{width:100%;border-collapse:collapse;background:#fff;border:1px solid #e5e7eb;font-size:12px}
th,td{padding:6px 8px;border-bottom:1px solid #f0f0f0;text-align:right;white-space:nowrap}
th{background:#f3f4f6;color:#4b5563}th:first-child,td:first-child{text-align:left;white-space:normal;word-break:break-all;font-family:ui-monospace,Consolas,monospace}
.slow{color:#ea580c;font-weight:600}.critical{color:#dc2626;font-weight:600}.muted{color:#9ca3af}
.issue{background:#fff;border:1px solid #e5e7eb;border-left:4px solid #9ca3af;border-radius:4px;padding:8px 12px;margin-bottom:6px}
.issue.high{border-left-color:#ef4444}.issue.medium{border-left-color:#fb923c}
.issue b{word-break:break-all}.issue p{margin:4px 0 0;color:#4b5563;font-size:13px}
.tag{display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;padding:1px 6px;border-radius:3px;color:#fff;margin-right:6px}
.tag.high{background:#ef4444}.tag.medium{background:#fb923c}.tag.low{background:#9ca3af}
.st-regressed{color:#dc2626;font-weight:600}.st-improved{color:#16a34a;font-weight:600}.st-new{color:#2563eb}.st-removed{color:#6b7280}
footer{margin-top:32px;color:#9ca3af;font-size:12px}
`;

function durationCell(v: number, settings: PerfSettings): string {
  const cls = classifyDuration(v, settings);
  return `<td${cls === 'ok' ? '' : ` class="${cls}"`}>${escapeHtml(ms(v))}</td>`;
}

function signedMs(v: number | undefined): string {
  if (v === undefined || !Number.isFinite(v)) return '—';
  const rounded = Math.round(v);
  return `${rounded > 0 ? '+' : ''}${rounded}ms`;
}

function comparisonSection(rows: EndpointComparison[], baseLabel: string, currentLabel: string): string {
  const s = summarizeComparison(rows);
  const statusLabel: Record<EndpointComparison['status'], string> = {
    regressed: 'Regressed',
    improved: 'Improved',
    unchanged: 'Unchanged',
    new: 'New',
    removed: 'Removed',
    'too-few-calls': 'Too few calls',
  };
  const body = rows
    .map(
      (r) => `<tr>
<td>${escapeHtml(r.key)}</td>
<td class="st-${r.status}">${statusLabel[r.status]}</td>
<td>${escapeHtml(ms(r.base?.p95))}</td><td>${escapeHtml(ms(r.current?.p95))}</td>
<td>${escapeHtml(signedMs(r.p95Delta))}</td>
<td>${r.base ? `${Math.round(r.base.errorRate * 100)}%` : '—'}</td><td>${r.current ? `${Math.round(r.current.errorRate * 100)}%` : '—'}</td>
<td>${r.base?.count ?? 0} → ${r.current?.count ?? 0}</td>
<td style="text-align:left">${escapeHtml(r.reasons.join('; '))}</td></tr>`
    )
    .join('\n');
  return `<h2>Comparison: ${escapeHtml(baseLabel)} → ${escapeHtml(currentLabel)}</h2>
<p class="meta">${s.regressed} regressed · ${s.improved} improved · ${s.added} new · ${s.removed} removed · ${s.unchanged} unchanged.
A regression needs p95 to grow by at least 20% and 100ms, or the error rate by 5 points.</p>
<table><thead><tr><th>Endpoint</th><th>Change</th><th>p95 before</th><th>p95 after</th><th>Δ p95</th><th>Errors before</th><th>Errors after</th><th>Calls</th><th style="text-align:left">Why</th></tr></thead>
<tbody>${body}</tbody></table>`;
}

export function buildHtmlReport(input: ReportInput): string {
  const { calls, settings } = input;
  const generated = input.generatedAt ?? new Date();
  const endpoints = computeEndpointStats(calls, settings).sort((a, b) => b.p95 - a.p95);
  const summary = summarize(calls, endpoints, settings);
  const issues = detectIssues(calls, endpoints, settings);

  const card = (label: string, value: string, cls = '') =>
    `<div class="card"><span>${escapeHtml(label)}</span><b${cls ? ` class="${cls}"` : ''}>${escapeHtml(value)}</b></div>`;
  const p95Class = classifyDuration(summary.p95, settings);

  const endpointRows = endpoints
    .map(
      (e) => `<tr><td>${escapeHtml(e.key)}</td><td>${e.count}</td>${durationCell(e.median, settings)}${durationCell(e.p95, settings)}${durationCell(
        e.p99,
        settings
      )}${durationCell(e.max, settings)}<td>${escapeHtml(ms(e.medianWait))}</td><td${e.errorCount ? ' class="critical"' : ' class="muted"'}>${
        e.errorCount ? `${e.errorCount} (${Math.round(e.errorRate * 100)}%)` : '0'
      }</td><td>${e.avgSize !== undefined ? escapeHtml(FormatUtils.formatBytes(e.avgSize)) : '—'}</td></tr>`
    )
    .join('\n');

  const issueBlocks = issues.length
    ? issues
        .map(
          (i) =>
            `<div class="issue ${i.severity}"><span class="tag ${i.severity}">${i.severity}</span><b>${escapeHtml(i.title)}</b><p>${escapeHtml(
              i.detail
            )}</p></div>`
        )
        .join('\n')
    : '<p class="meta">No issues found.</p>';

  const comparison = input.baseline
    ? comparisonSection(compareCalls(input.baseline.calls, calls, settings), input.baseline.label, input.sourceLabel)
    : '';

  const page = safePageUrl(input.pageUrl);
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(input.title)}</title><style>${CSS}</style></head>
<body><main>
<h1>${escapeHtml(input.title)}</h1>
<div class="meta">${escapeHtml(input.sourceLabel)}${page ? ` · ${escapeHtml(page)}` : ''} · generated ${escapeHtml(generated.toLocaleString())}</div>
<div class="cards">
${card('Requests', String(summary.requestCount))}
${card('Endpoints', String(summary.endpointCount))}
${card('Median', ms(summary.median))}
${card('p95', ms(summary.p95), p95Class === 'ok' ? '' : p95Class)}
${card(`Slow (≥ ${ms(settings.slowMs)})`, String(summary.slowCount), summary.slowCount ? 'slow' : '')}
${card('Errors', `${summary.errorCount} (${(summary.errorRate * 100).toFixed(1)}%)`, summary.errorCount ? 'critical' : '')}
${card('Transferred', FormatUtils.formatBytes(summary.totalTransfer))}
</div>
${comparison}
<h2>Issues (${issues.length})</h2>
${issueBlocks}
<h2>Endpoints (${endpoints.length})</h2>
<table><thead><tr><th>Endpoint</th><th>Calls</th><th>Median</th><th>p95</th><th>p99</th><th>Max</th><th>Server wait</th><th>Errors</th><th>Avg size</th></tr></thead>
<tbody>${endpointRows}</tbody></table>
<footer>Slow ≥ ${escapeHtml(ms(settings.slowMs))}, critical ≥ ${escapeHtml(ms(settings.criticalMs))}. Durations are measured in the browser and include network time.
Generated by API Sniffer Pro ${escapeHtml(input.extensionVersion)}. Contains no headers, bodies or query values.</footer>
</main></body></html>`;
}
