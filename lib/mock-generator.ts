import type {
  OutputType,
  PromptLength,
  PromptResult,
  PromptTool,
  ReferenceUse,
  StyleModifier,
} from "@/lib/types";

export function generateMockPrompt(
  description: string,
  tool: PromptTool,
  outputType: OutputType,
  promptLength: PromptLength,
  selectedStyles: StyleModifier[],
  hasReferenceImage: boolean,
  referenceUse: ReferenceUse
): PromptResult {
  const stylePhrase =
    selectedStyles.length > 0
      ? ` Blend in a ${selectedStyles.join(", ")} style sensibility naturally.`
      : "";
  const referencePhrase = hasReferenceImage
    ? ` Use the reference image for ${referenceUse.toLowerCase()}.`
    : "";

  const makeShort = (text: string) => {
    const compact = text.replace(/\s+/g, " ").trim();
    return compact.length > 240 ? `${compact.slice(0, 237)}...` : compact;
  };

  const negativePrompt =
    outputType === "Image Prompt"
      ? [
          "blurry",
          "low resolution",
          "out of focus",
          "jpeg artifacts",
          "overexposed",
          "underexposed",
          "bad anatomy",
          "extra limbs",
          "deformed hands",
          "distorted face",
          "duplicate subject",
          "text",
          "watermark",
          "logo",
        ].join(", ")
      : [
          "blurry",
          "low resolution",
          "frame jitter",
          "flicker",
          "warping",
          "morphing",
          "inconsistent character",
          "inconsistent lighting",
          "camera shake",
          "ghosting",
          "artifacting",
          "text",
          "watermark",
          "logo",
        ].join(", ");

  if (!description.trim()) {
    return {
      optimizedPrompt: "Please enter a description first.",
      shortPrompt: "Please enter a description first.",
      negativePrompt: "",
      explanation:
        "The system needs a rough idea before it can optimize a prompt.",
    };
  }

  if (tool === "Gemini" && outputType === "Image Prompt") {
    const optimizedPrompt =
      promptLength === "Short"
        ? `Create a cinematic image of ${description} with clear subject, strong composition, and atmospheric lighting.${referencePhrase}${stylePhrase}`
        : promptLength === "Balanced"
        ? `Create a high-quality cinematic image of ${description}. Focus on strong subject clarity, visually rich details, balanced composition, atmospheric lighting, realistic depth, and a polished professional look.${referencePhrase}${stylePhrase}`
        : `Create a high-quality cinematic image of ${description}. Emphasize strong subject clarity, visually rich details, nuanced textures, balanced yet dynamic composition, layered atmospheric lighting, realistic depth of field, and an intentionally art-directed finish that feels vivid, immersive, and production-ready.${referencePhrase}${stylePhrase}`;

    return {
      optimizedPrompt,
      shortPrompt: makeShort(optimizedPrompt),
      negativePrompt,
      explanation:
        "This version is tuned for Gemini image prompting and adjusts how dense and descriptive the wording is based on the selected prompt length.",
    };
  }

  if (tool === "Gemini" && outputType === "Video Prompt") {
    const optimizedPrompt =
      promptLength === "Short"
        ? `Create a cinematic video of ${description} with clear subject motion, smooth camera movement, and cohesive atmosphere.${referencePhrase}${stylePhrase}`
        : promptLength === "Balanced"
        ? `Create a cinematic video of ${description}. Include clear subject motion, subtle environmental movement, atmospheric lighting, immersive depth, and smooth camera behavior. Describe the shot with strong visual clarity, polished mood, and a professional film-like feel.${referencePhrase}${stylePhrase}`
        : `Create a cinematic video of ${description}. Include expressive subject motion, layered environmental movement, nuanced atmospheric lighting, immersive depth, and thoughtfully choreographed camera behavior. Describe the full shot sequence with strong visual clarity, evolving mood, and a professional film-like pacing from opening frame to closing moment.${referencePhrase}${stylePhrase}`;

    return {
      optimizedPrompt,
      shortPrompt: makeShort(optimizedPrompt),
      negativePrompt,
      explanation:
        "This version emphasizes motion, camera behavior, and atmosphere for Gemini video prompting, and scales the level of detail with the selected prompt length.",
    };
  }

  if (tool === "Midjourney" && outputType === "Image Prompt") {
    const optimizedPrompt =
      promptLength === "Short"
        ? `${description}, cinematic, dramatic lighting, detailed, high aesthetic${referencePhrase ? `, reference ${referenceUse.toLowerCase()}` : ""}${stylePhrase ? `, ${selectedStyles.join(", ")}` : ""}`
        : promptLength === "Balanced"
        ? `${description}, cinematic composition, dramatic lighting, ultra-detailed, visually striking, strong atmosphere, refined color palette, high aesthetic quality${referencePhrase ? `, reference ${referenceUse.toLowerCase()}` : ""}${stylePhrase ? `, ${selectedStyles.join(", ")}` : ""}`
        : `${description}, cinematic composition, dramatic lighting, ultra-detailed, visually striking, strong atmosphere, refined color palette, intricate textures, premium art direction, highly polished aesthetic quality${referencePhrase ? `, reference ${referenceUse.toLowerCase()}` : ""}${stylePhrase ? `, ${selectedStyles.join(", ")}` : ""}`;

    return {
      optimizedPrompt,
      shortPrompt: makeShort(optimizedPrompt),
      negativePrompt,
      explanation:
        "This version uses compressed, stylized phrasing for Midjourney image prompts and expands the level of descriptive detail as the prompt length increases.",
    };
  }

  if (tool === "Midjourney" && outputType === "Video Prompt") {
    const optimizedPrompt =
      promptLength === "Short"
        ? `${description}, cinematic motion, smooth camera, dramatic lighting, immersive${referencePhrase ? `, reference ${referenceUse.toLowerCase()}` : ""}${stylePhrase ? `, ${selectedStyles.join(", ")}` : ""}`
        : promptLength === "Balanced"
        ? `${description}, cinematic motion, slow camera movement, atmospheric scene, dramatic lighting, immersive environment, film-like pacing, visually striking${referencePhrase ? `, reference ${referenceUse.toLowerCase()}` : ""}${stylePhrase ? `, ${selectedStyles.join(", ")}` : ""}`
        : `${description}, cinematic motion, smooth choreographed camera moves, layered atmospheric scene, dramatic lighting, immersive environment, film-like pacing, visually striking and richly directed visuals${referencePhrase ? `, reference ${referenceUse.toLowerCase()}` : ""}${stylePhrase ? `, ${selectedStyles.join(", ")}` : ""}`;

    return {
      optimizedPrompt,
      shortPrompt: makeShort(optimizedPrompt),
      negativePrompt,
      explanation:
        "This version keeps Midjourney-style compact phrasing while adding motion and camera cues, with more nuance and density at longer prompt lengths.",
    };
  }

  if (tool === "Kling" && outputType === "Image Prompt") {
    const optimizedPrompt =
      promptLength === "Short"
        ? `Generate a clear image of ${description} with strong composition, clean subject, and cinematic lighting.${referencePhrase}${stylePhrase}`
        : promptLength === "Balanced"
        ? `Generate a visually clear image of ${description}. Prioritize strong composition, clean subject definition, cinematic lighting, detailed environment, and a refined realistic finish.${referencePhrase}${stylePhrase}`
        : `Generate a visually clear, cinematic image of ${description}. Prioritize strong, intentional composition, clean yet expressive subject definition, nuanced cinematic lighting, detailed and coherent environment design, realistic surface treatment, and a refined, production-quality finish.${referencePhrase}${stylePhrase}`;

    return {
      optimizedPrompt,
      shortPrompt: makeShort(optimizedPrompt),
      negativePrompt,
      explanation:
        "This version is tailored for Kling image prompts and balances clarity and detail, scaling description length with the selected prompt length.",
    };
  }

  if (tool === "Kling" && outputType === "Video Prompt") {
    const optimizedPrompt =
      promptLength === "Short"
        ? `Generate a cinematic video of ${description} with natural movement, clear camera direction, and cohesive mood.${referencePhrase}${stylePhrase}`
        : promptLength === "Balanced"
        ? `Generate a cinematic video of ${description}. Include natural subject movement, environmental motion, strong mood, camera direction, realistic lighting, and smooth scene continuity.${referencePhrase}${stylePhrase}`
        : `Generate a cinematic video of ${description}. Include expressive, natural subject movement, layered environmental motion, strong and evolving mood, precise camera direction, realistic and dynamic lighting, and smooth, film-like scene continuity from shot to shot.${referencePhrase}${stylePhrase}`;

    return {
      optimizedPrompt,
      shortPrompt: makeShort(optimizedPrompt),
      negativePrompt,
      explanation:
        "This version focuses on movement, continuity, and visual direction for Kling video prompts, and varies the amount of cinematic guidance with the prompt length.",
    };
  }

  if (tool === "Higgsfield" && outputType === "Image Prompt") {
    const optimizedPrompt =
      promptLength === "Short"
        ? `Create a stylized cinematic image of ${description}, emphasizing mood, lighting contrast, and visual storytelling.${referencePhrase}${stylePhrase}`
        : promptLength === "Balanced"
        ? `Create a stylized cinematic image of ${description}. Emphasize composition, mood, lighting contrast, visual storytelling, and a premium art-directed finish.${referencePhrase}${stylePhrase}`
        : `Create a stylized cinematic image of ${description}. Emphasize strong, intentional composition, layered mood and atmosphere, bold lighting contrast, expressive color design, characterful visual storytelling, and a premium, art-directed finish that feels like a key frame from a high-end production.${referencePhrase}${stylePhrase}`;

    return {
      optimizedPrompt,
      shortPrompt: makeShort(optimizedPrompt),
      negativePrompt,
      explanation:
        "This version leans into art direction and visual storytelling for Higgsfield-style image prompts, with more elaborate direction as the prompt length increases.",
    };
  }

  const optimizedPrompt =
    promptLength === "Short"
      ? `Create a stylized cinematic video of ${description} with clear motion, intentional camera, and moody atmosphere.${referencePhrase}${stylePhrase}`
      : promptLength === "Balanced"
      ? `Create a stylized cinematic video of ${description}. Include controlled motion, camera intention, moody atmosphere, clear focal subject, and a strong visually directed scene with premium storytelling energy.${referencePhrase}${stylePhrase}`
      : `Create a stylized cinematic video of ${description}. Include controlled yet expressive motion, intentional and varied camera moves, rich moody atmosphere, a clearly framed focal subject, coherent scene transitions, and a strongly directed visual narrative with premium cinematic storytelling energy throughout.${referencePhrase}${stylePhrase}`;

  return {
    optimizedPrompt,
    shortPrompt: makeShort(optimizedPrompt),
    negativePrompt,
    explanation:
      "This version focuses on direction, motion, and cinematic energy for video-style prompts, expanding or compressing the detail level to match the selected length.",
  };
}