import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Download, FileText, FolderOpen, Pencil, Save, Trash2, Upload } from 'lucide-react';
import { ApiCall } from '../../../types/apiTypes';
import { SavedSession, SessionMeta } from '../../../sessions/sessionTypes';
import { deleteSession, getSession, listSessions, renameSession, saveSession } from '../../../sessions/sessionDb';
import { buildSession, parseSessionFile, serializeSession, sessionFileName } from '../../../sessions/sessionFile';
import { PerfSettings } from '../../../analysis/perfSettings';
import { FormatUtils } from '../../../utils/format';
import { ExportUtils } from '../../../utils/export';
import { buildHtmlReport } from '../../../analysis/report';
import { ComparisonTable } from './ComparisonTable';

const LIVE = 'live';

interface SessionsViewProps {
  /** The live capture (what "Save" stores and what "Live capture" compares). */
  liveCalls: ApiCall[];
  livePageUrl?: string;
  settings: PerfSettings;
  /** Session currently open in the Requests/Performance views, if any. */
  openSessionId?: string;
  onOpenSession: (session: SavedSession) => void;
  /** Called when the open session was deleted, to go back to the live capture. */
  onSessionDeleted: (id: string) => void;
}

const extensionVersion = () => {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return '';
  }
};

export const SessionsView: React.FC<SessionsViewProps> = ({
  liveCalls,
  livePageUrl,
  settings,
  openSessionId,
  onOpenSession,
  onSessionDeleted,
}) => {
  const [sessions, setSessions] = useState<SessionMeta[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [name, setName] = useState('');
  const [includeBodies, setIncludeBodies] = useState(true);
  const [redact, setRedact] = useState(true);
  const [busy, setBusy] = useState(false);
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [baselineId, setBaselineId] = useState('');
  const [targetId, setTargetId] = useState(LIVE);
  const [comparison, setComparison] = useState<{ base: SavedSession; target: { label: string; calls: ApiCall[] } } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = async () => {
    try {
      setSessions(await listSessions());
      setLoadError(null);
    } catch (error) {
      setLoadError(`Saved sessions are unavailable: ${(error as Error)?.message || error}`);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const flash = (text: string, error = false) => {
    setMessage({ text, error });
    if (!error) setTimeout(() => setMessage((m) => (m?.text === text ? null : m)), 4000);
  };

  const liveSize = useMemo(() => {
    // Rough hint only; computing it for thousands of calls on every render would be wasteful.
    if (liveCalls.length > 2000) return undefined;
    return JSON.stringify(includeBodies ? liveCalls : liveCalls.map(({ requestBody, responseBody, ...c }) => c)).length;
  }, [liveCalls, includeBodies]);

  const handleSave = async () => {
    if (liveCalls.length === 0) return;
    setBusy(true);
    try {
      const session = buildSession(liveCalls, { name, includeBodies, redact });
      await saveSession(session);
      setName('');
      await refresh();
      flash(`Saved "${session.name}" (${session.callCount} calls).`);
    } catch (error) {
      flash(`Could not save: ${(error as Error)?.message || error}`, true);
    } finally {
      setBusy(false);
    }
  };

  const withSession = async (id: string, action: (s: SavedSession) => void | Promise<void>) => {
    try {
      const session = await getSession(id);
      if (!session) {
        flash('That session no longer exists.', true);
        await refresh();
        return;
      }
      await action(session);
    } catch (error) {
      flash(`Could not read the session: ${(error as Error)?.message || error}`, true);
    }
  };

  const handleExport = (id: string) =>
    withSession(id, (s) => {
      ExportUtils.downloadFile(serializeSession(s, extensionVersion()), sessionFileName(s.name), 'application/json');
      if (!s.redacted) flash('Exported without redaction: the file may contain tokens, cookies or passwords.', true);
    });

  const handleDelete = async (meta: SessionMeta) => {
    if (!confirm(`Delete "${meta.name}"? This cannot be undone.`)) return;
    await deleteSession(meta.id);
    if (baselineId === meta.id) setBaselineId('');
    if (targetId === meta.id) setTargetId(LIVE);
    setComparison(null);
    onSessionDeleted(meta.id);
    await refresh();
  };

  const handleRename = async () => {
    if (!renaming) return;
    await renameSession(renaming.id, renaming.name);
    setRenaming(null);
    await refresh();
  };

  const handleImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const session = parseSessionFile(await file.text());
      await saveSession(session);
      await refresh();
      flash(`Imported "${session.name}" (${session.callCount} calls).`);
    } catch (error) {
      flash(`Could not import ${file.name}: ${(error as Error)?.message || error}`, true);
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const handleCompare = async () => {
    if (!baselineId) return;
    await withSession(baselineId, async (base) => {
      if (targetId === LIVE) {
        setComparison({ base, target: { label: 'Live capture', calls: liveCalls } });
      } else {
        await withSession(targetId, (target) => setComparison({ base, target: { label: target.name, calls: target.calls } }));
      }
    });
  };

  const handleComparisonReport = () => {
    if (!comparison) return;
    const html = buildHtmlReport({
      title: `API performance: ${comparison.base.name} → ${comparison.target.label}`,
      calls: comparison.target.calls,
      settings,
      sourceLabel: comparison.target.label,
      pageUrl: targetId === LIVE ? livePageUrl : undefined,
      extensionVersion: extensionVersion(),
      baseline: { label: comparison.base.name, calls: comparison.base.calls },
    });
    ExportUtils.downloadFile(html, `api-comparison-${new Date().toISOString().slice(0, 10)}.html`, 'text/html');
  };

  // Comparing live data: keep the table current as new calls arrive.
  const comparisonTarget = comparison && targetId === LIVE ? { ...comparison.target, calls: liveCalls } : comparison?.target;

  return (
    <div className="flex-1 overflow-auto bg-gray-50 p-3 space-y-3 text-sm">
      {loadError && <div className="p-2 bg-red-50 border border-red-200 text-red-700 rounded">{loadError}</div>}
      {message && (
        <div className={`p-2 rounded border ${message.error ? 'bg-orange-50 border-orange-200 text-orange-800' : 'bg-green-50 border-green-200 text-green-800'}`}>
          {message.text}
        </div>
      )}

      {/* Save */}
      <section className="bg-white border rounded p-3">
        <h3 className="font-semibold mb-2">Save the current capture</h3>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Name, e.g. Checkout before release 2.3"
            className="flex-1 min-w-[220px] px-2 py-1.5 border rounded"
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          />
          <label className="flex items-center gap-1" title="Bodies are needed to inspect payloads later, but make sessions much bigger.">
            <input type="checkbox" checked={includeBodies} onChange={(e) => setIncludeBodies(e.target.checked)} />
            Include bodies
          </label>
          <label className="flex items-center gap-1" title="Removes auth headers, cookies, tokens and passwords before saving.">
            <input type="checkbox" checked={redact} onChange={(e) => setRedact(e.target.checked)} />
            Redact secrets
          </label>
          <button
            onClick={handleSave}
            disabled={busy || liveCalls.length === 0}
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            <Save size={14} />
            Save {liveCalls.length} calls{liveSize !== undefined ? ` (~${FormatUtils.formatBytes(liveSize)})` : ''}
          </button>
        </div>
      </section>

      {/* List */}
      <section className="bg-white border rounded">
        <div className="flex items-center justify-between p-3 border-b">
          <h3 className="font-semibold">Saved sessions ({sessions.length})</h3>
          <button
            onClick={() => fileInput.current?.click()}
            className="flex items-center gap-1 px-2 py-1 text-xs border rounded hover:bg-gray-50"
            title="Open a session file exported by API Sniffer"
          >
            <Upload size={12} />
            Import file
          </button>
          <input
            ref={fileInput}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => handleImport(e.target.files?.[0])}
          />
        </div>
        {sessions.length === 0 ? (
          <div className="p-4 text-gray-500 text-center">
            No saved sessions. Save a capture to compare it later, e.g. before and after a deploy.
          </div>
        ) : (
          <table className="w-full text-xs">
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id} className={`border-b last:border-b-0 ${s.id === openSessionId ? 'bg-blue-50' : ''}`}>
                  <td className="px-3 py-2">
                    {renaming?.id === s.id ? (
                      <input
                        autoFocus
                        value={renaming.name}
                        onChange={(e) => setRenaming({ id: s.id, name: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleRename();
                          if (e.key === 'Escape') setRenaming(null);
                        }}
                        onBlur={handleRename}
                        className="px-1 py-0.5 border rounded w-full"
                      />
                    ) : (
                      <div className="font-medium text-sm text-gray-800">{s.name}</div>
                    )}
                    <div className="text-gray-500">
                      {new Date(s.createdAt).toLocaleString()} · {s.callCount} calls · {FormatUtils.formatBytes(s.sizeBytes)}
                      {s.pageUrl && <> · {FormatUtils.getDomain(s.pageUrl)}</>}
                      {!s.hasBodies && <span className="ml-1 px-1 bg-gray-100 rounded">no bodies</span>}
                      {s.redacted ? (
                        <span className="ml-1 px-1 bg-green-50 text-green-700 rounded">redacted</span>
                      ) : (
                        <span className="ml-1 px-1 bg-orange-50 text-orange-700 rounded" title="May contain tokens, cookies or passwords">
                          not redacted
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap text-right">
                    <button
                      onClick={() => withSession(s.id, onOpenSession)}
                      className="inline-flex items-center gap-1 px-2 py-1 border rounded hover:bg-gray-50 mr-1"
                      title="Show this session in the Requests and Performance views"
                    >
                      <FolderOpen size={12} />
                      Open
                    </button>
                    <button onClick={() => setRenaming({ id: s.id, name: s.name })} className="p-1 text-gray-500 hover:text-gray-800" title="Rename">
                      <Pencil size={13} />
                    </button>
                    <button onClick={() => handleExport(s.id)} className="p-1 text-gray-500 hover:text-gray-800" title="Export as a file to share">
                      <Download size={13} />
                    </button>
                    <button onClick={() => handleDelete(s)} className="p-1 text-gray-500 hover:text-red-600" title="Delete">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Compare */}
      <section className="bg-white border rounded p-3">
        <h3 className="font-semibold mb-2">Compare</h3>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-gray-600">Baseline</span>
          <select value={baselineId} onChange={(e) => setBaselineId(e.target.value)} className="px-2 py-1 border rounded bg-white max-w-[260px]">
            <option value="">Choose a saved session…</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <span className="text-gray-600">against</span>
          <select value={targetId} onChange={(e) => setTargetId(e.target.value)} className="px-2 py-1 border rounded bg-white max-w-[260px]">
            <option value={LIVE}>Live capture ({liveCalls.length} calls)</option>
            {sessions
              .filter((s) => s.id !== baselineId)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
          </select>
          <button
            onClick={handleCompare}
            disabled={!baselineId}
            className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            Compare
          </button>
          {comparison && (
            <button onClick={handleComparisonReport} className="flex items-center gap-1 px-2 py-1 border rounded hover:bg-gray-50 ml-auto">
              <FileText size={13} />
              Download HTML report
            </button>
          )}
        </div>
        {comparison && comparisonTarget && (
          <div className="mt-3">
            <ComparisonTable
              baseLabel={comparison.base.name}
              targetLabel={comparisonTarget.label}
              baseCalls={comparison.base.calls}
              targetCalls={comparisonTarget.calls}
              settings={settings}
            />
          </div>
        )}
      </section>
    </div>
  );
};
