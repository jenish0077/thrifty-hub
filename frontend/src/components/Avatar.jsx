import React from 'react';
import { User } from 'lucide-react';

const Avatar = ({ src, name = '', size = 'md', className = '' }) => {
  const sizeClasses = {
    xs: 'w-6 h-6 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-20 h-20 text-2xl',
  }[size] || 'w-10 h-10 text-sm';

  const iconSizes = {
    xs: 'w-3 h-3',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-10 h-10',
  }[size] || 'w-5 h-5';

  const initial = name?.trim() ? name.trim().charAt(0).toUpperCase() : '';

  if (src && typeof src === 'string' && src.trim().length > 0) {
    return (
      <img
        src={src}
        alt={name || 'User Avatar'}
        className={`${sizeClasses} rounded-full object-cover ring-2 ring-emerald-500/20 shadow-xs ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClasses} rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center select-none shadow-xs border border-emerald-200 flex-shrink-0 ${className}`}
      title={name || 'User'}
    >
      {initial ? initial : <User className={iconSizes} />}
    </div>
  );
};

export default Avatar;
