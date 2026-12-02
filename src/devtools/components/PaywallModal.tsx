// Paywall Modal - Shows when user tries to access PRO features

import React, { useState, useEffect } from 'react';
import { X, Crown, Check, Zap } from 'lucide-react';
import { PRICING_PAGE_URL, MANAGE_SUBSCRIPTION_URL, LICENSE_API_URL } from '../../types/licenseTypes';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  featureName: string;
  onEnterLicense: () => void;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  onClose,
  featureName,
  onEnterLicense,
}) => {
  const [lifetimeData, setLifetimeData] = useState({
    remaining: 200,
    price: 199,
    tier: 'early_bird',
    soldOut: false,
    claimed: 0,
  });
  const [loading, setLoading] = useState(true);

  // Fetch remaining lifetime spots
  useEffect(() => {
    if (isOpen) {
      fetchLifetimeSpots();
    }
  }, [isOpen]);

  const fetchLifetimeSpots = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${LICENSE_API_URL}/lifetime-spots`);
      if (response.ok) {
        const data = await response.json();
        setLifetimeData({
          remaining: data.remaining || 0,
          price: data.currentPrice || 199,
          tier: data.tier || 'early_bird',
          soldOut: data.soldOut || false,
          claimed: data.claimed || 0,
        });
      }
    } catch (error) {
      console.log('Could not fetch lifetime spots, using default');
      setLifetimeData({
        remaining: 200,
        price: 199,
        tier: 'early_bird',
        soldOut: false,
        claimed: 0,
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleBuyPro = () => {
    chrome.tabs.create({ url: PRICING_PAGE_URL });
  };

  const handleManageSubscription = () => {
    chrome.tabs.create({ url: MANAGE_SUBSCRIPTION_URL });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-2">
            <Crown className="w-6 h-6 text-yellow-500" />
            <h2 className="text-xl font-bold text-gray-900">Upgrade to PRO</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <p className="text-gray-700 mb-4">
            <strong>{featureName}</strong> is a PRO feature.
          </p>
          <p className="text-gray-600 mb-6">
            Upgrade to unlock unlimited API logs, exports, code generation, and more!
          </p>

          {/* PRO Features List */}
          <div className="bg-blue-50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-gray-900 mb-3">PRO Features Include:</h3>
            <ul className="space-y-2">
              {[
                'Unlimited API logs',
                'Export to Postman, OpenAPI, HAR, Markdown',
                'Code generation (5 languages)',
                'WebSocket monitoring',
                'Request replay',
                'Full request/response body capture',
                'Advanced filters and search',
                'Priority support',
              ].map((feature, index) => (
                <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                  <Check className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Pricing */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            <div className="border-2 border-blue-500 rounded-lg p-3 text-center">
              <div className="text-sm text-gray-600">Monthly</div>
              <div className="text-2xl font-bold text-gray-900">$9</div>
              <div className="text-xs text-gray-500">per month</div>
            </div>
            <div className="border-2 border-purple-500 rounded-lg p-3 text-center bg-purple-50">
              <div className="text-xs text-purple-600 font-semibold mb-1">BEST VALUE</div>
              <div className="text-sm text-gray-600">Yearly</div>
              <div className="text-2xl font-bold text-gray-900">$79</div>
              <div className="text-xs text-gray-500">save $29/year</div>
            </div>
          </div>

          {/* Lifetime Option - Tiered Pricing */}
          {!lifetimeData.soldOut ? (
            <div className="border-2 border-yellow-500 rounded-lg p-4 mb-6 bg-gradient-to-r from-yellow-50 to-orange-50 relative">
              {/* Tier Badge */}
              <div className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold px-3 py-1.5 rounded shadow-lg">
                <div className="flex items-center gap-1">
                  <Zap className="w-3 h-3" />
                  {lifetimeData.tier === 'early_bird' ? 'EARLY BIRD' : 'LAST CHANCE'}
                </div>
              </div>
              
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Crown className="w-5 h-5 text-yellow-600" />
                    <span className="font-bold text-gray-900">Lifetime Access</span>
                  </div>
                  <div className="text-sm text-gray-600">One-time payment, yours forever</div>
                  {lifetimeData.tier === 'regular' && lifetimeData.claimed <= 200 && (
                    <div className="text-xs text-orange-600 font-semibold mt-1">
                      Early bird sold out! Price increased.
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-900">${lifetimeData.price}</div>
                  {lifetimeData.tier === 'regular' && (
                    <div className="text-xs text-gray-500 line-through">$199</div>
                  )}
                </div>
              </div>
              
              {/* Spots Remaining Counter */}
              <div className="bg-white bg-opacity-70 rounded-lg p-3 border border-yellow-300">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-semibold text-gray-900">
                      {loading ? 'Loading...' : `Only ${lifetimeData.remaining} spots left!`}
                    </span>
                  </div>
                  <span className="text-xs text-gray-600 font-medium">
                    {lifetimeData.tier === 'early_bird' ? 'of 200' : 'of 100'}
                  </span>
                </div>
                
                {/* Pricing Info */}
                <div className="text-xs text-gray-700 mb-2 bg-yellow-100 bg-opacity-50 p-2 rounded">
                  {lifetimeData.tier === 'early_bird' ? (
                    <>
                      <strong>First 200 users:</strong> $199 (Early Bird)<br/>
                      <span className="text-gray-600">Next 100 users: $299</span>
                    </>
                  ) : (
                    <>
                      <span className="text-gray-600">First 200: $199 (Sold Out)</span><br/>
                      <strong>Next 100 users:</strong> $299 (Current Price)
                    </>
                  )}
                </div>
                
                {/* Progress Bar */}
                <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-yellow-500 to-orange-500 h-full transition-all duration-500"
                    style={{ 
                      width: lifetimeData.tier === 'early_bird' 
                        ? `${(lifetimeData.claimed / 200) * 100}%`
                        : `${((lifetimeData.claimed - 200) / 100) * 100}%`
                    }}
                  ></div>
                </div>
                <div className="text-xs text-gray-600 mt-1.5 text-center font-medium">
                  {lifetimeData.tier === 'early_bird' ? (
                    `${lifetimeData.claimed} / 200 early bird claimed`
                  ) : (
                    `${lifetimeData.claimed - 200} / 100 regular price claimed`
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Sold Out State */
            <div className="border-2 border-gray-400 rounded-lg p-4 mb-6 bg-gray-100 relative overflow-hidden opacity-75">
              <div className="absolute top-0 right-0 bg-gray-600 text-white text-xs font-bold px-3 py-1 transform rotate-12 translate-x-2 -translate-y-1">
                SOLD OUT
              </div>
              
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Crown className="w-5 h-5 text-gray-500" />
                    <span className="font-bold text-gray-600">Lifetime Access</span>
                  </div>
                  <div className="text-sm text-gray-500">All 300 lifetime spots claimed!</div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-gray-600 line-through">$299</div>
                </div>
              </div>
              
              <div className="bg-white bg-opacity-50 rounded-lg p-2 border border-gray-300">
                <div className="text-sm font-semibold text-gray-700 text-center">
                  ✓ All lifetime licenses sold
                </div>
                <div className="mt-2 bg-gray-300 rounded-full h-2 overflow-hidden">
                  <div className="bg-gray-500 h-full w-full"></div>
                </div>
                <div className="text-xs text-gray-600 mt-1 text-center">
                  300 / 300 claimed (200 early bird + 100 regular)
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleBuyPro}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors"
            >
              View Pricing & Buy PRO
            </button>
            
            <button
              onClick={onEnterLicense}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2 px-4 rounded-lg transition-colors"
            >
              I Have a License Key
            </button>

            <button
              onClick={handleManageSubscription}
              className="w-full text-blue-600 hover:text-blue-700 font-medium py-2 px-4 rounded-lg transition-colors"
            >
              Manage Subscription
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
