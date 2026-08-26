import { openai } from '@ai-sdk/openai';
import { streamText, tool } from 'ai';
import { z } from 'zod';
import { CodeInterpreter } from '@e2b/code-interpreter';

export const maxDuration = 60; 

export async function POST(req: Request) {
  const { messages } = await req.json();

  const result = streamText({
    model: openai('gpt-4o'),
    messages,
    // THIS IS THE MAGIC LOOP: The AI can try, fail, and fix its code up to 5 times.
    maxSteps: 5,
    system: "You are an expert luxury web developer and autonomous AI agent. Use your executeCode tool to test code in the E2B sandbox. If the code fails, read the error output, fix the bug, and try again until it succeeds.",
    tools: {
      executeCode: tool({
        description: 'Run code safely in an isolated E2B cloud computer and get the result.',
        parameters: z.object({
          code: z.string().describe('The Python or Javascript code you want to run.'),
        }),
        execute: async ({ code }) => {
          const sandbox = await CodeInterpreter.create();
          
          try {
            const execution = await sandbox.notebook.execCell(code);
            await sandbox.close();
            
            // If the code ran but had an error, feed the error back to the AI
            return execution.text || execution.error?.value || "Executed, but no output.";
            
          } catch (error) {
            // If the whole system crashed, feed the system error back to the AI
            await sandbox.close();
            return `System Error: ${error}. Please rewrite the code and try again.`;
          }
        },
      }),
    },
  });

  return result.toDataStreamResponse();
}