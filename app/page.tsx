'use client';

import { useChat } from '@ai-sdk/react';

export default function Page() {
  const { messages, input, handleInputChange, handleSubmit } = useChat();

  return (
    <div className="flex flex-col min-h-screen bg-neutral-950 text-white font-sans">
      <header className="p-6 border-b border-neutral-800">
        <h1 className="text-xl font-semibold tracking-wide">Premium AI Builder</h1>
      </header>

      <main className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full space-y-6 pb-32">
        {messages.map(m => (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`px-5 py-3 rounded-2xl max-w-[80%] ${m.role === 'user' ? 'bg-white text-black' : 'bg-neutral-900 border border-neutral-800 text-neutral-200'}`}>
              {m.content}
            </div>
          </div>
        ))}
      </main>

      <form onSubmit={handleSubmit} className="fixed bottom-0 w-full bg-neutral-950 p-6 border-t border-neutral-800">
        <div className="max-w-4xl mx-auto flex gap-4">
          <input
            className="flex-1 bg-neutral-900 border border-neutral-700 text-white px-5 py-3 rounded-full focus:outline-none focus:border-neutral-500 transition-colors"
            value={input}
            placeholder="Describe your premium website..."
            onChange={handleInputChange}
          />
          <button type="submit" className="bg-white text-black px-6 py-3 rounded-full font-medium hover:bg-neutral-200 transition-colors">
            Generate
          </button>
        </div>
      </form>
    </div>
  );
}