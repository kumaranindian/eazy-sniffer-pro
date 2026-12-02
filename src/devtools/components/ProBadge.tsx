// PRO Badge - Shows on restricted features

import React from 'react';
import { Crown } from 'lucide-react';

interface ProBadgeProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const ProBadge: React.FC<ProBadgeProps> = ({ size = 'sm', showText = true }) => {
  const sizeClasses = {
    sm: 'text-xs px-1.5 py-0.5',
    md: 'text-sm px-2 py-1',
    lg: 'text-base px-3 py-1.5',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <span className={`inline-flex items-center gap-1 bg-gradient-to-r from-yellow-400 to-orange-500 text-white font-bold rounded ${sizeClasses[size]}`}>
      <Crown className={iconSizes[size]} />
      {showText && <span>PRO</span>}
    </span>
  );
};
