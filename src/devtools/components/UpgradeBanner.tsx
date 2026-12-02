// Upgrade Banner - Shows at top of DevTools panel for free users

import React from 'react';
import { Crown, X } from 'lucide-react';
import { PRICING_PAGE_URL } from '../../types/licenseTypes';

interface UpgradeBannerProps {
  onDismiss?: () => void;
  apiLogCount: number;
  maxLogs: number;
}

export const UpgradeBanner: React.FC<UpgradeBannerProps> = ({
  onDismiss,
  apiLogCount,
  maxLogs,
}) => {
  const handleUpgrade = () => {
    chrome.tabs.create({ url: PRICING_PAGE_URL });
  };

  const percentage = (apiLogCount / maxLogs) * 100;
  const isNearLimit = percentage >= 80;

  return (
    <div className={`${isNearLimit ? 'bg-orange-50 border-orange-200' : 'bg-blue-50 border-blue-200'} border-b px-4 py-3`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1">
          <Crown className={`w-5 h-5 ${isNearLimit ? 'text-orange-600' : 'text-blue-600'}`} />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-900">
                {isNearLimit ? '⚠️ Approaching Free Limit' : 'Free Plan'}
              </span>
              <span className="text-xs text-gray-600">
                {apiLogCount} / {maxLogs} API logs
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1 max-w-xs">
              <div
                className={`${isNearLimit ? 'bg-orange-500' : 'bg-blue-500'} h-1.5 rounded-full transition-all`}
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleUpgrade}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Upgrade to PRO
          </button>
          {onDismiss && (
            <button
              onClick={onDismiss}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
