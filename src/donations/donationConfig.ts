/**
 * Donation Configuration
 * Razorpay Payment Links for API Sniffer Pro
 */

export const DONATION_LINKS = {
  small: 'https://rzp.io/rzp/d8Wiq14', // ₹250 donation
  medium: 'https://rzp.io/rzp/4M6zr10B', // ₹500 donation
  large: 'https://rzp.io/rzp/yFL4Jrj', // Custom amount
} as const;

export const DONATION_AMOUNTS = {
  small: { amount: 250, currency: '₹', label: '₹250 ($3)', inr: '₹250', usd: '$3' },
  medium: { amount: 500, currency: '₹', label: '₹500 ($6)', inr: '₹500', usd: '$6' },
  large: { amount: 0, currency: '₹', label: 'Custom Amount', inr: 'Custom', usd: 'Amount' },
} as const;

export const DONATION_COPY = {
  title: 'Support API Sniffer Pro ❤️',
  message: `If API Sniffer Pro saved you debugging time today,
your contribution directly supports ongoing development
and maintenance of developer-focused tools.`,
  buttonMaybeLater: 'Maybe later',
} as const;

export const EXTERNAL_LINKS = {
  github: 'https://github.com/yourusername/api-sniffer-pro',
  feedback: 'https://www.avail404.com/api-sniffer-interest',
} as const;

export type DonationTier = keyof typeof DONATION_LINKS;
