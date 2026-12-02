/**
 * Report Modal Component
 * Allows users to configure and export reports
 */

import React, { useState, useCallback, useEffect } from 'react';
import { isConsoleCaptureEnabled } from '../../consoleCapture';

/** captureVisibleTab needs <all_urls> (or activeTab, which only the toolbar icon grants). Requested on demand. */
const SCREENSHOT_ORIGINS = ['<all_urls>'];
import { X, Download, FileText, Terminal, Image, Globe, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { ApiCall } from '../../../types/apiTypes';
import { ExportScope, ArtifactOptions } from '../../../types/exporter';
import { exportBugReport, DEFAULT_ARTIFACT_OPTIONS } from '../../../exporter/bugReportExporter';
import { DonationModal } from '../../../donations';
import { recordSuccessfulExport, shouldShowDonationPrompt, markDonationPromptShown } from '../../../utils/donationTracker';

interface BugReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiCalls: ApiCall[];
  selectedCall: ApiCall | null;
  filteredCalls: ApiCall[];
  tabId?: number;
}

type ExportStatus = 'idle' | 'exporting' | 'success' | 'error';

export const BugReportModal: React.FC<BugReportModalProps> = ({
  isOpen,
  onClose,
  apiCalls,
  selectedCall,
  filteredCalls,
  tabId,
}) => {
  const [scope, setScope] = useState<ExportScope>('failed');
  const [options, setOptions] = useState<ArtifactOptions>(DEFAULT_ARTIFACT_OPTIONS);
  const [status, setStatus] = useState<ExportStatus>('idle');
  const [progress, setProgress] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [showDonationModal, setShowDonationModal] = useState(false);

  const failedCount = apiCalls.filter((c) => c.status >= 400).length;
  const filteredCount = filteredCalls.length;
  const totalCount = apiCalls.length;

  const handleOptionChange = useCallback((key: keyof ArtifactOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const [screenshotNote, setScreenshotNote] = useState('');

  // On open: screenshots need the optional <all_urls> permission (chrome.tabs.captureVisibleTab
  // requires it or activeTab), and console logs need "Capture console" turned on in the panel.
  useEffect(() => {
    if (!isOpen) return;
    chrome.permissions.contains({ origins: SCREENSHOT_ORIGINS }).then((granted) => {
      if (!granted) {
        setOptions((prev) => ({ ...prev, includeScreenshot: false }));
        setScreenshotNote('Ticking Screenshot asks Chrome for permission to capture the visible tab.');
      } else {
        setScreenshotNote('');
      }
    });
    isConsoleCaptureEnabled().then((enabled) => {
      setOptions((prev) => ({ ...prev, includeConsoleLogs: enabled }));
    });
  }, [isOpen]);

  const handleScreenshotToggle = useCallback(() => {
    if (options.includeScreenshot) {
      setOptions((prev) => ({ ...prev, includeScreenshot: false }));
      return;
    }
    // Must be the first call in the click handler: Chrome only shows the prompt during a user gesture.
    chrome.permissions
      .request({ origins: SCREENSHOT_ORIGINS })
      .then((granted) => {
        setOptions((prev) => ({ ...prev, includeScreenshot: granted }));
        setScreenshotNote(granted ? '' : 'Permission was not granted, so no screenshot will be included.');
      })
      .catch(() => {
        setScreenshotNote('Chrome did not allow the permission request from here, so no screenshot will be included.');
      });
  }, [options.includeScreenshot]);

  const handleExport = useCallback(async () => {
    setStatus('exporting');
    setErrorMessage('');
    setProgress('Starting export...');

    try {
      const result = await exportBugReport(apiCalls, scope, options, {
        onProgress: (stage, _percent) => {
          setProgress(stage);
        },
        selectedCall,
        filteredCalls,
        tabId,
      });

      if (result.success) {
        setStatus('success');
        setProgress(`Exported: ${result.filename}`);
        
        // Record successful export
        await recordSuccessfulExport();
        console.log('✅ Export recorded successfully');
        
        // Check if we should show donation modal
        const shouldShowDonation = await shouldShowDonationPrompt();
        console.log('Should show donation modal:', shouldShowDonation);
        
        setTimeout(() => {
          onClose();
          setStatus('idle');
          setProgress('');
          
          // Show donation modal after successful export
          if (shouldShowDonation) {
            console.log('Opening donation modal...');
            setShowDonationModal(true);
          } else {
            console.log('Donation modal already shown today');
          }
        }, 2000);
      } else {
        setStatus('error');
        setErrorMessage(result.error || 'Export failed');
      }
    } catch (error) {
      setStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Export failed');
    }
  }, [apiCalls, scope, options, selectedCall, filteredCalls, onClose, tabId]);

  const handleClose = useCallback(() => {
    if (status !== 'exporting') {
      onClose();
      setStatus('idle');
      setProgress('');
      setErrorMessage('');
    }
  }, [status, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-red-500 to-orange-500">
          <div className="flex items-center gap-2 text-white">
            <AlertCircle className="w-5 h-5" />
            <h2 className="text-lg font-semibold">Export Report</h2>
          </div>
          <button
            onClick={handleClose}
            disabled={status === 'exporting'}
            className="text-white hover:text-gray-200 disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-4 space-y-4">
          {/* Scope Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Export Scope
            </label>
            <div className="space-y-2">
              {selectedCall && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="scope"
                    value="selected"
                    checked={scope === 'selected'}
                    onChange={() => setScope('selected')}
                    className="text-red-500 focus:ring-red-500"
                  />
                  <span className="text-sm text-gray-700">
                    Selected request
                    <span className="text-gray-400 ml-1">(1 request)</span>
                  </span>
                </label>
              )}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="scope"
                  value="failed"
                  checked={scope === 'failed'}
                  onChange={() => setScope('failed')}
                  className="text-red-500 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">
                  Failed requests only
                  <span className="text-gray-400 ml-1">({failedCount} requests)</span>
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="scope"
                  value="filtered"
                  checked={scope === 'filtered'}
                  onChange={() => setScope('filtered')}
                  className="text-red-500 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">
                  Visible filtered requests
                  <span className="text-gray-400 ml-1">({filteredCount} requests)</span>
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="scope"
                  value="session"
                  checked={scope === 'session'}
                  onChange={() => setScope('session')}
                  className="text-red-500 focus:ring-red-500"
                />
                <span className="text-sm text-gray-700">
                  Entire session
                  <span className="text-gray-400 ml-1">({totalCount} requests)</span>
                </span>
              </label>
            </div>
          </div>

          {/* Artifact Toggles */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Include in Report
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center gap-2 p-2 rounded border border-gray-200 hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeScreenshot}
                  onChange={handleScreenshotToggle}
                  className="text-red-500 focus:ring-red-500 rounded"
                />
                <Image className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Screenshot</span>
              </label>
              <label className="flex items-center gap-2 p-2 rounded border border-gray-200 hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeHAR}
                  onChange={() => handleOptionChange('includeHAR')}
                  className="text-red-500 focus:ring-red-500 rounded"
                />
                <FileText className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">HAR File</span>
              </label>
              <label className="flex items-center gap-2 p-2 rounded border border-gray-200 hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.includeCurl}
                  onChange={() => handleOptionChange('includeCurl')}
                  className="text-red-500 focus:ring-red-500 rounded"
                />
                <Terminal className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">cURL Command</span>
              </label>
              <label className="flex items-center gap-2 p-2 rounded border border-gray-200 hover:bg-gray-50 cursor-pointer col-span-2">
                <input
                  type="checkbox"
                  checked={options.includeEnvironment}
                  onChange={() => handleOptionChange('includeEnvironment')}
                  className="text-red-500 focus:ring-red-500 rounded"
                />
                <Globe className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Environment Info</span>
              </label>
              <label
                className="flex items-center gap-2 p-2 rounded border border-gray-200 hover:bg-gray-50 cursor-pointer col-span-2"
                title='Needs "Capture console" turned on in the panel before the issue is reproduced'
              >
                <input
                  type="checkbox"
                  checked={options.includeConsoleLogs}
                  onChange={() => handleOptionChange('includeConsoleLogs')}
                  className="text-red-500 focus:ring-red-500 rounded"
                />
                <Terminal className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-700">Console logs</span>
                <span className="text-xs text-gray-400">(needs "Capture console" on in the panel)</span>
              </label>
            </div>
            {screenshotNote && <p className="text-xs text-gray-500 mt-2">{screenshotNote}</p>}
          </div>

          {/* Status Messages */}
          {status === 'exporting' && (
            <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg text-blue-700">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm">{progress}</span>
            </div>
          )}

          {status === 'success' && (
            <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg text-green-700">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm">{progress}</span>
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-center gap-2 p-3 bg-red-50 rounded-lg text-red-700">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">{errorMessage}</span>
            </div>
          )}

          {/* Security Note */}
          <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
            <strong>Security:</strong> Sensitive headers (Authorization, Cookie, API keys) 
            are automatically redacted before export.
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
          <button
            onClick={handleClose}
            disabled={status === 'exporting'}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            disabled={status === 'exporting' || (scope === 'selected' && !selectedCall)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {status === 'exporting' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Exporting...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Export Report
              </>
            )}
          </button>
        </div>
      </div>

      {/* Donation Modal - shown after successful export */}
      <DonationModal
        isOpen={showDonationModal}
        onClose={async () => {
          await markDonationPromptShown();
          setShowDonationModal(false);
        }}
        autoTriggered={true}
      />
    </div>
  );
};

export default BugReportModal;
