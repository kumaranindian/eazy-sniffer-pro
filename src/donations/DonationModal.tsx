/**
 * Donation Modal Component
 * Professional UI for Stripe donation flow
 */

import React, { useEffect, useRef } from 'react';
import { X, Heart, Star, MessageCircle } from 'lucide-react';
import {
  DONATION_COPY,
  DONATION_AMOUNTS,
  EXTERNAL_LINKS,
  DonationTier,
} from './donationConfig';
import { openDonationLink, openExternalLink, areDonationLinksConfigured } from './donationService';
import { markDonationPromptShown } from './donationStorage';

interface DonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  autoTriggered?: boolean; // True if shown automatically after export
}

export const DonationModal: React.FC<DonationModalProps> = ({
  isOpen,
  onClose,
  autoTriggered = false,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const firstButtonRef = useRef<HTMLButtonElement>(null);

  // Focus management
  useEffect(() => {
    if (isOpen) {
      // Focus first button when modal opens
      firstButtonRef.current?.focus();

      // Trap focus within modal
      const handleTabKey = (e: KeyboardEvent) => {
        if (e.key !== 'Tab') return;

        const focusableElements = modalRef.current?.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );

        if (!focusableElements || focusableElements.length === 0) return;

        const firstElement = focusableElements[0] as HTMLElement;
        const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

        if (e.shiftKey) {
          if (document.activeElement === firstElement) {
            lastElement.focus();
            e.preventDefault();
          }
        } else {
          if (document.activeElement === lastElement) {
            firstElement.focus();
            e.preventDefault();
          }
        }
      };

      document.addEventListener('keydown', handleTabKey);
      return () => document.removeEventListener('keydown', handleTabKey);
    }
  }, [isOpen]);

  // ESC key to close
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  const handleClose = async () => {
    // Mark as shown if auto-triggered
    if (autoTriggered) {
      await markDonationPromptShown();
    }
    onClose();
  };

  const handleDonation = async (tier: DonationTier) => {
    await openDonationLink(tier);
    // Mark as shown after donation attempt
    if (autoTriggered) {
      await markDonationPromptShown();
    }
    onClose();
  };

  const handleExternalLink = async (url: string) => {
    await openExternalLink(url);
  };

  if (!isOpen) return null;

  const linksConfigured = areDonationLinksConfigured();

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="donation-modal-title"
    >
      <div
        ref={modalRef}
        className="bg-white rounded-lg shadow-2xl w-full max-w-md mx-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-pink-500 to-red-500 px-6 py-4 flex items-center justify-between">
          <h2
            id="donation-modal-title"
            className="text-xl font-bold text-white flex items-center gap-2"
          >
            <Heart className="w-5 h-5 fill-white" />
            {DONATION_COPY.title}
          </h2>
          <button
            onClick={handleClose}
            className="text-white hover:bg-white hover:bg-opacity-20 rounded p-1 transition-colors"
            aria-label="Close donation modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-6">
          <p className="text-gray-700 text-base leading-relaxed mb-6 whitespace-pre-line">
            {DONATION_COPY.message}
          </p>

          {/* Donation Buttons */}
          <div className="space-y-3 mb-6">
            <button
              ref={firstButtonRef}
              onClick={() => handleDonation('small')}
              disabled={!linksConfigured}
              className="w-full px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              aria-label={`Donate ${DONATION_AMOUNTS.small.label}`}
            >
              <Heart className="w-4 h-4" />
              Donate {DONATION_AMOUNTS.small.label}
            </button>

            <button
              onClick={() => handleDonation('medium')}
              disabled={!linksConfigured}
              className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              aria-label={`Donate ${DONATION_AMOUNTS.medium.label}`}
            >
              <Heart className="w-4 h-4" />
              Donate {DONATION_AMOUNTS.medium.label}
            </button>

            <button
              onClick={() => handleDonation('large')}
              disabled={!linksConfigured}
              className="w-full px-6 py-3 bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              aria-label={`Donate ${DONATION_AMOUNTS.large.label}`}
            >
              <Heart className="w-4 h-4" />
              Donate {DONATION_AMOUNTS.large.label}
            </button>
          </div>

          {/* Secondary Actions */}
          <div className="border-t pt-4 space-y-2">
            <button
              onClick={() => handleExternalLink(EXTERNAL_LINKS.github)}
              className="w-full px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
              aria-label="Star on GitHub"
            >
              <Star className="w-4 h-4" />
              ⭐ Star on GitHub
            </button>

            <button
              onClick={() => handleExternalLink(EXTERNAL_LINKS.feedback)}
              className="w-full px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm"
              aria-label="Send feedback"
            >
              <MessageCircle className="w-4 h-4" />
              💬 Send feedback
            </button>
          </div>

          {/* Maybe Later Button */}
          <button
            onClick={handleClose}
            className="w-full mt-4 px-4 py-2 text-gray-600 hover:text-gray-800 text-sm font-medium transition-colors"
          >
            {DONATION_COPY.buttonMaybeLater}
          </button>
        </div>

        {/* Footer Note */}
        <div className="bg-gray-50 px-6 py-3 border-t">
          <p className="text-xs text-gray-500 text-center">
            Your donation helps maintain and improve API Sniffer Pro for developers worldwide.
          </p>
        </div>
      </div>
    </div>
  );
};
