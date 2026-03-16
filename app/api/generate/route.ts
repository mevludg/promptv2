import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { generateMockPrompt } from "@/lib/mock-generator";
import type {
  OutputType,
  PromptLength,
  PromptTool,
  ReferenceUse,
  StyleModifier,
} from "@/lib/types";

function buildSystemPrompt(
  tool: PromptTool,
  outputType: OutputType,
  promptLength: PromptLength,
  selectedStyles: StyleModifier[],
  hasReferenceImage: boolean,
  referenceUse: ReferenceUse
) {
  const styleGuidance =
    selectedStyles.length > 0
      ? `\nStyle modifiers selected: ${selectedStyles.join(", ")}\n` +
        `Incorporate these styles naturally through word choice, mood, art direction, lighting, materials, palette, composition, and (for video) camera + motion.\n` +
        `Do NOT awkwardly list the style tags in the optimizedPrompt. Blend them into the prompt as a cohesive direction.`
      : "";

  const referenceGuidance = hasReferenceImage
    ? `\nReference image provided.\n` +
      `Write the optimizedPrompt as if the user will supply a reference image. Use it specifically for: ${referenceUse}.\n` +
      `Phrase this naturally (e.g., "use the reference image for composition" / "preserve the reference color palette"), and do not claim you can see it—just instruct how to use it.\n`
    : "";

  return `
You are an expert AI prompt optimizer.

Your job is to transform a user's rough idea into a production-ready prompt for the selected AI tool.

Rules:
- Preserve the user's original intent.
- Write the final prompt in professional English unless the user explicitly asks for another language.
- Adapt the style and structure to the selected tool.
- Remove ambiguity and make the prompt visually clear.
- Do not over-explain inside the final prompt.

Prompt length control:
- Short: Make the optimizedPrompt concise, efficient, and minimal in wording while still clear.
- Balanced: Make the optimizedPrompt clear and descriptive without being overly long.
- Detailed: Make the optimizedPrompt highly descriptive with rich visual specificity and more complete cinematic direction.
Always adjust the length and density of the optimizedPrompt to match the selected prompt length.
${styleGuidance}
${referenceGuidance}

Image Prompt rules:
- Focus on subject, composition, style, lighting, color, texture, detail, and scene clarity.

Video Prompt rules:
- Focus on subject motion, camera movement, scene motion, atmosphere, pacing, continuity, and cinematic direction.

Tool-specific guidance:
- Gemini: natural, descriptive, clear, well-structured prompt language.
- Midjourney: more compressed, visual, stylized phrasing.
- Kling: clear cinematic direction with realistic visual continuity.
- Higgsfield: art-directed, stylized, cinematic storytelling language.

Return valid JSON only in this exact shape:
{
  "optimizedPrompt": "string",
  "shortPrompt": "string",
  "negativePrompt": "string",
  "explanation": "string"
}

Field guidance:
- optimizedPrompt: the main, best prompt aligned to all selections.
- shortPrompt: a tighter, more compact version of optimizedPrompt (keep key intent + critical constraints).
- negativePrompt: a useful negative prompt to avoid common unwanted visual issues; if the selected tool is less dependent on negatives, still return a sensible negative format.

Selected tool: ${tool}
Selected output type: ${outputType}
Selected prompt length: ${promptLength}
`;
}

async function generateWithRetry(
  ai: GoogleGenAI,
  prompt: string,
  retries = 3
) {
  let lastError: unknown;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      return await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
      });
    } catch (error) {
      lastError = error;
      const waitTime = 1000 * (attempt + 1);
      await new Promise((resolve) => setTimeout(resolve, waitTime));
    }
  }

  throw lastError;
}

export async function POST(req: Request) {
  const body = await req.json();

  const userDescription = body.userDescription as string;
  const tool = body.tool as PromptTool;
  const outputType = body.outputType as OutputType;
  const promptLength =
    (body.promptLength as PromptLength | undefined) ?? "Balanced";
  const selectedStyles =
    (body.selectedStyles as StyleModifier[] | undefined) ?? [];
  const hasReferenceImage = Boolean(body.hasReferenceImage);
  const referenceUse = (body.referenceUse as ReferenceUse | undefined) ?? "Composition";

  if (!userDescription?.trim()) {
    return NextResponse.json({
      optimizedPrompt: "Please enter a description first.",
      shortPrompt: "Please enter a description first.",
      negativePrompt: "",
      explanation:
        "The system needs a rough idea before it can optimize a prompt.",
    });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error:
            "The AI backend is not configured yet. Please try again in a moment.",
        },
        { status: 500 }
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    const prompt = `
${buildSystemPrompt(
  tool,
  outputType,
  promptLength,
  selectedStyles,
  hasReferenceImage,
  referenceUse
)}

User description: ${userDescription}
`;

    const response = await generateWithRetry(ai, prompt);
    const text = response.text;

    if (!text) {
      throw new Error("Empty model response");
    }

    const cleaned = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(cleaned);

    return NextResponse.json({
      optimizedPrompt: parsed.optimizedPrompt,
      shortPrompt: parsed.shortPrompt,
      negativePrompt: parsed.negativePrompt,
      explanation: parsed.explanation,
    });
  } catch (error) {
    console.error("GEMINI API ERROR:", error);

    const fallback = generateMockPrompt(
      userDescription,
      tool,
      outputType,
      promptLength,
      selectedStyles,
      hasReferenceImage,
      referenceUse
    );

    return NextResponse.json({
      optimizedPrompt: fallback.optimizedPrompt,
      shortPrompt: fallback.shortPrompt,
      negativePrompt: fallback.negativePrompt,
      explanation:
        fallback.explanation +
        " (Fallback mode was used because Gemini was temporarily unavailable.)",
    });
  }
}