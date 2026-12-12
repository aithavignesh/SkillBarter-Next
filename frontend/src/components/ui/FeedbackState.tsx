import React from 'react';
import { AlertCircle, Inbox } from 'lucide-react';

type EmptyStateProps = {
  title: string;
  description: string;
  action?: React.ReactNode;
};

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action }) => (
  <div className="border border-dashed border-[#d9dde2] bg-white px-5 py-12 text-center sm:py-16">
    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
      <Inbox className="h-5 w-5" aria-hidden="true" />
    </span>
    <h2 className="mt-3 text-sm font-bold text-[#17233b]">{title}</h2>
    <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

type ErrorStateProps = {
  title?: string;
  description: string;
  action?: React.ReactNode;
};

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Something went wrong',
  description,
  action,
}) => (
  <div className="border border-[#f1c8ca] bg-[#fff7f7] px-5 py-12 text-center sm:py-14" role="alert">
    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#b8171d] ring-1 ring-[#f1c8ca]">
      <AlertCircle className="h-5 w-5" aria-hidden="true" />
    </span>
    <h2 className="mt-3 text-sm font-bold text-[#17233b]">{title}</h2>
    <p className="mx-auto mt-1 max-w-md break-words text-xs leading-5 text-slate-600">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
