/**
 * Donation Modal Component
 * Shows donation options with Razorpay links
 */

import React from 'react';
import { X, Heart, Coffee, Sparkles } from 'lucide-react';

interface DonationModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DonationModal: React.FC<DonationModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const donationOptions = [
    {
      amount: 250,
      inr: '₹250',
      usd: '$3',
      label: 'Buy me a coffee',
      icon: <Coffee className="w-6 h-6" />,
      url: 'https://rzp.io/rzp/d8Wiq14',
      color: 'from-amber-500 to-orange-500',
    },
    {
      amount: 500,
      inr: '₹500',
      usd: '$6',
      label: 'Support development',
      icon: <Heart className="w-6 h-6" />,
      url: 'https://rzp.io/rzp/4M6zr10B',
      color: 'from-pink-500 to-rose-500',
    },
    {
      amount: 0,
      inr: 'Custom',
      usd: 'Amount',
      label: 'Choose your amount',
      icon: <Sparkles className="w-6 h-6" />,
      url: 'https://rzp.io/rzp/yFL4Jrj',
      color: 'from-purple-500 to-indigo-500',
    },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full animate-slide-in">
        {/* Header */}
        <div className="relative bg-gradient-to-br from-red-500 to-orange-500 text-white p-6 rounded-t-2xl">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="flex items-center gap-3 mb-2">
            <Heart className="w-8 h-8 fill-current" />
            <h2 className="text-2xl font-bold">Support API Sniffer Pro</h2>
          </div>
          <p className="text-white/90">
            Help keep this extension free and actively maintained
          </p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          <div className="text-center space-y-2">
            <p className="text-gray-700">
              🎉 Great! You've successfully exported your first report.
            </p>
            <p className="text-gray-600 text-sm">
              If you find API Sniffer Pro helpful, consider supporting its development.
              Your contribution helps maintain and improve the extension.
            </p>
          </div>

          {/* Donation Options */}
          <div className="space-y-3">
            {donationOptions.map((option, index) => (
              <a
                key={index}
                href={option.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block group"
              >
                <div className={`relative overflow-hidden rounded-xl bg-gradient-to-r ${option.color} p-4 text-white transition-transform hover:scale-[1.02] shadow-lg hover:shadow-xl`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-white/20 rounded-lg p-2">
                        {option.icon}
                      </div>
                      <div>
                        <div className="font-semibold">{option.label}</div>
                        <div className="text-sm text-white/90">
                          {option.inr} {option.amount > 0 && `• ${option.usd}`}
                        </div>
                      </div>
                    </div>
                    <div className="text-2xl font-bold opacity-90">
                      {option.amount > 0 ? option.inr : '💝'}
                    </div>
                  </div>
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16"></div>
                </div>
              </a>
            ))}
          </div>

          {/* Footer */}
          <div className="text-center space-y-3">
            <p className="text-xs text-gray-500">
              All donations are processed securely through Razorpay
            </p>
            <button
              onClick={onClose}
              className="text-sm text-gray-600 hover:text-gray-800 underline"
            >
              Maybe later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DonationModal;
