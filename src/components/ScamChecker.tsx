"use client";

import { useRef, useState } from "react";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ClipboardIcon,
  CopyIcon,
  ExternalLinkIcon,
  FlagIcon,
  GlobeIcon,
  ImageIcon,
  InfoIcon,
  PhoneIcon,
  RotateCcwIcon,
  SearchCheckIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SpinnerIcon,
  UploadIcon,
  XIcon,
} from "@/components/Icons";
import { RiskGauge } from "@/components/RiskGauge";
import {
  INITIAL_PREVIEW_RESULTS,
  SAMPLE_MESSAGES,
  type ScamCheckResponse,
  type Verdict,
} from "@/lib/analyzeMessage";
import { RESULT_COPY, type Language } from "@/lib/i18n";

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

interface SelectedImage {
  data: string;
  mimeType: string;
  previewUrl: string;
  name: string;
  size: number;
}

interface LastSubmission {
  message: string;
  image: { data: string; mimeType: string } | null;
}

const VERDICT_STYLES: Record<
  Verdict,
  {
    bannerBg: string;
    border: string;
    badge: string;
    bar: string;
    dot: string;
    sampleHover: string;
  }
> = {
  Safe: {
    bannerBg: "bg-emerald-50/80",
    border: "border-emerald-200",
    badge: "bg-emerald-600 text-white",
    bar: "bg-emerald-500",
    dot: "bg-emerald-500",
    sampleHover: "hover:border-emerald-300 hover:bg-emerald-50/60",
  },
  Suspicious: {
    bannerBg: "bg-amber-50/80",
    border: "border-amber-200",
    badge: "bg-amber-600 text-white",
    bar: "bg-amber-500",
    dot: "bg-amber-500",
    sampleHover: "hover:border-amber-300 hover:bg-amber-50/60",
  },
  "Likely Scam": {
    bannerBg: "bg-red-50/85",
    border: "border-red-200",
    badge: "bg-red-600 text-white",
    bar: "bg-red-500",
    dot: "bg-red-500",
    sampleHover: "hover:border-red-300 hover:bg-red-50/60",
  },
};

function VerdictIcon({
  verdict,
  className,
}: {
  verdict: Verdict;
  className?: string;
}) {
  if (verdict === "Safe") return <ShieldCheckIcon className={className} />;
  if (verdict === "Suspicious")
    return <AlertTriangleIcon className={className} />;
  return <ShieldAlertIcon className={className} />;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

export function ScamChecker() {
  const [message, setMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState<SelectedImage | null>(
    null
  );
  const [isDragging, setIsDragging] = useState(false);
  const [language, setLanguage] = useState<Language>("en");
  const [isChecking, setIsChecking] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultsByLang, setResultsByLang] = useState<
    Partial<Record<Language, ScamCheckResponse>>
  >(INITIAL_PREVIEW_RESULTS);
  const [lastSubmission, setLastSubmission] = useState<LastSubmission | null>(
    null
  );
  const [checkedAt, setCheckedAt] = useState<string>("");
  const [isPreview, setIsPreview] = useState(true);
  const [completedActions, setCompletedActions] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLElement>(null);

  const result =
    resultsByLang[language] ??
    resultsByLang.en ??
    resultsByLang.hi ??
    null;
  const copy = RESULT_COPY[language];
  const canCheck =
    (message.trim().length > 0 || selectedImage !== null) &&
    !isChecking &&
    !isTranslating;

  const callCheckApi = async (
    submission: LastSubmission,
    targetLang: Language
  ): Promise<ScamCheckResponse> => {
    const response = await fetch("/api/check", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: submission.message,
        language: targetLang,
        ...(submission.image ? { image: submission.image } : {}),
      }),
    });

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }

    if (!response.ok) {
      const errorMessage =
        data &&
        typeof data === "object" &&
        "error" in data &&
        typeof (data as { error?: unknown }).error === "string"
          ? (data as { error: string }).error
          : "Something went wrong while analyzing. Please try again.";
      throw new Error(errorMessage);
    }

    return data as ScamCheckResponse;
  };

  const runCheck = async (
    textToCheck: string,
    imageToCheck: SelectedImage | null
  ) => {
    const trimmed = textToCheck.trim();
    if (!trimmed && !imageToCheck) {
      setError("Please paste a message or upload a screenshot to check.");
      textareaRef.current?.focus();
      return;
    }

    const submission: LastSubmission = {
      message: trimmed,
      image: imageToCheck
        ? { data: imageToCheck.data, mimeType: imageToCheck.mimeType }
        : null,
    };

    setIsChecking(true);
    setError(null);
    setPasteNotice(null);
    setCopied(false);

    try {
      const apiResult = await callCheckApi(submission, language);
      const timestamp = new Date().toLocaleTimeString([], {
        hour: "numeric",
        minute: "2-digit",
      });

      setLastSubmission(submission);
      setResultsByLang({ [language]: apiResult });
      setCheckedAt(timestamp);
      setIsPreview(false);
      setCompletedActions([]);

      window.requestAnimationFrame(() => {
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to reach the server. Check your connection and try again."
      );
    } finally {
      setIsChecking(false);
    }
  };

  const handleLanguageChange = async (nextLang: Language) => {
    if (nextLang === language) return;
    setLanguage(nextLang);
    setCopied(false);
    setError(null);

    // Preview mode or already cached result switches instantly without calling the API.
    if (isPreview || resultsByLang[nextLang] || !lastSubmission) {
      return;
    }

    setIsTranslating(true);
    try {
      const translatedResult = await callCheckApi(lastSubmission, nextLang);
      setResultsByLang((prev) => ({
        ...prev,
        [nextLang]: translatedResult,
      }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update the result language. Please try again."
      );
    } finally {
      setIsTranslating(false);
    }
  };

  const processImageFile = async (file: File) => {
    setError(null);
    setPasteNotice(null);

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setError(
        "Unsupported file format. Please upload a PNG, JPG, or WEBP screenshot."
      );
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      setError("Screenshot is too large. Please choose an image under 4 MB.");
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const base64 = dataUrl.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, "");
      setSelectedImage({
        data: base64,
        mimeType: file.type,
        previewUrl: dataUrl,
        name: file.name,
        size: file.size,
      });
      setActiveSampleId(null);
    } catch {
      setError("Could not read that screenshot. Please try another image.");
    }
  };

  const handleFileInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    if (file) {
      void processImageFile(file);
    }
    event.target.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processImageFile(file);
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void runCheck(message, selectedImage);
  };

  const handleSampleClick = (id: string, text: string) => {
    setMessage(text);
    setSelectedImage(null);
    setActiveSampleId(id);
    setPasteNotice(null);
    setError(null);
    void runCheck(text, null);
  };

  const handlePaste = async () => {
    setPasteNotice(null);
    setError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      !navigator.clipboard.readText
    ) {
      setPasteNotice("Clipboard unavailable — paste directly into the box.");
      textareaRef.current?.focus();
      return;
    }

    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setPasteNotice("Your clipboard is empty.");
        return;
      }
      setMessage(text);
      setActiveSampleId(null);
      textareaRef.current?.focus();
    } catch {
      setPasteNotice("Allow clipboard access or press Ctrl/Cmd + V.");
      textareaRef.current?.focus();
    }
  };

  const handleClear = () => {
    setMessage("");
    setSelectedImage(null);
    setActiveSampleId(null);
    setPasteNotice(null);
    setError(null);
    textareaRef.current?.focus();
  };

  const handleCheckAnother = () => {
    setMessage("");
    setSelectedImage(null);
    setActiveSampleId(null);
    setPasteNotice(null);
    setError(null);
    textareaRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    window.setTimeout(() => textareaRef.current?.focus(), 200);
  };

  const toggleAction = (index: number) => {
    setCompletedActions((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  const handleCopySummary = async () => {
    if (!result) return;
    const matchedRules = result.matched_rules.filter((rule) => rule.matched);
    const localizedVerdict = copy.verdicts[result.verdict];
    const summaryText = [
      `ScamCheck — ${localizedVerdict} (${result.score}/100)`,
      `${copy.aiScore}: ${result.ai_score}/100 · ${copy.ruleScore}: ${result.rule_score}/100`,
      `Category: ${result.scam_type}`,
      "",
      matchedRules.length > 0
        ? `${copy.ruleChecksTitle} (${matchedRules.length}/${result.matched_rules.length}):\n${matchedRules
            .map((rule) => {
              const label = copy.rules[rule.id]?.label ?? rule.label;
              return `- ${label} (+${rule.weight})${
                rule.matches.length > 0 ? `: ${rule.matches.join(", ")}` : ""
              }`;
            })
            .join("\n")}`
        : `${copy.ruleChecksTitle}: 0/${result.matched_rules.length}`,
      "",
      result.red_flags.length > 0
        ? `${copy.aiRedFlagsTitle(result.red_flags.length)}:\n${result.red_flags.map((flag) => `- ${flag}`).join("\n")}`
        : copy.noRedFlagsTitle,
      "",
      `${copy.recommendedActionsTitle}:\n${result.advice.map((step, i) => `${i + 1}. ${step}`).join("\n")}`,
      "",
      `Report: https://cybercrime.gov.in | Helpline: 1930`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const activeStyle = result ? VERDICT_STYLES[result.verdict] : null;
  const matchedRuleCount = result
    ? result.matched_rules.filter((rule) => rule.matched).length
    : 0;
  const showUrgentReportStyle =
    result && result.verdict !== "Safe";

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <section
        aria-label="Message and screenshot checker"
        onDragOver={(event) => {
          event.preventDefault();
          if (!isDragging) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-2xl border bg-white p-4 shadow-sm shadow-slate-900/[0.03] transition sm:p-6 ${
          isDragging
            ? "border-blue-500 ring-4 ring-blue-500/10"
            : "border-slate-200/90"
        }`}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label
                htmlFor="suspicious-message"
                className="text-sm font-semibold text-slate-900"
              >
                Suspicious message
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 active:scale-[0.98]"
                >
                  <ClipboardIcon className="h-3.5 w-3.5" />
                  Paste
                </button>
                {(message.length > 0 || selectedImage !== null) && (
                  <button
                    type="button"
                    onClick={handleClear}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 active:scale-[0.98]"
                    aria-label="Clear input"
                  >
                    <XIcon className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            <textarea
              ref={textareaRef}
              id="suspicious-message"
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                setActiveSampleId(null);
                setPasteNotice(null);
                setError(null);
              }}
              placeholder="Paste a text message, email, or DM here — or upload a screenshot below..."
              rows={5}
              maxLength={10000}
              className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 transition focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10 sm:text-base"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {pasteNotice ? (
                  <span className="font-medium text-amber-700">
                    {pasteNotice}
                  </span>
                ) : (
                  "Combines Gemini AI analysis with rule-based safety checks."
                )}
              </span>
              <span className="tabular-nums">
                {message.length.toLocaleString()} / 10,000
              </span>
            </div>
          </div>

          {/* Screenshot Upload Area */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileInputChange}
              className="hidden"
              aria-label="Upload screenshot image"
            />

            {selectedImage ? (
              <div className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/50 p-2.5 sm:p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedImage.previewUrl}
                  alt="Uploaded screenshot preview"
                  className="h-16 w-16 shrink-0 rounded-lg border border-slate-200 bg-white object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900">
                    <ImageIcon className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                    <span className="truncate">{selectedImage.name}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {formatFileSize(selectedImage.size)} · Ready to analyze with
                    Gemini Vision
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-1 text-xs font-medium text-blue-700 underline-offset-2 hover:underline"
                  >
                    Replace screenshot
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedImage(null)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  aria-label="Remove screenshot"
                >
                  <XIcon className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-3 text-left transition hover:border-blue-400 hover:bg-blue-50/40 active:scale-[0.995]"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
                    <UploadIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">
                      Upload a screenshot
                    </p>
                    <p className="text-xs text-slate-500">
                      PNG, JPG, or WEBP up to 4 MB — drag &amp; drop or tap
                    </p>
                  </div>
                </div>
                <span className="hidden rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 sm:inline">
                  Browse
                </span>
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
            >
              <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <p className="leading-snug">{error}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={!canCheck}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-base font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
          >
            {isChecking ? (
              <>
                <SpinnerIcon className="h-5 w-5 animate-spin" />
                {selectedImage
                  ? "Analyzing screenshot & rules..."
                  : "Running AI & rule checks..."}
              </>
            ) : (
              <>
                <SearchCheckIcon className="h-5 w-5" />
                Check
              </>
            )}
          </button>
        </form>

        {/* 4 Demo Sample Messages */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="mb-2.5 text-xs font-medium text-slate-500">
            Try a sample message (4 demos)
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SAMPLE_MESSAGES.map((sample) => {
              const isSelected = activeSampleId === sample.id;
              const style = VERDICT_STYLES[sample.expectedVerdict];
              return (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isChecking || isTranslating}
                  onClick={() => handleSampleClick(sample.id, sample.text)}
                  className={`flex flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-left transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white"
                      : `border-slate-200 bg-white text-slate-800 ${style.sampleHover}`
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1.5">
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wide ${
                        isSelected ? "text-slate-300" : "text-slate-400"
                      }`}
                    >
                      {sample.channel}
                    </span>
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isSelected ? "bg-white" : style.dot
                      }`}
                    />
                  </div>
                  <span className="text-xs font-semibold leading-snug">
                    {sample.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Result Card */}
      {result && activeStyle && (
        <section
          ref={resultRef}
          aria-live="polite"
          aria-label="Scan result"
          className={`result-reveal overflow-hidden rounded-2xl border bg-white shadow-sm shadow-slate-900/[0.04] ${activeStyle.border}`}
        >
          {/* Result Header Bar: Preview Notice + Hindi/English Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-1.5 text-xs text-slate-600">
              <InfoIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate font-medium">
                {isTranslating
                  ? copy.translatingLabel
                  : isPreview
                    ? copy.previewBanner
                    : checkedAt
                      ? `Checked ${checkedAt}`
                      : copy.previewHint}
              </span>
            </div>

            <div
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-0.5 shadow-xs"
              role="group"
              aria-label={copy.toggleLabel}
            >
              <GlobeIcon className="ml-2 h-3.5 w-3.5 text-slate-400" />
              <button
                type="button"
                disabled={isTranslating || isChecking}
                onClick={() => void handleLanguageChange("en")}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  language === "en"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                English
              </button>
              <button
                type="button"
                disabled={isTranslating || isChecking}
                onClick={() => void handleLanguageChange("hi")}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  language === "hi"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                हिन्दी
              </button>
            </div>
          </div>

          {/* Top Verdict Summary */}
          <div className={`${activeStyle.bannerBg} p-5 sm:p-6`}>
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left">
              <RiskGauge
                score={result.score}
                verdict={result.verdict}
                unitLabel={copy.riskUnit}
              />

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${activeStyle.badge}`}
                  >
                    <VerdictIcon
                      verdict={result.verdict}
                      className="h-3.5 w-3.5"
                    />
                    {copy.verdicts[result.verdict]}
                  </span>
                  {result.scam_type && (
                    <span className="inline-flex items-center rounded-full border border-slate-200/90 bg-white/90 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {result.scam_type}
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  {copy.headlines[result.verdict]}
                </h2>
                <p className="text-sm leading-relaxed text-slate-700">
                  {copy.summaries[result.verdict]}
                </p>

                {/* Risk scale bar */}
                <div className="pt-2">
                  <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/90 ring-1 ring-slate-200/70">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${activeStyle.bar}`}
                      style={{
                        width: `${Math.min(100, Math.max(4, result.score))}%`,
                      }}
                    />
                  </div>
                  <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-500">
                    <span>{copy.scaleSafe}</span>
                    <span>{copy.scaleSuspicious}</span>
                    <span>{copy.scaleScam}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Combined Score Breakdown */}
            <div className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-slate-200/70 bg-white/85 p-3 sm:gap-3 sm:p-3.5">
              <div className="text-center">
                <p className="text-[11px] font-medium text-slate-500">
                  {copy.aiScore}
                </p>
                <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums sm:text-xl">
                  {result.ai_score}
                  <span className="text-xs font-normal text-slate-400">
                    /100
                  </span>
                </p>
              </div>
              <div className="border-x border-slate-200/80 text-center">
                <p className="text-[11px] font-medium text-slate-500">
                  {copy.ruleScore}
                </p>
                <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums sm:text-xl">
                  {result.rule_score}
                  <span className="text-xs font-normal text-slate-400">
                    /100
                  </span>
                </p>
              </div>
              <div className="text-center">
                <p className="text-[11px] font-medium text-slate-500">
                  {copy.combinedScore}
                </p>
                <p className="mt-0.5 text-lg font-bold text-slate-900 tabular-nums sm:text-xl">
                  {result.score}
                  <span className="text-xs font-normal text-slate-400">
                    /100
                  </span>
                </p>
              </div>
              <p className="col-span-3 border-t border-slate-100 pt-2 text-center text-[11px] text-slate-500">
                {result.score_floor_applied
                  ? copy.formulaFloor
                  : copy.formulaNormal}{" "}
                ·{" "}
                <span className="font-medium text-slate-700">
                  {copy.rulesMatchedSummary(
                    matchedRuleCount,
                    result.matched_rules.length
                  )}
                </span>
              </p>
            </div>
          </div>

          {/* Extracted Screenshot Text (when present) */}
          {result.extracted_text && (
            <div className="border-b border-slate-100 px-5 py-3.5 sm:px-6">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-slate-700">
                  <span className="inline-flex items-center gap-1.5">
                    <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                    {copy.extractedTextTitle}
                  </span>
                  <ChevronDownIcon className="h-4 w-4 text-slate-400 transition group-open:rotate-180" />
                </summary>
                <p className="mt-2.5 whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-700">
                  {result.extracted_text}
                </p>
              </details>
            </div>
          )}

          {/* Rule-Based Checks */}
          <div className="border-b border-slate-100 p-5 sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldAlertIcon
                  className={`h-4 w-4 ${
                    matchedRuleCount > 0 ? "text-amber-600" : "text-emerald-600"
                  }`}
                />
                {copy.ruleChecksTitle}
              </h3>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  matchedRuleCount > 0
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {copy.matchedBadge(
                  matchedRuleCount,
                  result.matched_rules.length
                )}
              </span>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {result.matched_rules.map((rule) => {
                const isHigh = rule.severity === "high";
                const ruleText = copy.rules[rule.id];
                return (
                  <div
                    key={rule.id}
                    className={`rounded-xl border p-3.5 transition ${
                      rule.matched
                        ? isHigh
                          ? "border-red-200 bg-red-50/55"
                          : "border-amber-200 bg-amber-50/60"
                        : "border-slate-200/80 bg-slate-50/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        {rule.matched ? (
                          <AlertTriangleIcon
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isHigh ? "text-red-600" : "text-amber-600"
                            }`}
                          />
                        ) : (
                          <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        )}
                        <p className="text-sm font-semibold leading-snug text-slate-900">
                          {ruleText ? ruleText.label : rule.label}
                        </p>
                      </div>

                      {rule.matched ? (
                        <span
                          className={`shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide tabular-nums ${
                            isHigh
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          +{rule.weight}
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-md bg-emerald-100/80 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
                          {copy.clearBadge}
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 pl-6 text-xs leading-relaxed text-slate-600">
                      {ruleText
                        ? rule.matched
                          ? ruleText.matchedReason
                          : ruleText.clearReason
                        : rule.reason}
                    </p>

                    {rule.matched && rule.matches.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                        {rule.matches.map((snippet, idx) => (
                          <span
                            key={`${rule.id}-${idx}`}
                            className="inline-block max-w-full truncate rounded-md border border-slate-200/90 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-700"
                            title={snippet}
                          >
                            {snippet}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Details: Red Flags + Recommended Actions */}
          <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
            {/* Red Flags */}
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <FlagIcon
                  className={`h-4 w-4 ${
                    result.red_flags.length > 0
                      ? "text-red-600"
                      : "text-emerald-600"
                  }`}
                />
                {copy.aiRedFlagsTitle(result.red_flags.length)}
              </h3>

              {result.red_flags.length > 0 ? (
                <ul className="space-y-2.5">
                  {result.red_flags.map((flag, idx) => (
                    <li
                      key={`${idx}-${flag.slice(0, 24)}`}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-sm leading-snug text-slate-800"
                    >
                      <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span>{flag}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                    <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
                    {copy.noRedFlagsTitle}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
                    {copy.noRedFlagsBody}
                  </p>
                </div>
              )}
            </div>

            {/* Recommended Actions */}
            <div>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900">
                <CheckCircleIcon className="h-4 w-4 text-blue-600" />
                {copy.recommendedActionsTitle}
              </h3>

              <ul className="space-y-2.5">
                {result.advice.map((action, idx) => {
                  const done = completedActions.includes(idx);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => toggleAction(idx)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                          done
                            ? "border-emerald-200 bg-emerald-50/60"
                            : "border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] font-bold transition ${
                            done
                              ? "border-emerald-600 bg-emerald-600 text-white"
                              : "border-slate-300 bg-white text-slate-500"
                          }`}
                        >
                          {done ? (
                            <CheckIcon className="h-3.5 w-3.5" />
                          ) : (
                            idx + 1
                          )}
                        </span>
                        <span
                          className={`text-sm leading-snug ${
                            done
                              ? "text-emerald-900 line-through decoration-emerald-400"
                              : "text-slate-700"
                          }`}
                        >
                          {action}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          {/* Cybercrime Report & Helpline 1930 Panel */}
          <div className="px-5 pb-5 sm:px-6 sm:pb-6">
            <div
              className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                showUrgentReportStyle
                  ? "border-red-200 bg-red-50/70"
                  : "border-slate-200 bg-slate-50/80"
              }`}
            >
              <div className="min-w-0">
                <p
                  className={`text-sm font-semibold ${
                    showUrgentReportStyle ? "text-red-900" : "text-slate-900"
                  }`}
                >
                  {copy.reportTitle}
                </p>
                <p
                  className={`mt-0.5 text-xs leading-relaxed ${
                    showUrgentReportStyle ? "text-red-800/90" : "text-slate-600"
                  }`}
                >
                  {copy.reportDescription}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-red-700 active:scale-[0.98] sm:flex-none"
                >
                  <FlagIcon className="h-3.5 w-3.5" />
                  {copy.reportButton}
                  <ExternalLinkIcon className="h-3 w-3 opacity-85" />
                </a>
                <a
                  href="tel:1930"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50 active:scale-[0.98] sm:flex-none"
                >
                  <PhoneIcon className="h-3.5 w-3.5" />
                  {copy.helplineButton}
                </a>
              </div>
            </div>
          </div>

          {/* Card Footer Actions */}
          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-slate-500">{copy.disclaimer}</p>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 active:scale-[0.98] sm:flex-none"
              >
                {copied ? (
                  <>
                    <CheckIcon className="h-3.5 w-3.5 text-emerald-600" />
                    {copy.copied}
                  </>
                ) : (
                  <>
                    <CopyIcon className="h-3.5 w-3.5" />
                    {copy.copySummary}
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleCheckAnother}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 active:scale-[0.98] sm:flex-none"
              >
                <RotateCcwIcon className="h-3.5 w-3.5" />
                {copy.checkAnother}
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
