// AI plan generator using Lovable AI Gateway.
// Returns a JSON array of day-by-day subtasks for a learning plan.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface GenerateRequest {
  topic: string;
  durationDays: number;
  level?: "beginner" | "intermediate" | "advanced";
  notes?: string;
}

interface SubtaskOut {
  day: number;
  title: string;
  details?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = (await req.json()) as GenerateRequest;
    const topic = (body.topic ?? "").trim();
    const durationDays = Math.max(1, Math.min(365, Number(body.durationDays) || 30));
    const level = body.level ?? "beginner";
    const notes = (body.notes ?? "").trim();

    if (!topic) {
      return new Response(JSON.stringify({ error: "topic is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY missing" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const system = `You are an expert curriculum designer. You create realistic, day-by-day learning plans. 
Output ONLY valid JSON matching the requested schema, no commentary, no markdown fences.
Each day should be doable in 30-90 minutes. Build progressively. Include occasional review/practice days.`;

    const user = `Create a ${durationDays}-day learning plan for: "${topic}".
Learner level: ${level}.
${notes ? `Extra notes from learner: ${notes}\n` : ""}
Return JSON of shape:
{
  "subtasks": [
    { "day": 1, "title": "short actionable task", "details": "1-2 sentence guidance" },
    ...
  ]
}
Rules:
- Exactly ${durationDays} entries, day numbers 1..${durationDays}, no gaps.
- "title" max ~80 chars, action-oriented (e.g., "Learn about CAP theorem").
- "details" optional, max ~200 chars, concrete (resources, exercises, what to produce).
- No duplicate days.`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (aiResp.status === 429) {
      return new Response(
        JSON.stringify({ error: "Rate limited. Please try again in a minute." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (aiResp.status === 402) {
      return new Response(
        JSON.stringify({ error: "AI credits exhausted. Add credits in Cloud → Settings." }),
        { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }
    if (!aiResp.ok) {
      const text = await aiResp.text();
      console.error("AI gateway error", aiResp.status, text);
      return new Response(JSON.stringify({ error: "AI generation failed" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await aiResp.json();
    const content: string = data.choices?.[0]?.message?.content ?? "{}";

    let parsed: { subtasks?: SubtaskOut[] } = {};
    try {
      parsed = JSON.parse(content);
    } catch (e) {
      console.error("JSON parse failed", content);
      return new Response(JSON.stringify({ error: "AI returned invalid JSON" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const subtasks = Array.isArray(parsed.subtasks) ? parsed.subtasks : [];
    // Normalize: ensure day numbers, trim strings, sort
    const cleaned: SubtaskOut[] = subtasks
      .filter((s) => s && typeof s.title === "string" && s.title.trim().length > 0)
      .map((s, i) => ({
        day: Number.isFinite(s.day) ? Number(s.day) : i + 1,
        title: String(s.title).trim().slice(0, 200),
        details: s.details ? String(s.details).trim().slice(0, 500) : undefined,
      }))
      .sort((a, b) => a.day - b.day);

    return new Response(JSON.stringify({ subtasks: cleaned }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("generate-plan error", err);
    return new Response(JSON.stringify({ error: "Unexpected error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
