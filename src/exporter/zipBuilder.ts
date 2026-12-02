/**
 * ZIP Builder for Bug Report Exporter
 * Creates downloadable ZIP archive with all bug report artifacts
 */

import JSZip from 'jszip';
import { BugReportArtifacts, ExportResult } from '../types/exporter';

/**
 * Create a ZIP file from bug report artifacts
 */
export async function createBugReportZip(
  artifacts: BugReportArtifacts
): Promise<Blob> {
  const zip = new JSZip();

  // Add summary markdown
  if (artifacts.summary) {
    zip.file('summary.md', artifacts.summary);
  }

  // Add HAR file
  if (artifacts.har) {
    zip.file('requests.har', artifacts.har);
  }

  // Add cURL file
  if (artifacts.curl) {
    zip.file('failing-request.curl', artifacts.curl);
  }

  // Add environment JSON
  if (artifacts.environment) {
    zip.file('environment.json', artifacts.environment);
  }

  // Add console logs
  if (artifacts.consoleLogs) {
    zip.file('console-logs.txt', artifacts.consoleLogs);
  }

  // Add screenshot
  if (artifacts.screenshot) {
    zip.file('screenshot.png', artifacts.screenshot);
  }

  // Generate ZIP blob
  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

/**
 * Generate filename with timestamp
 */
export function generateFilename(prefix: string = 'bug-report'): string {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `${prefix}-${timestamp}.zip`;
}

/**
 * Trigger download of ZIP file
 */
export async function triggerDownload(
  blob: Blob,
  filename: string
): Promise<ExportResult> {
  try {
    // Create object URL
    const url = URL.createObjectURL(blob);

    // Try using chrome.downloads API first (preferred for extensions)
    if (typeof chrome !== 'undefined' && chrome.downloads) {
      return new Promise((resolve) => {
        chrome.downloads.download(
          {
            url,
            filename,
            saveAs: true,
          },
          (_downloadId) => {
            // Clean up object URL after a delay
            setTimeout(() => URL.revokeObjectURL(url), 60000);

            if (chrome.runtime.lastError) {
              resolve({
                success: false,
                error: chrome.runtime.lastError.message,
              });
            } else {
              resolve({
                success: true,
                filename,
              });
            }
          }
        );
      });
    }

    // Fallback to anchor element download
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);

    // Clean up object URL after a delay
    setTimeout(() => URL.revokeObjectURL(url), 60000);

    return {
      success: true,
      filename,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Download failed',
    };
  }
}

/**
 * Create and download bug report ZIP
 */
export async function buildAndDownloadZip(
  artifacts: BugReportArtifacts,
  filename?: string
): Promise<ExportResult> {
  try {
    const zipBlob = await createBugReportZip(artifacts);
    const finalFilename = filename || generateFilename();
    return await triggerDownload(zipBlob, finalFilename);
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create ZIP',
    };
  }
}

/**
 * Estimate ZIP file size before creation
 */
export function estimateZipSize(artifacts: BugReportArtifacts): number {
  let totalSize = 0;

  if (artifacts.summary) {
    totalSize += new Blob([artifacts.summary]).size;
  }
  if (artifacts.har) {
    totalSize += new Blob([artifacts.har]).size;
  }
  if (artifacts.curl) {
    totalSize += new Blob([artifacts.curl]).size;
  }
  if (artifacts.environment) {
    totalSize += new Blob([artifacts.environment]).size;
  }
  if (artifacts.consoleLogs) {
    totalSize += new Blob([artifacts.consoleLogs]).size;
  }
  if (artifacts.screenshot) {
    totalSize += artifacts.screenshot.size;
  }

  // Estimate compression ratio (typically 60-70% for text)
  return Math.round(totalSize * 0.4);
}
