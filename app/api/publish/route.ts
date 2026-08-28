import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(req: Request) {
  try {
    const { code, title } = await req.json();

    if (!code) {
      return NextResponse.json({ error: 'No code to publish' }, { status: 400 });
    }

    // Lock the published project into Supabase database
    const { data, error } = await supabase
      .from('ai_websites')
      .insert([
        {
          user_prompt: title || 'Published Project',
          generated_code: code,
        }
      ])
      .select();

    if (error) {
      throw error;
    }

    const projectId = data[0]?.id;

    return NextResponse.json({
      status: 'success',
      projectId,
      message: 'Project successfully published',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Publishing failed' },
      { status: 500 }
    );
  }
}