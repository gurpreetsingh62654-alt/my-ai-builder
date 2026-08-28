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

    // 1. DYNAMIC PACKAGE DETECTOR
    // Scans the code for third-party import statements
    const importRegex = /import\s+[\s\S]*?\s+from\s+['"]([^'"]+)['"]/g;
    const detectedPackages = new Set<string>();
    let match;

    while ((match = importRegex.exec(code)) !== null) {
      const pkg = match[1];
      // Exclude local relative files and built-in React/Next.js imports
      if (!pkg.startsWith('.') && !pkg.startsWith('/') && pkg !== 'react' && pkg !== 'react-dom' && !pkg.startsWith('next/')) {
        // Handle scoped packages like @radix-ui/react-dialog -> take base name
        const basePkg = pkg.startsWith('@') ? pkg.split('/').slice(0, 2).join('/') : pkg.split('/')[0];
        detectedPackages.add(basePkg);
      }
    }

    // 2. AUTO-INSTALL PACKAGES IN THE CLOUD VM
    if (detectedPackages.size > 0) {
      const packagesToInstall = Array.from(detectedPackages).join(' ');
      console.log(`Auto-installing missing packages in sandbox: ${packagesToInstall}`);
      await sbx.commands.run(`npm install ${packagesToInstall}`);
    }

    // 3. MULTI-FILE WRITER
    const fileRegex = /<file path="([^"]+)">([\s\S]*?)<\/file>/g;
    let fileMatch;
    let fileCount = 0;

    while ((fileMatch = fileRegex.exec(code)) !== null) {
      await sbx.files.write(`/workspace/${fileMatch[1]}`, fileMatch[2].trim());
      fileCount++;
    }

    if (fileCount === 0) {
      await sbx.files.write('/workspace/App.tsx', code);
    }

    // 4. COMPILE & TEST
    let execution = await sbx.runCode('npm run build');

    let attempts = 0;
    const maxAttempts = 3;
    let currentCode = code;

    // 5. SELF-HEALING RETRY LOOP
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
              content: 'You are an expert React debugger. Fix the code based on the compilation error. Use <file path="...">...</file> XML tags for every file you fix.',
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
} s