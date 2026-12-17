import React from 'react';

type SkeletonProps = {
  className?: string;
};

export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => (
  <span
    aria-hidden="true"
    className={`block animate-pulse rounded-md bg-slate-200/80 motion-reduce:animate-none ${className}`}
  />
);

export const CardSkeleton: React.FC<{ rows?: number; className?: string }> = ({ rows = 3, className = '' }) => (
  <div className={`border border-[#e1e4e8] bg-white p-4 sm:p-5 ${className}`} role="status" aria-label="Loading content">
    <div className="flex items-start gap-3">
      <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-3 w-2/5" />
        <Skeleton className="h-3 w-3/5" />
      </div>
    </div>
    <div className="mt-5 space-y-2">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className={`h-3 ${index === rows - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  </div>
);
