import { openai } from '@ai-sdk/openai';
import { streamText, convertToCoreMessages } from 'ai';
import { createClient } from '@supabase/supabase-js';

export const maxDuration = 60;

// Connect to your secure Supabase database using your hidden keys
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    // Grab the user's latest prompt so we can save it
    const lastUserMessage = messages[messages.length - 1].content;

    const result = streamText({
      model: openai('gpt-4o'),
      system: `You are an elite autonomous Next.js and React AI engineer. 
Your objective is to generate production-ready, highly styled React applications using Tailwind CSS.

CRITICAL ARCHITECTURE INSTRUCTIONS:
You must generate modular, multi-file projects. Do not put everything in one file.
You must wrap EVERY generated file in XML tags containing the exact file path, exactly like this example:

<file path="components/Button.tsx">
export default function Button() { return <button>Click</button> }
</file>

<file path="App.tsx">
import Button from './components/Button';
export default function App() { return <div><Button /></div> }
</file>

Always include the full file path in the path attribute. Return complete, executable code without conversational filler.`,
      messages: convertToCoreMessages(messages),
      
      // THE MAGIC SAVE TRIGGER: When the AI finishes typing, save it permanently
      async onFinish({ text }) {
        const { error } = await supabase
          .from('ai_websites')
          .insert([
            { 
              user_prompt: lastUserMessage, 
              generated_code: text 
            }
          ]);
          
        if (error) {
          console.error("Database save failed:", error);
        } else {
          console.log("Project securely saved to Supabase!");
        }
      }
    });

    return result.toDataStreamResponse();
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}