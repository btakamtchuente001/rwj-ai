
import React, { useState, useEffect, useRef } from 'react';
import { Layout } from './components/Layout';
import { Spinner } from './components/Spinner';
import { VideoIdea, AppState, AppStep, SEOData, VideoProduction } from './types';
import { GeminiService } from './services/geminiService';

const gemini = new GeminiService();

const STORAGE_KEY = 'rwj_script_master_state';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          // Restore the step if it was saved, otherwise default to setup
          step: parsed.step || AppStep.SETUP,
          isLoading: false,
          error: null
        };
      } catch (e) {
        console.error("Failed to load saved state", e);
      }
    }
    return {
      step: AppStep.SETUP,
      selectedIdea: null,
      ideas: [],
      completedIdeas: [],
      script: "",
      seo: null,
      production: null,
      isLoading: false,
      loadingMessage: "",
      error: null
    };
  });

  const scriptEndRef = useRef<HTMLDivElement>(null);

  // Sync state to localStorage whenever state changes
  useEffect(() => {
    const dataToSave = {
      ideas: state.ideas,
      completedIdeas: state.completedIdeas,
      selectedIdea: state.selectedIdea,
      script: state.script,
      seo: state.seo,
      production: state.production,
      step: state.step // Keep track of current step
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
  }, [state]);

  useEffect(() => {
    if (state.step === AppStep.SCRIPT && scriptEndRef.current) {
      scriptEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [state.script, state.step]);

  const generateIdeas = async () => {
    setState(prev => ({ ...prev, isLoading: true, loadingMessage: "Curating a 30-Day Viral Hit List...", error: null }));
    try {
      const ideas = await gemini.generate30DayIdeas();
      setState(prev => ({ ...prev, ideas, completedIdeas: [], step: AppStep.IDEAS, isLoading: false }));
    } catch (err) {
      setState(prev => ({ ...prev, error: "Failed to generate ideas. Try again.", isLoading: false }));
    }
  };

  const selectIdea = async (idea: VideoIdea) => {
    // If the idea is already selected and has a script, just navigate there
    if (state.selectedIdea?.title === idea.title && state.script) {
      setState(prev => ({ ...prev, step: AppStep.SCRIPT }));
      return;
    }

    setState(prev => ({ 
      ...prev, 
      selectedIdea: idea, 
      isLoading: true, 
      loadingMessage: "Writing High-Tension Master Script (9-16 Min Duration)...", 
      script: "", 
      seo: null,
      production: null
    }));
    try {
      const { script, seo } = await gemini.generateScriptAndSEO(idea, (text) => {});
      setState(prev => ({ ...prev, script, seo, step: AppStep.SCRIPT, isLoading: false }));
    } catch (err) {
      setState(prev => ({ ...prev, error: "Failed to generate script and SEO metadata.", isLoading: false }));
    }
  };

  const generateImages = async () => {
    if (!state.script || !state.selectedIdea) return;
    
    // If production already exists, just navigate to the images view without regenerating
    if (state.production) {
      setState(prev => ({ ...prev, step: AppStep.IMAGES }));
      return;
    }

    setState(prev => ({ ...prev, isLoading: true, loadingMessage: "Engineering Character Guides & Dynamic Storyboard...", error: null }));
    try {
      const production = await gemini.generateImagePrompts(state.script);
      setState(prev => ({ 
        ...prev, 
        production, 
        step: AppStep.IMAGES, 
        isLoading: false
      }));
    } catch (err) {
      setState(prev => ({ ...prev, error: "Failed to generate storyboard.", isLoading: false }));
    }
  };

  const markAsComplete = () => {
    if (!state.selectedIdea) return;
    const title = state.selectedIdea.title;
    setState(prev => ({
      ...prev,
      completedIdeas: prev.completedIdeas.includes(title) ? prev.completedIdeas : [...prev.completedIdeas, title],
      step: AppStep.IDEAS,
      selectedIdea: null,
      script: "",
      seo: null,
      production: null
    }));
  };

  const resetAll = () => {
    if (confirm("Are you sure? This will delete your current 30-day plan and all progress.")) {
      localStorage.removeItem(STORAGE_KEY);
      setState({
        step: AppStep.SETUP,
        selectedIdea: null,
        ideas: [],
        completedIdeas: [],
        script: "",
        seo: null,
        production: null,
        isLoading: false,
        loadingMessage: "",
        error: null
      });
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const renderScript = (text: string) => {
    if (!text) return null;
    const parts = text.split(/(\(.*?\))/g);
    return parts.map((part, i) => {
      if (part.startsWith('(') && part.endsWith(')')) {
        return (
          <span 
            key={i} 
            style={{ userSelect: 'none', WebkitUserSelect: 'none', MozUserSelect: 'none' }}
            className="pointer-events-none text-red-500 font-black italic bg-red-500/10 px-1 rounded mx-1 text-sm inline-block transform -rotate-1 select-none"
            title="Sound Effect (Not Copied)"
          >
            {part}
          </span>
        );
      }
      return part;
    });
  };

  return (
    <Layout step={state.step}>
      {/* FULL SCREEN LOADING OVERLAY */}
      {state.isLoading && (
        <div className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-2xl flex flex-col items-center justify-center p-6 text-center animate-in fade-in duration-300">
          <div className="relative">
            <div className="absolute inset-0 bg-red-600 rounded-full blur-3xl opacity-20 animate-pulse"></div>
            <Spinner />
          </div>
          <div className="mt-10 space-y-4">
            <h3 className="text-4xl font-bebas text-white tracking-widest uppercase animate-pulse">{state.loadingMessage}</h3>
            <div className="w-64 h-1 bg-slate-800 rounded-full mx-auto overflow-hidden">
               <div className="h-full bg-red-600 animate-progress origin-left"></div>
            </div>
            <p className="text-slate-500 max-w-lg mx-auto italic text-sm">Our AI is crunching thousands of details to ensure your production is professional and cinematic.</p>
          </div>
        </div>
      )}

      {state.error && (
        <div className="mb-6 p-4 bg-red-900/30 border border-red-800 text-red-200 rounded-xl flex justify-between items-center">
          <p>{state.error}</p>
          <button onClick={() => setState(prev => ({ ...prev, error: null }))} className="text-sm font-bold opacity-70 hover:opacity-100 uppercase tracking-tighter">Dismiss</button>
        </div>
      )}

      {state.step === AppStep.SETUP && (
        <div className="max-w-3xl mx-auto text-center space-y-8 py-20">
          <div className="space-y-4">
            <h2 className="text-7xl font-bebas text-white tracking-wide leading-none">The Ultimate RWJ <br/><span className="text-red-600">Script Master AI</span></h2>
            <p className="text-slate-400 text-xl leading-relaxed max-w-xl mx-auto">
              Professional 9-16 minute narrative generation with Eleven Labs SFX, Dynamic Storyboards, and High-SEO Metadata.
            </p>
          </div>
          <div className="flex flex-col items-center gap-4">
            <button 
              onClick={state.ideas.length > 0 ? () => setState(prev => ({ ...prev, step: AppStep.IDEAS })) : generateIdeas}
              className="group relative inline-flex items-center justify-center px-14 py-6 font-bold text-white transition-all duration-200 bg-red-600 font-pj rounded-2xl focus:outline-none hover:bg-red-700 shadow-2xl shadow-red-900/40"
            >
              {state.ideas.length > 0 ? "Resume Current Plan" : "Generate Viral 30-Day Plan"}
            </button>
            {state.ideas.length > 0 && (
              <button onClick={resetAll} className="text-slate-500 text-xs font-bold uppercase hover:text-red-500 transition-colors">Start Completely Fresh</button>
            )}
          </div>
        </div>
      )}

      {state.step === AppStep.IDEAS && (
        <div className="space-y-8 animate-in fade-in duration-500">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-6">
            <div>
              <h2 className="text-5xl font-bebas text-white tracking-wider">MONTHLY PRODUCTION PLAN</h2>
              <p className="text-slate-500 text-lg">30 Shocking Long-Form Story Concepts</p>
            </div>
            <div className="flex gap-4">
              <button 
                onClick={generateIdeas} 
                className="px-6 py-2 bg-slate-800 border border-slate-700 text-slate-200 text-xs font-bold uppercase rounded-xl hover:bg-slate-700"
              >
                New Plan
              </button>
              <button onClick={resetAll} className="px-6 py-2 border border-red-600/30 text-red-500 text-xs font-bold uppercase rounded-xl hover:bg-red-600/10">Full Reset</button>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {state.ideas.map((idea, idx) => {
              const isCompleted = state.completedIdeas.includes(idea.title);
              return (
                <button 
                  key={idx}
                  onClick={() => selectIdea(idea)}
                  className={`text-left p-8 bg-slate-900 border ${isCompleted ? 'border-green-500/50 grayscale-[0.5]' : 'border-slate-800'} rounded-3xl hover:border-red-500 hover:bg-slate-800 transition-all group relative overflow-hidden`}
                >
                  {isCompleted && (
                    <div className="absolute top-0 left-0 bg-green-500 text-slate-950 px-3 py-1 font-black text-[10px] uppercase tracking-widest z-10 rounded-br-xl shadow-lg">
                      COMPLETED
                    </div>
                  )}
                  <div className="absolute top-0 right-0 p-4 text-slate-800 font-bebas text-5xl group-hover:text-red-900 transition-colors">
                    {idx + 1}
                  </div>
                  <h3 className={`text-2xl font-bold ${isCompleted ? 'text-slate-500' : 'text-slate-100'} mb-3 pr-10 group-hover:text-red-400 leading-tight`}>{idea.title}</h3>
                  <p className="text-sm text-slate-400 leading-relaxed italic border-l-2 border-slate-700 pl-4">"{idea.concept}"</p>
                  <div className="mt-8 flex items-center text-xs font-bold text-red-600 uppercase tracking-[0.2em] opacity-0 group-hover:opacity-100 transition-opacity">
                    {isCompleted ? 'View Production' : 'Generate Production Suite'} &rarr;
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {state.step === AppStep.SCRIPT && (
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in slide-in-from-bottom duration-500 pb-20">
           <div className="lg:col-span-2 space-y-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-6">
              <div className="flex-1">
                <span className="text-red-500 font-bold text-[10px] uppercase tracking-[0.3em] mb-2 block">Long-Form Master Script</span>
                <h2 className="text-5xl font-bebas text-white leading-none tracking-tight">{state.selectedIdea?.title}</h2>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setState(prev => ({ ...prev, step: AppStep.IDEAS }))} className="px-5 py-2 text-xs font-bold uppercase bg-slate-800 border border-slate-700 rounded-xl text-slate-300 transition-all hover:bg-slate-700">Back to Plan</button>
                <button 
                  onClick={generateImages}
                  className="px-6 py-2 text-xs font-bold uppercase bg-red-600 rounded-xl text-white shadow-xl shadow-red-900/30 transition-all hover:bg-red-700"
                >
                  {state.production ? 'View Storyboard' : 'Build Master Storyboard'}
                </button>
              </div>
            </div>

            <div className="bg-slate-900/90 border border-slate-800 rounded-[3rem] p-12 shadow-2xl relative overflow-hidden">
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 via-red-900 to-transparent"></div>
               <div className="prose prose-invert max-w-none">
                <div className="whitespace-pre-wrap leading-[1.9] text-xl text-slate-200 font-normal selection:bg-red-600/40">
                  {renderScript(state.script)}
                </div>
                <div ref={scriptEndRef} className="h-20" />
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="sticky top-24 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 space-y-6 shadow-xl text-pretty">
                <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                   <div className="w-3 h-8 bg-red-600 rounded-full shadow-[0_0_15px_rgba(220,38,38,0.5)]"></div>
                   <h3 className="font-bebas text-3xl text-white tracking-widest">SEO SUITE</h3>
                </div>
                
                {state.seo && (
                  <>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Description</label>
                        <button onClick={() => copyToClipboard(state.seo?.description || '')} className="text-[10px] text-red-500 hover:text-red-400 font-black uppercase">Copy</button>
                      </div>
                      <div className="bg-slate-950 p-5 rounded-3xl text-xs text-slate-400 border border-slate-800 max-h-56 overflow-y-auto leading-relaxed shadow-inner">
                        {state.seo.description}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">Hashtags</label>
                        <button onClick={() => copyToClipboard(state.seo?.hashtags.join(' ') || '')} className="text-[10px] text-red-500 hover:text-red-400 font-black uppercase">Copy</button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {state.seo.hashtags.map(tag => (
                          <span key={tag} className="px-4 py-2 bg-red-950/20 border border-red-900/30 text-red-400 rounded-xl text-[10px] font-black uppercase tracking-widest">{tag}</span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black uppercase text-slate-500 tracking-widest">YT Tags</label>
                        <button onClick={() => copyToClipboard(state.seo?.tags || '')} className="text-[10px] text-red-500 hover:text-red-400 font-black uppercase">Copy</button>
                      </div>
                      <div className="bg-slate-950 p-4 rounded-2xl text-[10px] text-slate-600 border border-slate-800 break-all font-mono leading-tight">
                        {state.seo.tags}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {state.step === AppStep.IMAGES && state.production && (
        <div className="space-y-12 animate-in zoom-in duration-500 pb-32">
           <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800 pb-10">
            <div>
              <h2 className="text-6xl font-bebas text-white tracking-widest leading-none">PRODUCTION ASSETS</h2>
              <p className="text-slate-400 text-xl">Characters, Main Scene & Dynamic Storyboard</p>
            </div>
            <div className="flex gap-4">
              <button onClick={() => setState(prev => ({ ...prev, step: AppStep.SCRIPT }))} className="px-8 py-4 text-xs font-bold uppercase bg-slate-800 border border-slate-700 rounded-2xl hover:bg-slate-700 text-slate-300 transition-all shadow-xl">Back to Script</button>
              <button onClick={markAsComplete} className="px-8 py-4 text-xs font-bold uppercase bg-green-600 rounded-2xl text-white shadow-xl shadow-green-900/30 transition-all hover:scale-105 active:scale-95">Complete Topic</button>
            </div>
          </div>

          {/* CHARACTER & MAIN SCENE SECTION */}
          <section className="space-y-10 max-w-5xl mx-auto">
             <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div className="space-y-6">
                 <h3 className="text-3xl font-bebas text-red-600 tracking-widest uppercase">Character Design Guides</h3>
                 <div className="space-y-4">
                  {state.production.characterPrompts.map((char, idx) => (
                    <div key={idx} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 p-3 text-slate-800 font-bebas text-3xl">CHAR {idx + 1}</div>
                      <p className="text-slate-300 text-base leading-relaxed mb-4 italic">"{char}"</p>
                      <button onClick={() => copyToClipboard(char)} className="text-[10px] text-red-500 font-bold uppercase hover:underline">Copy Prompt</button>
                    </div>
                  ))}
                 </div>
               </div>
               <div className="space-y-6">
                 <h3 className="text-3xl font-bebas text-white tracking-widest uppercase">Video Tone & Main Scene</h3>
                 <div className="bg-slate-900 border border-red-600/30 rounded-3xl p-8 shadow-[0_0_30px_rgba(220,38,38,0.1)] relative">
                    <div className="absolute -top-3 left-6 bg-red-600 px-3 py-1 rounded text-[10px] font-black uppercase text-white tracking-widest">Master Tone</div>
                    <p className="text-slate-200 text-lg leading-relaxed mb-6 italic">"{state.production.mainScenePrompt}"</p>
                    <button onClick={() => copyToClipboard(state.production.mainScenePrompt)} className="w-full py-3 bg-red-600/10 border border-red-600/20 text-red-500 rounded-xl text-xs font-bold uppercase hover:bg-red-600/20 transition-all">Copy Main Scene Prompt</button>
                 </div>
               </div>
             </div>
          </section>

          <hr className="border-slate-800 max-w-5xl mx-auto" />

          {/* STORYBOARD SECTION */}
          <section className="space-y-12 max-w-5xl mx-auto">
            <h3 className="text-3xl font-bebas text-white tracking-widest text-center uppercase">Master Storyboard ({state.production.frames.length} Frames)</h3>
            <div className="grid grid-cols-1 gap-14">
              {state.production.frames.map((frame, idx) => (
                <div key={idx} className="bg-slate-900 border border-slate-800 rounded-[3.5rem] p-12 shadow-2xl relative group overflow-hidden border-l-4 border-l-red-600/50">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/5 -mr-10 -mt-10 rounded-full group-hover:bg-red-600/10 transition-colors duration-500"></div>
                  <div className="flex flex-col lg:flex-row gap-12">
                    <div className="lg:w-20 flex flex-col items-center">
                      <div className="w-20 h-20 bg-slate-950 border-2 border-slate-800 rounded-3xl flex items-center justify-center font-bebas text-5xl text-red-500 shadow-2xl group-hover:scale-110 group-hover:border-red-600/50 transition-all">
                        {idx + 1}
                      </div>
                      <div className="mt-6 flex-1 w-1 bg-gradient-to-b from-red-600/20 to-transparent rounded-full"></div>
                    </div>
                    
                    <div className="flex-1 space-y-10">
                      <div className="space-y-5">
                         <div className="flex justify-between items-center">
                            <h4 className="text-[12px] font-black uppercase text-red-600 tracking-[0.4em]">8K HYPER-REALISTIC SCENE PROMPT</h4>
                            <div className="flex items-center gap-3">
                               <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${frame.durationLabel === 'Short' ? 'bg-blue-600/20 text-blue-400 border border-blue-600/30' : 'bg-red-600/20 text-red-400 border border-red-600/30'}`}>
                                 {frame.durationLabel} (Max {frame.durationLabel === 'Short' ? '7' : '10'}s)
                               </span>
                               <button onClick={() => copyToClipboard(frame.visualPrompt)} className="text-[10px] text-slate-500 hover:text-white uppercase font-black tracking-widest bg-slate-800 px-3 py-1 rounded-full">Copy Frame</button>
                            </div>
                         </div>
                         <p className="text-2xl text-slate-100 leading-snug font-medium tracking-tight">{frame.visualPrompt}</p>
                      </div>

                      <div className="bg-slate-950 border border-slate-800 rounded-[2.5rem] p-10 space-y-6 shadow-inner relative group/cinematic">
                         <div className="absolute top-4 right-6 text-red-600 opacity-20 group-hover/cinematic:opacity-100 transition-opacity">
                            <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path d="M2 6a2 2 0 012-2h6a2 2 0 012 2v8a2 2 0 01-2 2H4a2 2 0 01-2-2V6zM14.553 7.106A1 1 0 0014 8v4a1 1 0 00.553.894l2 1A1 1 0 0018 13V7a1 1 0 00-1.447-.894l-2 1z"></path></svg>
                         </div>
                         <div className="flex items-center gap-4">
                            <h4 className="text-[11px] font-black uppercase text-slate-400 tracking-[0.3em] border-b border-slate-800 pb-2">DYNAMIC MOTION & CAMERA DIRECTION</h4>
                         </div>
                         <p className="text-slate-300 text-xl leading-relaxed italic font-light">{frame.cinematicDirection}</p>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="py-20 flex flex-col items-center gap-8 border-t border-slate-800 mt-20">
               <div className="text-center space-y-4">
                 <h3 className="text-4xl font-bebas text-white uppercase tracking-widest">Finished with this video?</h3>
                 <p className="text-slate-500 max-w-md mx-auto italic">Marking as complete will remove it from your active queue and move you back to the monthly plan list.</p>
               </div>
               <button 
                  onClick={markAsComplete}
                  className="px-16 py-6 bg-green-600 text-white font-black uppercase tracking-[0.3em] rounded-3xl shadow-[0_20px_50px_rgba(22,163,74,0.3)] hover:bg-green-500 transition-all hover:scale-105 active:scale-95"
               >
                 Mark Production as Complete
               </button>
            </div>
          </section>
        </div>
      )}
    </Layout>
  );
};

export default App;
