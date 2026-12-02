// License Status Component - Shows in settings/header

import React, { useState, useEffect } from 'react';
import { Crown, CheckCircle, AlertCircle, Settings } from 'lucide-react';
import { LicenseManager } from '../../utils/licenseManager';
import { LicenseInfo, MANAGE_SUBSCRIPTION_URL } from '../../types/licenseTypes';

export const LicenseStatus: React.FC = () => {
  const [license, setLicense] = useState<LicenseInfo | null>(null);
  const [daysUntilExpiry, setDaysUntilExpiry] = useState<number | null>(null);

  useEffect(() => {
    loadLicenseInfo();
  }, []);

  const loadLicenseInfo = async () => {
    const info = await LicenseManager.getLicenseInfo();
    setLicense(info);

    const days = await LicenseManager.getDaysUntilExpiry();
    setDaysUntilExpiry(days);
  };

  const handleManageSubscription = () => {
    chrome.tabs.create({ url: MANAGE_SUBSCRIPTION_URL });
  };

  const handleLogout = async () => {
    await LicenseManager.clearLicense();
    loadLicenseInfo();
  };

  if (!license) return null;

  const getPlanDisplay = () => {
    switch (license.plan) {
      case 'pro_monthly':
        return 'PRO Monthly';
      case 'pro_yearly':
        return 'PRO Yearly';
      case 'lifetime':
        return 'Lifetime';
      case 'team':
        return 'Team';
      default:
        return 'Free';
    }
  };

  const isExpiringSoon = daysUntilExpiry !== null && daysUntilExpiry <= 7 && daysUntilExpiry > 0;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {license.valid ? (
            <Crown className="w-5 h-5 text-yellow-500" />
          ) : (
            <AlertCircle className="w-5 h-5 text-gray-400" />
          )}
          <div>
            <h3 className="font-semibold text-gray-900">{getPlanDisplay()}</h3>
            {license.email && (
              <p className="text-xs text-gray-500">{license.email}</p>
            )}
          </div>
        </div>
        {license.valid && (
          <CheckCircle className="w-5 h-5 text-green-500" />
        )}
      </div>

      {/* Expiry Info */}
      {daysUntilExpiry !== null && (
        <div className={`mb-3 p-2 rounded ${isExpiringSoon ? 'bg-orange-50 border border-orange-200' : 'bg-gray-50'}`}>
          <p className={`text-sm ${isExpiringSoon ? 'text-orange-700' : 'text-gray-600'}`}>
            {isExpiringSoon ? (
              <>⚠️ Expires in {daysUntilExpiry} day{daysUntilExpiry !== 1 ? 's' : ''}</>
            ) : daysUntilExpiry > 0 ? (
              <>Renews in {daysUntilExpiry} days</>
            ) : (
              <>Expired</>
            )}
          </p>
        </div>
      )}

      {license.plan === 'lifetime' && (
        <div className="mb-3 p-2 bg-green-50 rounded">
          <p className="text-sm text-green-700">✓ Lifetime access - never expires</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        {license.valid && (
          <button
            onClick={handleManageSubscription}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded transition-colors"
          >
            <Settings className="w-4 h-4" />
            Manage
          </button>
        )}
        {license.valid && (
          <button
            onClick={handleLogout}
            className="px-3 py-2 border border-gray-300 text-gray-700 text-sm font-medium rounded hover:bg-gray-50 transition-colors"
          >
            Logout
          </button>
        )}
      </div>
    </div>
  );
};
