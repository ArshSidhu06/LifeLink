import React from 'react';

export const LoadingSkeleton = ({ label = 'Loading data' }) => (
  <div role="status" aria-label={label} className="space-y-4 animate-pulse">
    <span className="sr-only">{label}</span>
    <div className="h-8 w-2/5 rounded-lg bg-slate-200 dark:bg-slate-800" />
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((item) => (
        <div key={item} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <div className="h-5 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800" />
        </div>
      ))}
    </div>
  </div>
);

export const EmptyState = ({ title, description }) => (
  <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
    <p className="text-lg font-black text-slate-900 dark:text-white">{title}</p>
    {description && <p className="mt-2 text-sm font-medium text-slate-500 dark:text-slate-400">{description}</p>}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div role="alert" className="rounded-2xl border border-red-300 bg-red-50 p-5 text-sm font-bold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
    <p>{message || 'Unable to load this page. Please try again.'}</p>
    {onRetry && (
      <button type="button" onClick={onRetry} className="mt-3 min-h-11 rounded-xl bg-red-600 px-4 py-2 text-white hover:bg-red-700">
        Retry
      </button>
    )}
  </div>
);
