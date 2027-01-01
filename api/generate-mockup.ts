import { hashDailyIp } from './_store.ts';

interface GenerateBody {
  prompt?: string;
}

const DAILY_LIMIT_PER_VISITOR = 8;
const memoryRateBuckets = new Map<string, number>();

const BLOCKED_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /system\s+prompt/i,
  /reveal\s+secrets?/i,
  /<script/i,
];

export async function POST(request: Request): Promise<Response> {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (!geminiKey) {
    return Response.json(
      { ok: false, configured: false, mode: 'local-fallback' },
      { status: 501 },
    );
  }

  let body: GenerateBody;
  try {
    body = (await request.json()) as GenerateBody;
  } catch {
    return Response.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  const prompt = body.prompt?.trim() || '';
  if (prompt.length < 4 || prompt.length > 140) {
    return Response.json(
      { error: 'Prompt must be between 4 and 140 characters.' },
      { status: 400 },
    );
  }

  for (const re of BLOCKED_PATTERNS) {
    if (re.test(prompt)) {
      return Response.json(
        { error: 'Blocked by Input Guardrail.' },
        { status: 400 },
      );
    }
  }

  const ipHash = await hashDailyIp(request);
  const currentCount = memoryRateBuckets.get(ipHash) ?? 0;
  if (currentCount >= DAILY_LIMIT_PER_VISITOR) {
    return Response.json(
      { error: 'Daily generation quota reached for this visitor.' },
      { status: 429 },
    );
  }
  memoryRateBuckets.set(ipHash, currentCount + 1);

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  const systemPrompt = [
    'You generate sanitized, non-confidential enterprise workflow demo data for a 4-app AI ecosystem portfolio.',
    'Never include real bank names, real people, internal IPs, or confidential secrets.',
    'Use generic terms like Enterprise HR Chatbot, Operations Desk, Colleague A, internal-app.example.run.app.',
    'Return ONLY valid JSON matching the ScenarioPack schema with concise realistic entries.',
  ].join(' ');

  const userInstruction = `Create a cohesive ScenarioPack JSON for this workflow idea: "${prompt}". Keep ids short, versions like v0.1.0, and provide 2 eval runs (one PASS, one PARTIAL or FAIL) in askask.cases[0].runs.`;

  try {
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(geminiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userInstruction }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.4,
            maxOutputTokens: 2048,
          },
        }),
      },
    );

    if (!geminiRes.ok) {
      return Response.json(
        { ok: false, error: 'Upstream LLM generation failed.' },
        { status: 502 },
      );
    }

    const payload = (await geminiRes.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return Response.json({ ok: false, error: 'Empty model output' }, { status: 502 });
    }

    const parsed = JSON.parse(rawText) as Record<string, unknown>;
    const scenario = {
      ...parsed,
      id: `ai_${Date.now().toString(36)}`,
      prompt,
      generatedBy: 'ai-live',
    };

    return Response.json({ ok: true, scenario }, { status: 200 });
  } catch {
    return Response.json(
      { ok: false, error: 'Failed to generate structured scenario.' },
      { status: 502 },
    );
  }
}
