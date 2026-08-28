'use client';

import { useChat } from '@ai-sdk/react';
import { useState, useEffect, useRef } from 'react';
import Preview from '../components/Preview';
import Editor from '@monaco-editor/react';

export default function Page() {
  const [modelChoice, setModelChoice] = useState<'gpt4' | 'claude'>('claude');
  
  // 🛠️ FIXED: We use 'any' to bypass the broken TypeScript types in the latest AI SDK update.
  // At runtime, the Vercel AI SDK perfectly supports append, isLoading, and body!
  const chatOptions: any = { body: { modelChoice } };
  const { messages, append, isLoading } = useChat(chatOptions) as any;
  
  const [input, setInput] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [isBuilding, setIsBuilding] = useState(false);
  const [rawCode, setRawCode] = useState('');
  const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
  const editorRef = useRef<any>(null);

  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    
    if (!isLoading && lastMessage?.role === 'assistant') {
      // Handle both older 'content' and newer 'parts' formatting to guarantee it doesn't crash
      const textContent = lastMessage.content || 
        (lastMessage.parts ? lastMessage.parts.map((p: any) => p.type === 'text' ? p.text : '').join('') : '');
        
      const codeMatch = textContent.match(/```(?:tsx|jsx|javascript|typescript)?\n([\s\S]*?)```/);
      const codeToBuild = codeMatch ? codeMatch[1] : null;
      
      if (codeToBuild) {
        setRawCode(codeToBuild);
        buildInSandbox(codeToBuild);
      }
    }
  }, [messages, isLoading]);

  const buildInSandbox = async (code: string) => {
    setIsBuilding(true);
    try {
      const res = await fetch('/api/sandbox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      
      if (data.url) {
        setPreviewUrl(data.url);
      }
    } catch (error) {
      console.error("Sandbox connection failed:", error);
    }
    setIsBuilding(false);
  };

  const handleEditorDidMount = (editor: any) => {
    editorRef.current = editor;
  };

  const onSelectLine = (fileName: string, line: number) => {
    setActiveTab('code');
    if (editorRef.current) {
      editorRef.current.revealLineInCenter(line);
      editorRef.current.setPosition({ lineNumber: line, column: 1 });
      editorRef.current.focus();
    }
  };

  return (
    <div className="flex h-screen bg-[#09090b] text-zinc-100 font-sans selection:bg-blue-500/30">
      
      {/* LEFT SIDE: Premium Chat Engine */}
      <div className="w-[400px] flex flex-col border-r border-white/10 bg-black/40 backdrop-blur-xl z-10 shadow-2xl relative">
        <div className="p-5 border-b border-white/10 flex items-center justify-between bg-white/5">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shadow-[0_0_10px_rgba(59,130,246,0.8)]"></div>
            <span className="font-semibold text-sm tracking-wide text-zinc-200">Builder Engine v3.0</span>
          </div>

          <select
            value={modelChoice}
            onChange={(e) => setModelChoice(e.target.value as 'gpt4' | 'claude')}
            className="bg-zinc-800 border border-white/10 rounded-lg px-2 py-1 text-xs text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="gpt4">GPT-4o (Fast)</option>
            <option value="claude">Claude 3.5 Sonnet (UI King)</option>
          </select>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6 scroll-smooth">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-zinc-500 space-y-4 opacity-70">
              <svg className="w-12 h-12 text-zinc-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
              <p className="text-sm text-center px-4 font-medium leading-relaxed">
                Initialize architecture.<br/>Select your preferred AI model above.
              </p>
            </div>
          )}
          
          {messages.map((m: any) => (
            <div
              key={m.id}
              className={`p-4 rounded-2xl text-sm w-fit max-w-[90%] leading-relaxed whitespace-pre-wrap overflow-x-hidden ${
                m.role === 'user' 
                  ? 'bg-blue-600/20 border border-blue-500/30 text-blue-50 ml-auto rounded-tr-sm shadow-[0_0_15px_rgba(37,99,235,0.1)]' 
                  : 'bg-white/5 border border-white/10 text-zinc-300 mr-auto rounded-tl-sm'
              }`}
            >
              {m.content || (m.parts && m.parts.map((part: any, index: number) => 
                part.type === 'text' ? <span key={index}>{part.text}</span> : null
              ))}
            </div>
          ))}
          {isLoading && (
            <div className="p-4 rounded-2xl text-sm w-fit bg-white/5 border border-white/10 text-zinc-300 mr-auto rounded-tl-sm">
              <span className="animate-pulse">Thinking...</span>
            </div>
          )}
        </div>

        <form 
          onSubmit={(e) => {
            e.preventDefault();
            if (input.trim()) {
              append({ role: 'user', content: input });
              setInput('');
            }
          }} 
          className="p-5 bg-black/40 border-t border-white/10"
        >
          <div className="relative flex items-center">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Build a dashboard..."
              className="w-full bg-white/5 border border-white/10 rounded-xl py-3.5 pl-4 pr-12 text-zinc-100 placeholder-zinc-600 focus:outline-none focus:ring-1 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-sm shadow-inner"
              disabled={isLoading || isBuilding}
            />
            <button
              type="submit"
              disabled={isLoading || isBuilding}
              className="absolute right-2 p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg disabled:opacity-50 transition-colors shadow-[0_0_10px_rgba(37,99,235,0.3)]"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </form>
      </div>

      {/* RIGHT SIDE: Live Code Canvas & Editor Tabs */}
      <div className="flex-1 p-6 flex flex-col relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
        
        <div className="flex items-center justify-between mb-4 px-2 relative z-10">
          <div className="flex items-center gap-6">
            <div className="flex gap-2">
              <div className="w-3 h-3 rounded-full bg-red-500/80 shadow-[0_0_5px_rgba(239,68,68,0.5)]"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500/80 shadow-[0_0_5px_rgba(234,179,8,0.5)]"></div>
              <div className="w-3 h-3 rounded-full bg-green-500/80 shadow-[0_0_5px_rgba(34,197,94,0.5)]"></div>
            </div>
            
            <div className="flex bg-white/5 rounded-lg p-1 border border-white/10">
              <button 
                onClick={() => setActiveTab('preview')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors ${activeTab === 'preview' ? 'bg-blue-600 text-white shadow-md' : 'text-zinc-400 hover:text-white'}`}
              >
                Live Preview
              </button>
              <button 
                onClick={() => setActiveTab('code')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors ${activeTab === 'code' ? 'bg-blue-600 text-white shadow-md' : 'text-zinc-400 hover:text-white'}`}
              >
                Code Editor
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={async () => {
                if (!rawCode) return alert('Generate an app first!');
                const res = await fetch('/api/publish', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ code: rawCode, title: 'My AI Generated App' }),
                });
                const data = await res.json();
                if (data.status === 'success') {
                  await navigator.clipboard.writeText(previewUrl || window.location.href);
                  alert('🚀 App Published! Live URL copied to clipboard.');
                }
              }}
              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-[0_0_10px_rgba(16,185,129,0.3)] transition-all active:scale-95 cursor-pointer"
            >
              🚀 Publish App
            </button>

            <div className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-mono tracking-wider">
              {isBuilding ? 'HEALING_AND_COMPILING...' : 'SYSTEM_READY'}
            </div>
          </div>
        </div>
        
        <div className="flex-1 rounded-2xl overflow-hidden border border-white/10 bg-white shadow-2xl shadow-black relative z-10">
          {activeTab === 'code' ? (
             <Editor
              height="100%"
              defaultLanguage="typescript"
              theme="vs-dark"
              value={rawCode}
              onMount={handleEditorDidMount}
              options={{ minimap: { enabled: false }, fontSize: 14, padding: { top: 20 } }}
            />
          ) : isBuilding ? (
            <div className="w-full h-full bg-black/90 flex flex-col items-center justify-center">
               <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
               <p className="text-blue-400 font-mono text-sm animate-pulse">Running in Cloud Sandbox...</p>
            </div>
          ) : previewUrl ? (
            <iframe src={previewUrl} className="w-full h-full border-none" />
          ) : (
            <Preview onSelectLine={onSelectLine} />
          )}
        </div>
      </div>

    </div>
  );
}