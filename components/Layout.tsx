
import React from 'react';

interface LayoutProps {
  children: React.ReactNode;
  step: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, step }) => {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center font-bebas text-xl text-white italic">RWJ</div>
            <h1 className="font-bebas text-2xl tracking-wider text-slate-100 uppercase">Script Master AI</h1>
          </div>
          <div className="flex gap-4">
            {['Setup', 'Ideas', 'Script', 'Images'].map((s) => (
              <div 
                key={s}
                className={`text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full border transition-all ${
                  step === s.toLowerCase() 
                  ? 'bg-red-600 border-red-500 text-white' 
                  : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {s}
              </div>
            ))}
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-7xl mx-auto w-full p-4 md:p-8">
        {children}
      </main>
      <footer className="py-6 border-t border-slate-800 text-center text-slate-500 text-sm">
        RWJ Script Master AI &copy; {new Date().getFullYear()} - Professional YouTube Content Suite
      </footer>
    </div>
  );
};
