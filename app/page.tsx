"use client";

import { useEffect, useRef, useState } from "react";
import type {
  OutputType,
  PromptLength,
  PromptResult,
  PromptTool,
  ReferenceUse,
  StyleModifier,
} from "@/lib/types";

export default function Home() {
  const [description, setDescription] = useState("");
  const [tool, setTool] = useState<PromptTool>("Gemini");
  const [outputType, setOutputType] = useState<OutputType>("Image Prompt");
  const [promptLength, setPromptLength] = useState<PromptLength>("Balanced");
  const [selectedStyles, setSelectedStyles] = useState<StyleModifier[]>([]);
  const [referenceImageFile, setReferenceImageFile] = useState<File | null>(
    null
  );
  const [referenceImagePreviewUrl, setReferenceImagePreviewUrl] = useState<
    string | null
  >(null);
  const [referenceUse, setReferenceUse] = useState<ReferenceUse>("Composition");
  const [generatedPrompt, setGeneratedPrompt] = useState("");
  const [shortPrompt, setShortPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [explanation, setExplanation] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<
    "optimized" | "short" | "negative" | null
  >(null);
  const copyTimeoutRef = useRef<number | null>(null);
  const referenceInputRef = useRef<HTMLInputElement | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const actionTimeoutRef = useRef<number | null>(null);

  type HistoryItem = {
    id: number;
    description: string;
    tool: PromptTool;
    outputType: OutputType;
    promptLength: PromptLength;
    selectedStyles: StyleModifier[];
    hasReferenceImage: boolean;
    referenceUse: ReferenceUse;
    optimizedPrompt: string;
    shortPrompt: string;
    negativePrompt: string;
    explanation: string;
  };

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const historyIdRef = useRef(0);
  const HISTORY_STORAGE_KEY = "promptoptimizer.recentGenerations.v1";

  const copyTextToClipboard = async (text: string) => {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "absolute";
    el.style.left = "-9999px";
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    document.body.removeChild(el);
  };

  const isPromptResult = (x: unknown): x is PromptResult => {
    if (!x || typeof x !== "object") return false;
    const r = x as Record<string, unknown>;
    return (
      typeof r.optimizedPrompt === "string" &&
      typeof r.shortPrompt === "string" &&
      typeof r.negativePrompt === "string" &&
      typeof r.explanation === "string"
    );
  };

  const STYLE_OPTIONS: StyleModifier[] = [
    "Cinematic",
    "Realistic",
    "Anime",
    "Dark Moody",
    "Fashion Editorial",
    "Surreal",
    "Low Poly",
  ];

  const EXAMPLE_IDEAS = [
    "A mysterious detective duck in a rainy neon alley",
    "A luxury fashion portrait with dramatic red lighting",
    "A surreal floating city above the ocean at sunset",
    "A dark sci-fi warrior turning toward camera",
    "A PS1 low poly hero in a ruined cyberpunk street",
  ] as const;

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        window.clearTimeout(copyTimeoutRef.current);
      }
      if (actionTimeoutRef.current) {
        window.clearTimeout(actionTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;

      const loaded = parsed
        .filter((x): x is HistoryItem => {
          if (!x || typeof x !== "object") return false;
          const anyX = x as Record<string, unknown>;
          return (
            typeof anyX.id === "number" &&
            typeof anyX.description === "string" &&
            typeof anyX.tool === "string" &&
            typeof anyX.outputType === "string" &&
            typeof anyX.promptLength === "string" &&
            Array.isArray(anyX.selectedStyles) &&
            typeof anyX.hasReferenceImage === "boolean" &&
            typeof anyX.referenceUse === "string" &&
            typeof anyX.optimizedPrompt === "string" &&
            typeof anyX.shortPrompt === "string" &&
            typeof anyX.negativePrompt === "string" &&
            typeof anyX.explanation === "string"
          );
        })
        .slice(0, 5);

      if (loaded.length > 0) {
        setHistory(loaded);
        historyIdRef.current = Math.max(...loaded.map((i) => i.id), 0);
      }
    } catch (error) {
      console.error(error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      window.localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(history.slice(0, 5))
      );
    } catch (error) {
      console.error(error);
    }
  }, [history, HISTORY_STORAGE_KEY]);

  useEffect(() => {
    if (!referenceImageFile) {
      setReferenceImagePreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(referenceImageFile);
    setReferenceImagePreviewUrl(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [referenceImageFile]);
  
  const handleGenerate = async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);
  
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userDescription: description,
          tool,
          outputType,
          promptLength,
          selectedStyles,
          hasReferenceImage: Boolean(referenceImageFile),
          referenceUse,
        }),
      });
  
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to generate prompt.");
      }
  
      const json = (await response.json()) as unknown;
      if (!isPromptResult(json)) {
        throw new Error("Unexpected response from server.");
      }
      const result = json;
      setGeneratedPrompt(result.optimizedPrompt);
      setShortPrompt(result.shortPrompt);
      setNegativePrompt(result.negativePrompt);
      setExplanation(result.explanation);

      const nextId = historyIdRef.current + 1;
      historyIdRef.current = nextId;
      setHistory((prev) => {
        const next: HistoryItem = {
          id: nextId,
          description,
          tool,
          outputType,
          promptLength,
          selectedStyles,
          hasReferenceImage: Boolean(referenceImageFile),
          referenceUse,
          optimizedPrompt: result.optimizedPrompt,
          shortPrompt: result.shortPrompt,
          negativePrompt: result.negativePrompt,
          explanation: result.explanation,
        };
        return [next, ...prev].slice(0, 5);
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error";
    
      setGeneratedPrompt("");
      setShortPrompt("");
      setNegativePrompt("");
      setExplanation("");
      setErrorMessage(message);
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async (
    text: string,
    key: "optimized" | "short" | "negative"
  ) => {
    if (!text) return;

    try {
      await copyTextToClipboard(text);

      setCopiedKey(key);
      if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
      copyTimeoutRef.current = window.setTimeout(() => {
        setCopiedKey(null);
        copyTimeoutRef.current = null;
      }, 2000);
    } catch (error) {
      console.error(error);
    }
  };

  const hasAnyOutput =
    !!generatedPrompt || !!shortPrompt || !!negativePrompt || !!explanation;

  const showActionMessage = (message: string) => {
    setActionMessage(message);
    if (actionTimeoutRef.current) window.clearTimeout(actionTimeoutRef.current);
    actionTimeoutRef.current = window.setTimeout(() => {
      setActionMessage(null);
      actionTimeoutRef.current = null;
    }, 2000);
  };

  const handleCopyAll = async () => {
    if (!hasAnyOutput) return;

    const sections = [
      ["Optimized Prompt", generatedPrompt],
      ["Short Version", shortPrompt],
      ["Negative Prompt", negativePrompt],
      ["Why This Works", explanation],
    ] as const;

    const formatted = sections
      .filter(([, value]) => value)
      .map(([label, value]) => `${label}:\n${value}`)
      .join("\n\n");

    if (!formatted) return;

    try {
      await copyTextToClipboard(formatted);
      showActionMessage("All sections copied");
    } catch (error) {
      console.error(error);
    }
  };

  const handleExportTxt = () => {
    if (!hasAnyOutput) return;

    const stylesLabel =
      selectedStyles.length > 0 ? selectedStyles.join(", ") : "None";

    const lines = [
      "Prompt Export",
      "--------------",
      `Description: ${description || "(empty)"}`,
      `Tool: ${tool}`,
      `Output Type: ${outputType}`,
      `Prompt Length: ${promptLength}`,
      `Styles: ${stylesLabel}`,
      `Has Reference Image: ${referenceImageFile ? "Yes" : "No"}`,
      `Reference Use: ${referenceUse}`,
      "",
      "Optimized Prompt:",
      generatedPrompt || "(none)",
      "",
      "Short Version:",
      shortPrompt || "(none)",
      "",
      "Negative Prompt:",
      negativePrompt || "(none)",
      "",
      "Why This Works:",
      explanation || "(none)",
      "",
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);

    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const filename = `prompt-export-${now.getFullYear()}-${pad(
      now.getMonth() + 1
    )}-${pad(now.getDate())}-${pad(now.getHours())}${pad(
      now.getMinutes()
    )}.txt`;

    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    showActionMessage("Exported as .txt");
  };

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-50">
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute left-1/2 top-[-240px] h-[560px] w-[980px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(99,102,241,0.20),transparent)] blur-3xl" />
        <div className="absolute left-[-220px] top-[180px] h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(16,185,129,0.12),transparent)] blur-3xl" />
        <div className="absolute bottom-[-280px] right-[-240px] h-[620px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgba(236,72,153,0.10),transparent)] blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(1200px_520px_at_50%_0%,rgba(255,255,255,0.06),transparent_60%)]" />
        <div className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(to_right,rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:72px_72px]" />
      </div>

      <section className="mx-auto flex min-h-screen max-w-6xl flex-col items-center justify-center px-6 py-10 sm:py-14">
        <div className="mb-8 w-full max-w-5xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-zinc-950/40 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.24em] text-zinc-300 shadow-[0_1px_0_0_rgba(255,255,255,0.06)]">
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400/90 shadow-[0_0_0_3px_rgba(99,102,241,0.14)]" />
              AI PROMPT OPTIMIZER
            </p>

            <h1 className="mb-3 text-balance text-3xl font-semibold tracking-tight sm:text-4xl md:text-[2.6rem]">
              Turn rough ideas into{" "}
              <span className="bg-gradient-to-r from-white via-zinc-200 to-zinc-400 bg-clip-text text-transparent">
                production-ready prompts
              </span>
            </h1>

            <p className="mx-auto max-w-xl text-pretty text-base leading-7 text-zinc-300 sm:text-lg sm:leading-8">
              A refined prompt console for modern image and video tools—optimized
              output, short variant, negative prompt, and export-ready workflow.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {(["Gemini", "Midjourney", "Kling", "Higgsfield"] as const).map(
                (t) => (
                  <span
                    key={t}
                    className="rounded-full border border-white/10 bg-zinc-950/30 px-3 py-1.5 text-xs font-medium text-zinc-200 shadow-[0_1px_0_0_rgba(255,255,255,0.06)] shadow-black/20"
                  >
                    {t}
                  </span>
                )
              )}
            </div>
          </div>

          <div className="mt-10">
            <div className="mb-5 flex items-center justify-between gap-4">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
                How It Works
              </p>
              <div className="hidden h-px flex-1 bg-gradient-to-r from-white/10 via-white/5 to-transparent sm:block" />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  title: "Describe your idea",
                  body: "Write naturally—rough is fine.",
                },
                {
                  title: "Choose tool + output",
                  body: "Tuned structure for images and video.",
                },
                {
                  title: "Get variants instantly",
                  body: "Optimized, short, and negative prompts.",
                },
              ].map((c) => (
                <div
                  key={c.title}
                  className="group rounded-3xl border border-white/10 bg-zinc-900/40 p-5 shadow-[0_1px_0_0_rgba(255,255,255,0.06)] backdrop-blur-sm"
                >
                  <div className="mb-3 flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400/70 opacity-80 group-hover:opacity-100" />
                    <p className="text-sm font-medium text-white">{c.title}</p>
                  </div>
                  <p className="text-sm leading-6 text-zinc-400">{c.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {[
                "Multi-tool optimization",
                "Prompt variants",
                "Reference-aware prompting",
                "Export-ready workflow",
              ].map((f) => (
                <span
                  key={f}
                  className="rounded-full border border-white/10 bg-zinc-950/25 px-3 py-1.5 text-xs text-zinc-300"
                >
                  {f}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="w-full max-w-5xl">
          <div className="rounded-[30px] border border-white/10 bg-gradient-to-b from-zinc-900/45 to-zinc-950/30 p-3 shadow-[0_36px_120px_-64px_rgba(0,0,0,0.98)] backdrop-blur-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-zinc-950/45 px-4 py-3 shadow-[0_1px_0_0_rgba(255,255,255,0.06)]">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 opacity-80">
                  <span className="h-2 w-2 rounded-full bg-rose-400/70" />
                  <span className="h-2 w-2 rounded-full bg-amber-400/70" />
                  <span className="h-2 w-2 rounded-full bg-emerald-400/70" />
                </div>
                <p className="text-sm font-medium text-zinc-100">Prompt Console</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-300">
                <span className="rounded-full border border-white/10 bg-zinc-950/35 px-2.5 py-1 shadow-inner shadow-black/20">
                  {tool}
                </span>
                <span className="rounded-full border border-white/10 bg-zinc-950/35 px-2.5 py-1 shadow-inner shadow-black/20">
                  {outputType}
                </span>
                <span className="rounded-full border border-white/10 bg-zinc-950/35 px-2.5 py-1 shadow-inner shadow-black/20">
                  {promptLength}
                </span>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 md:gap-5">
              <div className="rounded-3xl border border-white/8 bg-zinc-950/30 p-6 shadow-[0_1px_0_0_rgba(255,255,255,0.04)]">
            <h2 className="mb-4 text-xl font-medium">Prompt Input</h2>

            <div className="space-y-4">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Example: A mysterious detective duck in a rainy neon alley, cinematic lighting, dark mood..."
                className="min-h-[220px] w-full rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-3 text-sm text-white outline-none placeholder:text-zinc-500 shadow-inner shadow-black/30 transition focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-400/15"
              />

              <div className="rounded-2xl border border-white/10 bg-zinc-950/35 p-4">
                <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
                  Example Ideas
                </p>
                <div className="flex flex-wrap gap-2">
                  {EXAMPLE_IDEAS.map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => setDescription(idea)}
                      className={[
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                        "border-white/10 bg-zinc-950/35 text-zinc-300 shadow-inner shadow-black/20",
                        "hover:border-indigo-400/30 hover:text-white hover:shadow-[0_0_0_3px_rgba(99,102,241,0.08)]",
                        "active:scale-[0.98] active:border-indigo-400/50",
                      ].join(" ")}
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative">
                <select
                  value={tool}
                  onChange={(e) => setTool(e.target.value as PromptTool)}
                  className="w-full appearance-none rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-2.5 pr-10 text-sm text-white outline-none transition focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-400/15"
                >
                  <option>Gemini</option>
                  <option>Midjourney</option>
                  <option>Kling</option>
                  <option>Higgsfield</option>
                </select>
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="h-4 w-4 text-zinc-400"
                  >
                    <path
                      d="M6 8l4 4 4-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>

              <div className="relative">
                <select
                  value={outputType}
                  onChange={(e) => setOutputType(e.target.value as OutputType)}
                  className="w-full appearance-none rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-2.5 pr-10 text-sm text-white outline-none transition focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-400/15"
                >
                  <option>Image Prompt</option>
                  <option>Video Prompt</option>
                </select>
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="h-4 w-4 text-zinc-400"
                  >
                    <path
                      d="M6 8l4 4 4-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>

              <div className="relative">
                <select
                  value={promptLength}
                  onChange={(e) =>
                    setPromptLength(e.target.value as PromptLength)
                  }
                  className="w-full appearance-none rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-2.5 pr-10 text-sm text-white outline-none transition focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-400/15"
                >
                  <option>Short</option>
                  <option>Balanced</option>
                  <option>Detailed</option>
                </select>
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className="h-4 w-4 text-zinc-400"
                  >
                    <path
                      d="M6 8l4 4 4-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>

              <div className="rounded-2xl border border-white/10 bg-zinc-950/35 p-4">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
                    Style Modifiers
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedStyles([])}
                    disabled={selectedStyles.length === 0}
                    className="text-xs text-zinc-400 transition hover:text-zinc-200 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Clear
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {STYLE_OPTIONS.map((style) => {
                    const active = selectedStyles.includes(style);
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => {
                          setSelectedStyles((prev) =>
                            prev.includes(style)
                              ? prev.filter((s) => s !== style)
                              : [...prev, style]
                          );
                        }}
                        className={[
                          "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                          "bg-zinc-950/35 shadow-inner shadow-black/20",
                          active
                            ? "border-indigo-400/50 text-white shadow-[0_0_0_3px_rgba(99,102,241,0.10)]"
                            : "border-white/10 text-zinc-300 hover:border-indigo-400/30 hover:text-white",
                        ].join(" ")}
                        aria-pressed={active}
                      >
                        {style}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-zinc-950/35 p-4">
                <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-zinc-400">
                  Reference Image
                </p>

                <div className="flex items-center gap-3">
                  <input
                    ref={referenceInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setReferenceImageFile(file);
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => referenceInputRef.current?.click()}
                    className="rounded-xl border border-white/10 bg-zinc-950/50 px-3 py-2 text-xs font-medium text-zinc-200 transition hover:border-indigo-400/30 hover:text-white hover:shadow-[0_0_0_3px_rgba(99,102,241,0.08)]"
                  >
                    {referenceImageFile ? "Replace Image" : "Upload Image"}
                  </button>

                  {referenceImageFile ? (
                    <button
                      type="button"
                      onClick={() => {
                        setReferenceImageFile(null);
                        if (referenceInputRef.current) {
                          referenceInputRef.current.value = "";
                        }
                      }}
                      className="text-xs text-zinc-400 transition hover:text-zinc-200"
                    >
                      Remove
                    </button>
                  ) : (
                    <p className="text-xs text-zinc-500">
                      Optional. Stored locally only.
                    </p>
                  )}
                </div>

                {referenceImagePreviewUrl ? (
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-12 overflow-hidden rounded-xl border border-white/10 bg-zinc-950/60 shadow-inner shadow-black/30">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={referenceImagePreviewUrl}
                          alt="Reference preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs text-zinc-300">
                          {referenceImageFile?.name}
                        </p>
                        <p className="text-xs text-zinc-500">
                          Won’t be uploaded yet
                        </p>
                      </div>
                    </div>

                    <div className="w-[180px]">
                      <div className="relative">
                        <select
                          value={referenceUse}
                          onChange={(e) =>
                            setReferenceUse(e.target.value as ReferenceUse)
                          }
                          className="w-full appearance-none rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-2.5 pr-10 text-sm text-white outline-none transition focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-400/15"
                        >
                          <option>Composition</option>
                          <option>Color Palette</option>
                          <option>Pose</option>
                          <option>Outfit</option>
                          <option>Style</option>
                        </select>
                        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            className="h-4 w-4 text-zinc-400"
                          >
                            <path
                              d="M6 8l4 4 4-4"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <p className="mb-2 text-xs text-zinc-500">Reference Use</p>
                    <div className="relative">
                      <select
                        value={referenceUse}
                        onChange={(e) =>
                          setReferenceUse(e.target.value as ReferenceUse)
                        }
                        className="w-full appearance-none rounded-2xl border border-white/10 bg-zinc-950/60 px-4 py-2.5 pr-10 text-sm text-white outline-none transition focus:border-indigo-400/40 focus:ring-2 focus:ring-indigo-400/15"
                      >
                        <option>Composition</option>
                        <option>Color Palette</option>
                        <option>Pose</option>
                        <option>Outfit</option>
                        <option>Style</option>
                      </select>
                      <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          className="h-4 w-4 text-zinc-400"
                        >
                          <path
                            d="M6 8l4 4 4-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <button
  onClick={handleGenerate}
  disabled={isLoading}
  className="w-full rounded-2xl bg-white px-4 py-3 text-sm font-medium text-black shadow-[0_8px_24px_-16px_rgba(255,255,255,0.6)] transition hover:-translate-y-[1px] hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
>
  {isLoading ? "Generating..." : "Generate Prompt"}
              </button>
            </div>
          </div>

          <div className="rounded-3xl border border-indigo-400/40 bg-zinc-950/45 p-6 shadow-[0_18px_60px_-42px_rgba(15,23,42,0.95)]">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xl font-medium text-zinc-50">Optimized Output</h2>
                <p className="mt-1 text-xs text-zinc-400">
                  Main prompt, short variant, and negative prompt, ready to paste.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                {actionMessage && (
                  <span className="text-xs text-zinc-400">{actionMessage}</span>
                )}
                <button
                  type="button"
                  onClick={handleCopyAll}
                  disabled={!hasAnyOutput}
                  className="rounded-xl border border-white/10 bg-zinc-950/60 px-3 py-1.5 text-xs font-medium text-zinc-100 shadow-inner shadow-black/20 transition hover:border-indigo-400/40 hover:bg-zinc-950/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Copy All
                </button>
                <button
                  type="button"
                  onClick={handleExportTxt}
                  disabled={!hasAnyOutput}
                  className="rounded-xl border border-indigo-400/40 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-zinc-100 shadow-[0_0_0_3px_rgba(99,102,241,0.08)] transition hover:border-indigo-400/60 hover:bg-indigo-500/15 hover:text-white disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
                >
                  Export .txt
                </button>
              </div>
            </div>

            {errorMessage && (
              <div className="mb-4 rounded-2xl border border-rose-400/30 bg-rose-500/10 px-4 py-3">
                <p className="text-sm text-rose-200">Generation failed</p>
                <p className="mt-1 text-xs text-rose-200/80">{errorMessage}</p>
              </div>
            )}

            <div className="space-y-4">
              <div className="rounded-2xl border border-white/10 bg-zinc-950/60 p-4 shadow-inner shadow-black/40 ring-1 ring-indigo-400/20">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">
                    Optimized Prompt
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy(generatedPrompt, "optimized")}
                    disabled={!generatedPrompt}
                    className="rounded-xl border border-white/10 bg-zinc-950/60 px-3 py-1.5 text-xs font-medium text-zinc-100 shadow-inner shadow-black/20 transition hover:border-indigo-400/40 hover:bg-zinc-950/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {copiedKey === "optimized" ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className={isLoading ? "opacity-70" : ""}>
                  {generatedPrompt ? (
                    <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-200">
                      {generatedPrompt}
                    </p>
                  ) : (
                    <p className="text-sm leading-6 text-zinc-500">
                      {isLoading
                        ? "Generating your optimized prompt..."
                        : "Generate a prompt to see a polished optimized result here."}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/8 bg-zinc-950/55 p-4 shadow-inner shadow-black/35 ring-1 ring-white/10">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">
                    Short Version
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy(shortPrompt, "short")}
                    disabled={!shortPrompt}
                    className="rounded-xl border border-white/10 bg-zinc-950/60 px-3 py-1.5 text-xs font-medium text-zinc-100 shadow-inner shadow-black/20 transition hover:border-indigo-400/40 hover:bg-zinc-950/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {copiedKey === "short" ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className={isLoading ? "opacity-70" : ""}>
                  {shortPrompt ? (
                    <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-200">
                      {shortPrompt}
                    </p>
                  ) : (
                    <p className="text-sm leading-6 text-zinc-500">
                      {isLoading
                        ? "Generating a compact short variant..."
                        : "A compact short variant will appear after generation."}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/8 bg-zinc-950/55 p-4 shadow-inner shadow-black/35 ring-1 ring-white/10">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">
                    Negative Prompt
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopy(negativePrompt, "negative")}
                    disabled={!negativePrompt}
                    className="rounded-xl border border-white/10 bg-zinc-950/60 px-3 py-1.5 text-xs font-medium text-zinc-100 shadow-inner shadow-black/20 transition hover:border-indigo-400/40 hover:bg-zinc-950/70 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {copiedKey === "negative" ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className={isLoading ? "opacity-70" : ""}>
                  {negativePrompt ? (
                    <p className="whitespace-pre-wrap text-sm leading-6 text-zinc-200">
                      {negativePrompt}
                    </p>
                  ) : (
                    <p className="text-sm leading-6 text-zinc-500">
                      {isLoading
                        ? "Generating a negative prompt to reduce artifacts..."
                        : "A negative prompt will appear to help avoid common issues."}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-white/8 bg-zinc-950/55 p-4 shadow-inner shadow-black/35 ring-1 ring-white/10">
                <p className="mb-2 text-xs uppercase tracking-[0.18em] text-zinc-500">
                  Why This Works
                </p>
                <p className="text-sm leading-6 text-zinc-400">
                  {explanation ||
                    "A short explanation of the prompt structure will appear here."}
                </p>
              </div>
            </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 w-full max-w-5xl">
          <div className="rounded-3xl border border-white/10 bg-zinc-900/30 p-6 shadow-[0_20px_60px_-40px_rgba(0,0,0,0.9)] backdrop-blur-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-sm font-medium uppercase tracking-[0.18em] text-zinc-400">
                Recent Generations
              </h2>
              {history.length > 0 && (
                <p className="text-xs text-zinc-500">
                  Showing last {history.length} of 5
                </p>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-sm text-zinc-500">
                Your last few generations will appear here.
              </p>
            ) : (
              <div className="space-y-3">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-zinc-950/40 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="mb-1 truncate text-sm text-zinc-200">
                        {item.description}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {item.tool} • {item.outputType}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDescription(item.description);
                        setTool(item.tool);
                        setOutputType(item.outputType);
                        setPromptLength(item.promptLength);
                        setSelectedStyles(item.selectedStyles);
                        setReferenceUse(item.referenceUse);
                        setGeneratedPrompt(item.optimizedPrompt);
                        setShortPrompt(item.shortPrompt);
                        setNegativePrompt(item.negativePrompt);
                        setExplanation(item.explanation);
                      }}
                      className="shrink-0 rounded-xl border border-white/10 bg-zinc-950/50 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:border-indigo-400/30 hover:text-white"
                    >
                      Restore
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}