"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { RESUME_TEMPLATES, type ResumeTemplate } from "@/lib/utils";
import Link from "next/link";

type Step = "upload" | "edit" | "preview";
type PreviewMode = "original" | "styled";

interface ParseResult {
  text: string;
  html: string | null;
  previewUrl: string | null;
  images: string[];
  fileName: string;
  fileType: "docx" | "pdf" | "txt";
}

// ====== Draft / LocalStorage helpers ======
const DRAFT_KEY = "resume-generator-draft";

interface DraftData {
  text: string;
  activeTemplateId: string;
  result: ParseResult;
  savedAt: number;
}

function saveDraft(data: DraftData): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(data));
  } catch {
    // localStorage full or unavailable
  }
}

function loadDraft(): DraftData | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DraftData;
  } catch {
    return null;
  }
}

function clearDraft(): void {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // ignore
  }
}

function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "刚刚";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} 分钟前`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} 小时前`;
  return `${Math.floor(seconds / 86400)} 天前`;
}

export default function ResumeGeneratorPage() {
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ParseResult | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [previewMode, setPreviewMode] = useState<PreviewMode>("original");
  const [activeTemplate, setActiveTemplate] = useState<ResumeTemplate>(
    RESUME_TEMPLATES[0]
  );
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const [showDraftRestored, setShowDraftRestored] = useState(false);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Proofread state
  const [proofreading, setProofreading] = useState(false);
  const [proofreadResult, setProofreadResult] = useState<{
    correctedText: string;
    typos: { original: string; corrected: string }[];
    optimizations: { original: string; improved: string; reason: string }[];
    typoCount: number;
    optimizationCount: number;
  } | null>(null);
  const [showProofreadPanel, setShowProofreadPanel] = useState(false);
  const [appliedToast, setAppliedToast] = useState<{
    typoCount: number;
    optimizationCount: number;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Shared file processing logic (used by both click-upload and drag-drop)
  const processFile = useCallback(async (f: File) => {
    setFile(f);
    setError("");
    setLoading(true);

    const formData = new FormData();
    formData.append("file", f);

    try {
      const res = await fetch("/api/parse-resume", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setResult(data);
        setText(data.text);
        setStep("edit");
      }
    } catch {
      setError("文件上传失败，请重试");
    } finally {
      setLoading(false);
    }
  }, []);

  // Check for existing draft on mount
  useEffect(() => {
    const draft = loadDraft();
    if (draft && draft.text) {
      setDraftSavedAt(draft.savedAt);
    }
  }, []);

  // Auto-save draft (debounced 1.5s after changes) when in edit step
  useEffect(() => {
    if (step !== "edit" || !result || !text.trim()) return;

    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      const draft: DraftData = {
        text,
        activeTemplateId: activeTemplate.id,
        result,
        savedAt: Date.now(),
      };
      saveDraft(draft);
      setDraftSavedAt(Date.now());
    }, 1500);

    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, [text, activeTemplate.id, step, result]);

  // Clear restored flash after 3s
  useEffect(() => {
    if (!showDraftRestored) return;
    const t = setTimeout(() => setShowDraftRestored(false), 3000);
    return () => clearTimeout(t);
  }, [showDraftRestored]);

  const handleRestoreDraft = () => {
    const draft = loadDraft();
    if (!draft || !draft.result) return;

    setResult(draft.result);
    setText(draft.text);
    setActiveTemplate(
      RESUME_TEMPLATES.find((t) => t.id === draft.activeTemplateId) ||
        RESUME_TEMPLATES[0]
    );
    setDraftSavedAt(draft.savedAt);
    setShowDraftRestored(true);
    setStep("edit");
  };

  const handleManualSave = () => {
    if (!result || !text.trim()) return;
    const draft: DraftData = {
      text,
      activeTemplateId: activeTemplate.id,
      result,
      savedAt: Date.now(),
    };
    saveDraft(draft);
    setDraftSavedAt(Date.now());
  };

  const handleClearDraft = () => {
    clearDraft();
    setDraftSavedAt(null);
  };

  const handleProofread = async () => {
    if (!text.trim()) return;
    setProofreading(true);
    setProofreadResult(null);
    setShowProofreadPanel(true);

    try {
      const res = await fetch("/api/proofread", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else {
        setProofreadResult(data);
      }
    } catch {
      setError("校对请求失败，请重试");
    } finally {
      setProofreading(false);
    }
  };

  const handleApplyCorrections = () => {
    if (!proofreadResult?.correctedText) return;
    const typoCount = proofreadResult.typoCount;
    const optimizationCount = proofreadResult.optimizationCount;
    setText(proofreadResult.correctedText);
    setShowProofreadPanel(false);
    setProofreadResult(null);
    // Show success toast
    setAppliedToast({ typoCount, optimizationCount });
  };

  // Auto-dismiss toast after 4s
  useEffect(() => {
    if (!appliedToast) return;
    const t = setTimeout(() => setAppliedToast(null), 4000);
    return () => clearTimeout(t);
  }, [appliedToast]);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      if (f) processFile(f);
    },
    [processFile]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const f = e.dataTransfer.files?.[0];
      if (!f) return;
      // Sync file to the hidden input (keeps input state consistent)
      if (fileInputRef.current) {
        const dt = new DataTransfer();
        dt.items.add(f);
        fileInputRef.current.files = dt.files;
      }
      processFile(f);
    },
    [processFile]
  );

  const handlePrint = () => {
    window.print();
  };

  const isBold = activeTemplate.id === "bold";
  const isDocx = result?.fileType === "docx";
  const isPdf = result?.fileType === "pdf";

  // Extract photos from docx HTML for separate display
  const photoImages = result?.images || [];
  const hasPhotos = photoImages.length > 0;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* ====== TOOL HEADER ====== */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link
                href="/#toolbox"
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                ← 工具箱
              </Link>
              <span className="text-gray-300">|</span>
              <h1 className="text-lg font-semibold text-gray-900">
                📄 简历生成器
              </h1>
              {result && (
                <span className="text-xs text-gray-400 ml-2 truncate max-w-[200px]">
                  {result.fileName}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-sm">
              {(["upload", "edit", "preview"] as Step[]).map((s, i) => (
                <span key={s} className="flex items-center gap-2">
                  <span
                    className={`px-3 py-1 rounded-full ${
                      step === s
                        ? "bg-teal-100 text-teal-700 font-medium"
                        : "text-gray-400"
                    }`}
                  >
                    {["① 上传", "② 编辑", "③ 预览导出"][i]}
                  </span>
                  {i < 2 && <span className="text-gray-300">→</span>}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toast notifications */}
        <div className="fixed top-20 right-4 z-50 flex flex-col gap-2">
          {showDraftRestored && (
            <div className="bg-green-50 border border-green-300 text-green-800 px-4 py-3 rounded-xl shadow-lg text-sm flex items-center gap-2">
              ✅ 草稿已恢复
            </div>
          )}
          {appliedToast && (
            <div className="bg-green-50 border border-green-300 text-green-800 px-4 py-3 rounded-xl shadow-lg text-sm">
              <div className="flex items-center gap-2 font-medium">
                ✅ 修改已应用
              </div>
              <div className="mt-1 text-xs text-green-600 space-y-0.5">
                {appliedToast.typoCount > 0 && (
                  <div>🔴 修复了 {appliedToast.typoCount} 处错别字</div>
                )}
                {appliedToast.optimizationCount > 0 && (
                  <div>💡 优化了 {appliedToast.optimizationCount} 处句式</div>
                )}
                {appliedToast.typoCount === 0 &&
                  appliedToast.optimizationCount === 0 && (
                    <div>文本已是最佳状态</div>
                  )}
              </div>
            </div>
          )}
        </div>

        {/* ====== STEP 1: UPLOAD ====== */}
        {step === "upload" && (
          <div className="max-w-2xl mx-auto">
            {/* Existing draft card */}
            {draftSavedAt && (
              <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">💾</span>
                  <div>
                    <p className="text-sm font-medium text-amber-800">
                      有未完成的草稿
                    </p>
                    <p className="text-xs text-amber-600">
                      上次保存：{new Date(draftSavedAt).toLocaleString("zh-CN")}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleRestoreDraft}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    恢复草稿
                  </button>
                  <button
                    onClick={handleClearDraft}
                    className="px-3 py-2 text-amber-600 hover:text-amber-800 text-sm transition-colors"
                  >
                    丢弃
                  </button>
                </div>
              </div>
            )}

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-12 text-center transition-colors ${
                loading
                  ? "border-gray-200 bg-gray-100"
                  : "border-teal-300 bg-teal-50/30 hover:border-teal-400 hover:bg-teal-50"
              }`}
            >
              {loading ? (
                <div className="flex flex-col items-center gap-4">
                  <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-500 rounded-full animate-spin" />
                  <p className="text-gray-600 font-medium">正在解析文件...</p>
                  <p className="text-sm text-gray-400">{file?.name}</p>
                </div>
              ) : (
                <>
                  <div className="text-5xl mb-4">📤</div>
                  <p className="text-lg font-semibold text-gray-700 mb-2">
                    上传你的简历文件
                  </p>
                  <p className="text-sm text-gray-500 mb-6">
                    支持 .docx / .pdf / .txt 格式（照片和格式将被保留）
                  </p>
                  <label className="inline-flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white font-medium px-6 py-3 rounded-xl cursor-pointer transition-colors shadow-sm">
                    📁 选择文件
                    <input
                      id="file-input"
                      ref={fileInputRef}
                      type="file"
                      accept=".docx,.pdf,.txt,.doc"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                  <p className="mt-4 text-xs text-gray-400">
                    或直接拖拽文件到此处
                  </p>
                </>
              )}
            </div>

            {error && (
              <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}
          </div>
        )}

        {/* ====== STEP 2: EDIT ====== */}
        {step === "edit" && result && (
          <div>
            {/* Preview mode toggle + draft controls */}
            <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-2 bg-white rounded-lg border border-gray-200 p-1">
                  <button
                    onClick={() => setPreviewMode("original")}
                    className={`px-4 py-1.5 text-sm rounded-md transition-colors ${
                      previewMode === "original"
                        ? "bg-teal-500 text-white shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    📋 原始文档
                  </button>
                  <button
                    onClick={() => setPreviewMode("styled")}
                    className={`px-4 py-1.5 text-sm rounded-md transition-colors ${
                      previewMode === "styled"
                        ? "bg-teal-500 text-white shadow-sm"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    🎨 模板美化
                  </button>
                </div>

                {/* Draft save status */}
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={handleManualSave}
                    className="px-3 py-1.5 text-xs text-gray-500 hover:text-teal-600 hover:bg-teal-50 rounded-md transition-colors flex items-center gap-1"
                    title="手动保存草稿"
                  >
                    💾 保存
                  </button>
                  {draftSavedAt && (
                    <span
                      className="text-xs text-gray-400 cursor-default"
                      title={`上次保存：${new Date(draftSavedAt).toLocaleString("zh-CN")}`}
                    >
                      已保存 {formatTimeAgo(draftSavedAt)}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleClearDraft}
                  className="px-3 py-1.5 text-xs text-gray-400 hover:text-red-500 transition-colors"
                >
                  清除缓存
                </button>
                <button
                  onClick={() => setStep("preview")}
                  className="px-4 py-2 bg-teal-500 hover:bg-teal-600 text-white text-sm font-medium rounded-lg transition-colors"
                >
                  下一步 → 预览导出
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
              {/* Left: Text Editor */}
              <div className="lg:col-span-2">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-semibold text-gray-800">
                    ✏️ 编辑文本内容
                  </h2>
                  <button
                    onClick={handleProofread}
                    disabled={proofreading || !text.trim()}
                    className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-colors flex items-center gap-1.5 ${
                      proofreading
                        ? "bg-gray-200 text-gray-400 cursor-wait"
                        : "bg-indigo-50 text-indigo-600 hover:bg-indigo-100 border border-indigo-200"
                    }`}
                  >
                    {proofreading ? (
                      <>
                        <span className="w-4 h-4 border-2 border-indigo-300 border-t-indigo-500 rounded-full animate-spin" />
                        校对中...
                      </>
                    ) : (
                      <>🔍 检查错别字 & 优化句式</>
                    )}
                  </button>
                </div>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  className="w-full h-[500px] p-4 border border-gray-200 rounded-xl text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-teal-300 focus:border-teal-400"
                  placeholder="在此编辑简历内容..."
                />
                {hasPhotos && (
                  <p className="mt-2 text-xs text-teal-600 flex items-center gap-1">
                    🖼️ 检测到 {photoImages.length} 张照片（原始文档预览中可见）
                  </p>
                )}

                {/* Proofread results panel */}
                {showProofreadPanel && proofreadResult && (
                  <div className="mt-4 border border-indigo-200 rounded-xl bg-white overflow-hidden">
                    {/* Summary bar */}
                    <div className="bg-indigo-50 px-4 py-3 flex items-center justify-between border-b border-indigo-100">
                      <div className="flex items-center gap-4 text-sm">
                        <span className="font-medium text-indigo-800">
                          校对结果
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            proofreadResult.typoCount > 0
                              ? "bg-red-100 text-red-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {proofreadResult.typoCount > 0
                            ? `🔴 ${proofreadResult.typoCount} 处错别字`
                            : "✅ 无错别字"}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                            proofreadResult.optimizationCount > 0
                              ? "bg-amber-100 text-amber-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {proofreadResult.optimizationCount > 0
                            ? `💡 ${proofreadResult.optimizationCount} 处可优化句式`
                            : "✅ 句式通顺"}
                        </span>
                      </div>
                      <button
                        onClick={handleApplyCorrections}
                        className="px-4 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-medium rounded-lg transition-colors"
                      >
                        ✅ 一键应用全部修改
                      </button>
                    </div>

                    {/* Details */}
                    <div className="p-4 space-y-3 max-h-[300px] overflow-y-auto text-sm">
                      {/* Typos */}
                      {proofreadResult.typos.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-red-700 mb-2">
                            🔴 错别字 / 用词不当
                          </h4>
                          <div className="space-y-1.5">
                            {proofreadResult.typos.map((t, i) => (
                              <div
                                key={`typo-${i}`}
                                className="flex items-start gap-2 text-xs bg-red-50 rounded-lg p-2"
                              >
                                <span className="text-red-400 mt-0.5 shrink-0">
                                  ✗
                                </span>
                                <span className="text-red-500 line-through">
                                  {t.original}
                                </span>
                                <span className="text-gray-400">→</span>
                                <span className="text-green-600 font-medium">
                                  {t.corrected}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Optimizations */}
                      {proofreadResult.optimizations.length > 0 && (
                        <div>
                          <h4 className="text-xs font-semibold text-amber-700 mb-2">
                            💡 句式优化建议
                          </h4>
                          <div className="space-y-2">
                            {proofreadResult.optimizations.map((o, i) => (
                              <div
                                key={`opt-${i}`}
                                className="bg-amber-50 rounded-lg p-3 text-xs space-y-1.5"
                              >
                                <div className="flex items-start gap-2">
                                  <span className="text-amber-400 mt-0.5 shrink-0">
                                    ⚡
                                  </span>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-amber-600 line-through">
                                      {o.original}
                                    </p>
                                    <p className="text-green-600 font-medium mt-0.5">
                                      → {o.improved}
                                    </p>
                                  </div>
                                </div>
                                <p className="text-gray-500 ml-5">
                                  💬 {o.reason}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {proofreadResult.typoCount === 0 &&
                        proofreadResult.optimizationCount === 0 && (
                          <div className="text-center py-6 text-green-600">
                            <p className="text-lg">🎉</p>
                            <p className="text-sm font-medium">
                              文本已经很完美，无需修改！
                            </p>
                          </div>
                        )}
                    </div>
                  </div>
                )}
              </div>

              {/* Right: Preview */}
              <div className="lg:col-span-3">
                <h2 className="font-semibold text-gray-800 mb-3">
                  {previewMode === "original" ? "📋 原始文档预览" : "🎨 模板美化预览"}
                </h2>

                {/* Original document preview */}
                {previewMode === "original" && (
                  <div className="border border-gray-200 rounded-xl bg-white overflow-hidden min-h-[600px]">
                    {/* DOCX: render HTML with images */}
                    {isDocx && result.html && (
                      <div
                        className="p-6 docx-preview"
                        dangerouslySetInnerHTML={{ __html: result.html }}
                      />
                    )}
                    {/* PDF: iframe preview */}
                    {isPdf && result.previewUrl && (
                      <iframe
                        src={result.previewUrl}
                        className="w-full h-[600px]"
                        title="PDF 预览"
                      />
                    )}
                    {/* TXT: just show text */}
                    {result.fileType === "txt" && (
                      <pre className="p-6 text-sm whitespace-pre-wrap font-sans text-gray-700">
                        {result.text}
                      </pre>
                    )}
                  </div>
                )}

                {/* Styled template preview */}
                {previewMode === "styled" && (
                  <div>
                    {/* Template selector */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-4">
                      {RESUME_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          onClick={() => setActiveTemplate(tpl)}
                          className={`text-left p-2 rounded-lg border-2 transition-all text-xs ${
                            activeTemplate.id === tpl.id
                              ? "border-teal-400 bg-teal-50 shadow-sm"
                              : "border-gray-100 bg-white hover:border-gray-200"
                          }`}
                        >
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <div
                              className="w-3 h-3 rounded-full shrink-0"
                              style={{ backgroundColor: tpl.primaryColor }}
                            />
                            <span className="font-medium text-gray-800 truncate">
                              {tpl.name}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Styled preview card */}
                    <div
                      className="border border-gray-200 rounded-xl bg-white overflow-y-auto p-6"
                      style={{
                        backgroundColor: activeTemplate.bgColor,
                        color: isBold ? "#e2e8f0" : "#1e293b",
                        fontFamily: activeTemplate.fontFamily,
                        maxHeight: "520px",
                      }}
                    >
                      {/* Header / Photo area */}
                      <div
                        className="rounded-lg p-4 mb-4 flex items-start gap-4"
                        style={{ backgroundColor: activeTemplate.headerBg }}
                      >
                        {/* Show extracted photos */}
                        {hasPhotos && (
                          <div className="shrink-0">
                            <img
                              src={photoImages[0]}
                              alt="简历照片"
                              className="w-20 h-24 object-cover rounded border border-gray-300"
                            />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <h1
                            className="text-xl font-bold"
                            style={{ color: activeTemplate.primaryColor }}
                          >
                            {text.split("\n")[0] || "姓名"}
                          </h1>
                          <p className="text-xs opacity-70 mt-1">
                            {text.split("\n").slice(1, 3).join(" · ") ||
                              "职位 · 联系方式"}
                          </p>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="space-y-1.5">
                        {text
                          .split("\n")
                          .slice(3)
                          .map((line, i) => {
                            const isHeader =
                              line.length < 40 &&
                              (line === line.toUpperCase() ||
                                line.endsWith("：") ||
                                line.endsWith(":"));
                            if (!line.trim())
                              return <div key={i} className="h-1.5" />;
                            return isHeader ? (
                              <h2
                                key={i}
                                className="text-sm font-bold mt-4 mb-1.5 pb-1 border-b"
                                style={{
                                  color: activeTemplate.primaryColor,
                                  borderColor: isBold
                                    ? "rgba(255,255,255,0.2)"
                                    : "rgba(0,0,0,0.08)",
                                }}
                              >
                                {line}
                              </h2>
                            ) : (
                              <p
                                key={i}
                                className={`text-xs leading-relaxed ${
                                  isBold ? "text-gray-300" : "text-gray-700"
                                }`}
                              >
                                {line}
                              </p>
                            );
                          })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ====== STEP 3: PREVIEW + EXPORT ====== */}
        {step === "preview" && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setStep("edit")}
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  ← 返回编辑
                </button>
                <span className="text-gray-300">|</span>
                <span className="text-sm text-gray-500">
                  模板：<strong>{activeTemplate.name}</strong>
                </span>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handlePrint}
                  className="px-5 py-2.5 bg-teal-500 hover:bg-teal-600 text-white font-medium rounded-xl transition-colors shadow-sm flex items-center gap-2"
                >
                  🖨️ 打印 / 导出 PDF
                </button>
              </div>
            </div>

            {/* Full size resume preview */}
            <div
              className="max-w-[210mm] mx-auto bg-white shadow-lg rounded-lg overflow-hidden print:shadow-none print:rounded-none"
              style={{
                backgroundColor: activeTemplate.bgColor,
                color: isBold ? "#e2e8f0" : "#1e293b",
                fontFamily: activeTemplate.fontFamily,
              }}
            >
              {/* Header with photo */}
              <div
                className="p-10 print:p-8 flex items-start gap-6"
                style={{ backgroundColor: activeTemplate.headerBg }}
              >
                {hasPhotos && (
                  <div className="shrink-0">
                    <img
                      src={photoImages[0]}
                      alt="简历照片"
                      className="w-24 h-32 object-cover rounded border-2 border-white shadow-sm"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h1
                    className="text-3xl font-bold"
                    style={{ color: activeTemplate.primaryColor }}
                  >
                    {text.split("\n")[0] || "你的姓名"}
                  </h1>
                  <p
                    className={`mt-2 text-sm ${
                      isBold ? "text-gray-400" : "text-gray-500"
                    }`}
                  >
                    {text.split("\n").slice(1, 4).join(" · ") || "联系方式"}
                  </p>
                </div>
              </div>

              {/* Body content */}
              <div className="p-10 print:p-8">
                <div className="space-y-4">
                  {text
                    .split("\n")
                    .slice(4)
                    .map((line, i) => {
                      const isHeader =
                        line.length < 40 &&
                        (line === line.toUpperCase() ||
                          line.endsWith("：") ||
                          line.endsWith(":"));

                      if (!line.trim()) return <div key={i} className="h-2" />;

                      return isHeader ? (
                        <h2
                          key={i}
                          className="text-base font-bold mt-6 mb-2 pb-1 border-b"
                          style={{
                            color: activeTemplate.primaryColor,
                            borderColor: isBold
                              ? "rgba(255,255,255,0.2)"
                              : "rgba(0,0,0,0.1)",
                          }}
                        >
                          {line}
                        </h2>
                      ) : (
                        <p
                          key={i}
                          className={`text-sm leading-relaxed ${
                            isBold ? "text-gray-300" : "text-gray-700"
                          }`}
                        >
                          {line}
                        </p>
                      );
                    })}
                </div>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* All global styles combined */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .max-w-\\[210mm\\],
          .max-w-\\[210mm\\] * {
            visibility: visible;
          }
          .max-w-\\[210mm\\] {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            box-shadow: none !important;
          }
          header,
          .sticky {
            display: none !important;
          }
        }
        .docx-preview img {
          max-width: 100%;
          height: auto;
          border-radius: 4px;
        }
        .docx-preview table {
          border-collapse: collapse;
          width: 100%;
        }
        .docx-preview td,
        .docx-preview th {
          border: 1px solid #d1d5db;
          padding: 8px;
          text-align: left;
        }
        .docx-preview p {
          margin-bottom: 0.5em;
          line-height: 1.6;
        }
        .docx-preview h1,
        .docx-preview h2,
        .docx-preview h3 {
          font-weight: 600;
          margin-top: 1em;
          margin-bottom: 0.5em;
        }
        .docx-preview h1 {
          font-size: 1.5em;
        }
        .docx-preview h2 {
          font-size: 1.25em;
        }
        .docx-preview h3 {
          font-size: 1.1em;
        }
      `}</style>
    </div>
  );
}
