import { NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

// POST /api/prompts/suggest-negative
// Body: { promptText: string, style?: string, category?: string }
// Returns: { suggestions: string[] } — a curated list of negative-prompt terms
// tailored to the prompt's content, style, and category.
//
// Uses the z-ai LLM to generate a concise, deduplicated list of things to AVOID.
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const promptText = typeof body?.promptText === 'string' ? body.promptText.trim() : '';
    const style = typeof body?.style === 'string' ? body.style.trim() : '';
    const category = typeof body?.category === 'string' ? body.category.trim() : '';

    if (!promptText) {
      return NextResponse.json(
        { error: 'promptText is required' },
        { status: 400 }
      );
    }

    const zai = await ZAI.create();

    const systemPrompt = `You are an expert prompt engineer for AI video / image generation tools.
Your job: given a positive prompt, produce a focused list of NEGATIVE prompt terms — the things to AVOID in the generation.

Rules:
- Return ONLY a comma-separated list of negative terms. No prose, no numbering, no explanation.
- Each term should be 1-4 words, lowercase, concrete and visually meaningful.
- Include 8 to 14 terms.
- Cover common quality issues (blurry, low quality, distorted, watermark, text artifacts) AND style-specific pitfalls relevant to the prompt.
- Do NOT repeat terms. Do NOT include the prompt's positive subjects as negatives.
- Examples of good negative terms: "blurry", "low quality", "extra fingers", "distorted faces", "watermark", "text overlay", "jagged edges", "overexposed", "washed out colors".`;

    const userPrompt = `Positive prompt: "${promptText}"
Style: ${style || 'cinematic'}
Category: ${category || 'general'}

Generate the negative prompt list now. Comma-separated only.`;

    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'assistant', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      thinking: { type: 'disabled' },
    });

    const raw = completion.choices?.[0]?.message?.content ?? '';

    // Parse the comma-separated list, trim, dedupe, drop empties, cap at 14
    const suggestions = raw
      .split(/[,\n]/)
      .map((s) => s.replace(/^[\s•\-"'\d.]+|[\s"']+$/g, '').trim())
      .filter((s) => s.length > 0 && s.length < 60)
      .filter((s, i, arr) => arr.indexOf(s) === i)
      .slice(0, 14);

    if (suggestions.length === 0) {
      // Fallback list if the model returned something unparseable
      return NextResponse.json({
        suggestions: [
          'blurry',
          'low quality',
          'distorted',
          'watermark',
          'text artifacts',
          'overexposed',
          'washed out colors',
          'jagged edges',
        ],
      });
    }

    return NextResponse.json({ suggestions });
  } catch (error) {
    console.error('Error generating negative prompt suggestions:', error);
    // Graceful fallback so the UI still works if the LLM call fails
    return NextResponse.json({
      suggestions: [
        'blurry',
        'low quality',
        'distorted',
        'watermark',
        'text artifacts',
        'overexposed',
        'washed out colors',
        'jagged edges',
      ],
    });
  }
}
