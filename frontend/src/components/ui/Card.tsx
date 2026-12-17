import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, className = '', hover = false, ...props }) => {
  return (
    <div
      className={`group relative min-w-0 overflow-hidden rounded-[12px] border border-[#e1e4e8] bg-white text-[#17233b] shadow-[0_2px_10px_rgba(23,35,59,0.035)] ${hover ? 'touch-manipulation transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-px hover:border-[#cfd5dc] hover:shadow-[0_8px_22px_rgba(23,35,59,0.075)] active:translate-y-0 focus-within:border-[#d31d24]/30 motion-reduce:transform-none motion-reduce:transition-none' : ''} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
