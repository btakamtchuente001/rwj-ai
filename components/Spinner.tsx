
import React from 'react';

export const Spinner: React.FC<{ message?: string }> = ({ message }) => (
  <div className="flex flex-col items-center justify-center p-12 space-y-4">
    <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
    {message && <p className="text-slate-400 font-medium animate-pulse">{message}</p>}
  </div>
);
