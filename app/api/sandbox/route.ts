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

    await sbx.files.write('/workspace/App.tsx', code);

    let execution = await sbx.runCode('npm run build');

    let attempts = 0;
    const maxAttempts = 3;
    let currentCode = code;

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
              content: 'You are an expert React/Next.js debugger. Fix the provided code based on the compilation error. Return raw code only without markdown formatting.',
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

      await sbx.files.write('/workspace/App.tsx', currentCode);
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

    // Fixed: E2B now uses 'sbx.id' instead of 'getHostname()'
    const host = sbx.id;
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