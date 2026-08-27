'use client';

import { useChat } from '@ai-sdk/react';
import { useState } from 'react';

export default function Page() {
  // AI SDK 5.0 separates the input state from the useChat hook
  const { messages, sendMessage, status } = useChat();
  const [input, setInput] = useState('');

  return (
    <div className="flex flex-col h-screen bg-gray-900 text-white">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`p-3 rounded-lg max-w-xl ${
              m.role === 'user' ? 'bg-blue-600 ml-auto' : 'bg-gray-800 mr-auto'
            }`}
          >
            {/* Messages now use a parts array instead of a single content string */}
            {m.parts.map((part, index) => 
              part.type === 'text' ? <span key={index}>{part.text}</span> : null
            )}
          </div>
        ))}
      </div>

      <form 
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) {
            sendMessage({ text: input });
            setInput('');
          }
        }} 
        className="p-4 bg-gray-800 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask AI to build something..."
          className="flex-1 p-2 rounded bg-gray-700 text-white border border-gray-600 focus:outline-none"
          disabled={status !== 'ready'}
        />
        <button
          type="submit"
          disabled={status !== 'ready'}
          className="px-4 py-2 bg-blue-500 rounded hover:bg-blue-600 font-bold disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}