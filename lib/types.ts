export type PromptTool = "Gemini" | "Midjourney" | "Kling" | "Higgsfield";

export type PromptLength = "Short" | "Balanced" | "Detailed";

export type OutputType = "Image Prompt" | "Video Prompt";

export type StyleModifier =
  | "Cinematic"
  | "Realistic"
  | "Anime"
  | "Dark Moody"
  | "Fashion Editorial"
  | "Surreal"
  | "Low Poly";

export type ReferenceUse =
  | "Composition"
  | "Color Palette"
  | "Pose"
  | "Outfit"
  | "Style";

export type PromptResult = {
  optimizedPrompt: string;
  shortPrompt: string;
  negativePrompt: string;
  explanation: string;
};