import { NextResponse } from 'next/server';
import { Sandbox } from '@e2b/code-interpreter';

export async function POST(req: Request) {
  try {
    const { code } = await req.json();

    if (!code) {
      return NextResponse.json({ error: 'No code provided' }, { status: 400 });
    }

    const sbx = await Sandbox.create({
      apiKey: process.env.E2B_API_KEY,
    });

    // 1. NEW MULTI-FILE PARSER
    // This scans the AI's output for <file path="..."> tags and builds them individually
    const fileRegex = /<file path="([^"]+)">([\s\S]*?)<\/file>/g;
    let match;
    let fileCount = 0;

    while ((match = fileRegex.exec(code)) !== null) {
      const filePath = match[1];
      const fileContent = match[2].trim();
      
      // Write each specific file into the cloud computer's workspace
      await sbx.files.write(`/workspace/${filePath}`, fileContent);
      fileCount++;
    }

    // Fallback: If the AI forgets to use XML tags, default to writing a single App.tsx file
    if (fileCount === 0) {
      await sbx.files.write('/workspace/App.tsx', code);
    }

    let execution = await sbx.runCode('npm run build');

    let attempts = 0;
    const maxAttempts = 3;
    let currentCode = code;

    // 2. UPGRADED SELF-HEALING LOOP
    while (execution.error && attempts < maxAttempts) {
      attempts++;

      const fixResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [
            {
              role: 'system',
              content: 'You are an expert React debugger. Fix the code based on the compilation error. You MUST use <file path="...">...</file> XML tags for every file you fix.',
            },
            {
              role: 'user',
              content: `Code:\n${currentCode}\n\nCompilation Error:\n${execution.error}`,
            },
          ],
        }),
      });

      const fixData = await fixResponse.json();
      currentCode = fixData.choices?.[0]?.message?.content ?? currentCode;

      // Re-parse and write the newly healed multi-file code
      const healRegex = /<file path="([^"]+)">([\s\S]*?)<\/file>/g;
      let healMatch;
      let healFileCount = 0;
      
      while ((healMatch = healRegex.exec(currentCode)) !== null) {
        await sbx.files.write(`/workspace/${healMatch[1]}`, healMatch[2].trim());
        healFileCount++;
      }
      
      if (healFileCount === 0) {
         await sbx.files.write('/workspace/App.tsx', currentCode);
      }

      execution = await sbx.runCode('npm run build');
    }

    if (execution.error) {
      await sbx.kill();
      return NextResponse.json({
        status: 'failed',
        error: execution.error,
        code: currentCode,
      }, { status: 500 });
    }

    const host = sbx.getHost(3000);
    await sbx.kill();

    return NextResponse.json({
      status: 'success',
      url: `https://${host}`,
      code: currentCode,
      healed: attempts > 0,
      attempts,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Internal sandbox execution error' },
      { status: 500 }
    );
  }
}