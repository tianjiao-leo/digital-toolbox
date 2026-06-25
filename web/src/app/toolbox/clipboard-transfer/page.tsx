"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

type Tab = "send" | "receive";
type SendMode = "text" | "file";

export default function ClipboardTransferPage() {
  const [tab, setTab] = useState<Tab>("send");
  const [sendMode, setSendMode] = useState<SendMode>("text");
  const [apiStatus, setApiStatus] = useState<"checking" | "online" | "offline">("checking");

  // Send state
  const [textContent, setTextContent] = useState("");
  const [sendFile, setSendFile] = useState<File | null>(null);
  const [sendLoading, setSendLoading] = useState(false);
  const [sendError, setSendError] = useState("");
  const [generatedCode, setGeneratedCode] = useState("");
  const [generatedExpiry, setGeneratedExpiry] = useState("");

  // Receive state
  const [receiveCode, setReceiveCode] = useState("");
  const [receiveLoading, setReceiveLoading] = useState(false);
  const [receiveError, setReceiveError] = useState("");
  const [receivedData, setReceivedData] = useState<{
    type: "text" | "file";
    content?: string;
    fileName?: string;
    fileSize?: number;
    expiresAt: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);
  const [loadTime, setLoadTime] = useState("");

  // Set load time after hydration (avoid SSR mismatch)
  useEffect(() => {
    setLoadTime(new Date().toLocaleTimeString("zh-CN"));
  }, []);

  // Manual connection check
  const checkConnection = async () => {
    setApiStatus("checking");
    try {
      const res = await fetch("/api/ping");
      const data = await res.json();
      if (data.ok) {
        setApiStatus("online");
      } else {
        setApiStatus("offline");
      }
    } catch {
      setApiStatus("offline");
    }
  };

  // Auto-check once on mount
  useEffect(() => {
    checkConnection();
  }, []);

  // Helper: fetch with timeout
  const fetchWithTimeout = (url: string, options: RequestInit, timeoutMs = 15000) => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(timer));
  };

  // ===== SEND =====
  const handleSendText = async () => {
    if (!textContent.trim()) {
      setSendError("请输入文本内容");
      return;
    }
    setSendError("");
    setSendLoading(true);

    try {
      const formData = new FormData();
      formData.append("type", "text");
      formData.append("content", textContent);

      const res = await fetchWithTimeout("/api/clipboard", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) {
        setSendError(data.error);
      } else {
        setGeneratedCode(data.code);
        setGeneratedExpiry(
          new Date(data.expiresAt).toLocaleString("zh-CN")
        );
        setTextContent("");
      }
    } catch (err: any) {
      if (err?.name === "TimeoutError" || err?.name === "AbortError") {
        setSendError("连接超时，请检查手机是否与电脑在同一 WiFi，IP 地址是否正确");
      } else {
        setSendError(`请求失败：${err?.message || "网络异常，请重试"}`);
      }
    } finally {
      setSendLoading(false);
    }
  };

  const handleSendFile = async () => {
    if (!sendFile) {
      setSendError("请选择文件");
      return;
    }
    setSendError("");
    setSendLoading(true);

    try {
      const formData = new FormData();
      formData.append("type", "file");
      formData.append("file", sendFile);

      const res = await fetchWithTimeout("/api/clipboard", { method: "POST", body: formData });
      const data = await res.json();
      if (data.error) {
        setSendError(data.error);
      } else {
        setGeneratedCode(data.code);
        setGeneratedExpiry(
          new Date(data.expiresAt).toLocaleString("zh-CN")
        );
        setSendFile(null);
        // Reset file input
        const input = document.getElementById("file-upload") as HTMLInputElement;
        if (input) input.value = "";
      }
    } catch {
      setSendError("请求失败，请重试");
    } finally {
      setSendLoading(false);
    }
  };

  // ===== RECEIVE =====
  const handleReceive = async () => {
    if (!receiveCode.trim() || receiveCode.length < 4) {
      setReceiveError("请输入有效的 4 位编号");
      return;
    }
    setReceiveError("");
    setReceiveLoading(true);
    setReceivedData(null);

    try {
      const res = await fetchWithTimeout(`/api/clipboard?code=${receiveCode}`, {});
      const data = await res.json();
      if (data.error) {
        setReceiveError(data.error);
      } else {
        setReceivedData(data);
      }
    } catch (err: any) {
      if (err?.name === "TimeoutError" || err?.name === "AbortError") {
        setReceiveError("连接超时，请确认手机与电脑在同一 WiFi，IP 地址正确");
      } else {
        setReceiveError(`查询失败：${err?.message || "网络异常"}`);
      }
    } finally {
      setReceiveLoading(false);
    }
  };

  const handleDownloadFile = () => {
    window.open(`/api/clipboard/download?code=${receiveCode}`, "_blank");
  };

  const handleCopyText = async () => {
    if (receivedData?.content) {
      await navigator.clipboard.writeText(receivedData.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyCode = async (code: string) => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const formatTimeLeft = (expiresAt: number) => {
    const left = expiresAt - Date.now();
    if (left <= 0) return "已过期";
    const mins = Math.floor(left / 60000);
    if (mins < 60) return `${mins} 分钟`;
    return `${Math.floor(mins / 60)} 小时 ${mins % 60} 分钟`;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/#toolbox"
                className="text-gray-400 hover:text-gray-600 transition-colors shrink-0"
              >
                ← 工具箱
              </Link>
              <span className="text-gray-300 hidden sm:inline">|</span>
              <h1 className="text-base sm:text-lg font-semibold text-gray-900 truncate">
                📋 跨设备传输
              </h1>
              {/* Connection status dot */}
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  apiStatus === "online"
                    ? "bg-green-500"
                    : apiStatus === "checking"
                      ? "bg-yellow-400 animate-pulse"
                      : "bg-red-500"
                }`}
                title={
                  apiStatus === "online"
                    ? "服务已连接"
                    : apiStatus === "checking"
                      ? "检查连接中..."
                      : "服务未连接"
                }
              />
            </div>
            {/* Tab switcher */}
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 w-full sm:w-auto">
              <button
                onClick={() => { setTab("send"); setReceivedData(null); setReceiveError(""); }}
                className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 sm:py-1.5 text-sm font-medium rounded-md transition-colors ${
                  tab === "send"
                    ? "bg-white text-teal-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                📤 发送
              </button>
              <button
                onClick={() => { setTab("receive"); setGeneratedCode(""); }}
                className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 sm:py-1.5 text-sm font-medium rounded-md transition-colors ${
                  tab === "receive"
                    ? "bg-white text-teal-600 shadow-sm"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                📥 接收
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status bar */}
        <div className="mb-4 flex items-center gap-2 text-xs text-gray-500">
          <button
            onClick={checkConnection}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 transition-colors"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                apiStatus === "online"
                  ? "bg-green-500"
                  : apiStatus === "checking"
                    ? "bg-yellow-400"
                    : "bg-red-500"
              }`}
            />
            {apiStatus === "online"
              ? "已连接"
              : apiStatus === "checking"
                ? "检测中...点此重试"
                : "未连接 · 点此重试"}
          </button>
          <span>{loadTime ? `JS 加载: ${loadTime}` : ""}</span>
        </div>

        {/* Offline warning */}
        {apiStatus === "offline" && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
            <p className="font-medium mb-1">⚠️ 无法连接服务器</p>
            <p className="text-xs text-red-600">
              请确认：① 电脑和手机连接同一 WiFi &nbsp;
              ② 手机访问的 IP 地址是 <strong>192.168.22.117:3456</strong> &nbsp;
              ③ Windows 防火墙已放行端口 3456
            </p>
            <button
              onClick={checkConnection}
              className="mt-2 px-4 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-medium rounded-lg transition-colors"
            >
              🔄 重新检测
            </button>
          </div>
        )}

        {/* ====== SEND TAB ====== */}
        {tab === "send" && (
          <div className="space-y-6">
            {/* Success card */}
            {generatedCode && (
              <div className="bg-teal-50 border-2 border-teal-200 rounded-2xl p-8 text-center">
                <p className="text-sm text-teal-600 mb-2">内容已就绪，在其他设备上输入编号即可获取</p>
                <div className="text-6xl font-mono font-bold text-teal-600 tracking-widest my-4">
                  {generatedCode}
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => handleCopyCode(generatedCode)}
                    className="px-4 py-2 bg-teal-500 hover:bg-teal-600 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    {copied ? "✅ 已复制" : "📋 复制编号"}
                  </button>
                  <button
                    onClick={() => {
                      setGeneratedCode("");
                      setGeneratedExpiry("");
                    }}
                    className="px-4 py-2 text-gray-500 hover:text-gray-700 text-sm transition-colors"
                  >
                    重新发送
                  </button>
                </div>
                <p className="text-xs text-teal-500 mt-4">
                  有效期至：{generatedExpiry}（1 小时后自动删除）
                </p>
              </div>
            )}

            {/* Send form (hidden after generating code) */}
            {!generatedCode && (
              <>
                {/* Mode toggle */}
                <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 w-full sm:w-fit">
                  <button
                    onClick={() => { setSendMode("text"); setSendError(""); }}
                    className={`flex-1 sm:flex-none px-4 py-2 sm:py-1.5 text-sm font-medium rounded-md transition-colors ${
                      sendMode === "text"
                        ? "bg-white text-teal-600 shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    💬 文本
                  </button>
                  <button
                    onClick={() => { setSendMode("file"); setSendError(""); }}
                    className={`flex-1 sm:flex-none px-4 py-2 sm:py-1.5 text-sm font-medium rounded-md transition-colors ${
                      sendMode === "file"
                        ? "bg-white text-teal-600 shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    }`}
                  >
                    📁 文件
                  </button>
                </div>

                {/* Text mode */}
                {sendMode === "text" && (
                  <div className="space-y-4">
                    <textarea
                      value={textContent}
                      onChange={(e) => setTextContent(e.target.value)}
                      placeholder="在此输入任意文本内容..."
                      className="w-full h-40 p-4 border border-gray-200 rounded-xl text-sm resize-none focus:outline-none focus:ring-2 focus:ring-teal-300 focus:border-teal-400"
                    />
                    <button
                      onClick={handleSendText}
                      disabled={sendLoading}
                      className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-gray-300 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      {sendLoading ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          生成中...
                        </>
                      ) : (
                        "🔢 生成编号"
                      )}
                    </button>
                  </div>
                )}

                {/* File mode */}
                {sendMode === "file" && (
                  <div className="space-y-4">
                    <div className="border-2 border-dashed border-teal-300 bg-teal-50/30 hover:bg-teal-50 rounded-2xl p-10 text-center transition-colors">
                      <div className="text-4xl mb-3">📁</div>
                      <p className="text-sm text-gray-600 mb-4">
                        选择要传输的文件（任意格式均可）
                      </p>
                      <label className="inline-flex items-center gap-2 bg-white border border-teal-300 text-teal-600 hover:bg-teal-50 font-medium px-5 py-2.5 rounded-xl cursor-pointer transition-colors text-sm">
                        选择文件
                        <input
                          id="file-upload"
                          type="file"
                          onChange={(e) => setSendFile(e.target.files?.[0] || null)}
                          className="hidden"
                        />
                      </label>
                      {sendFile && (
                        <div className="mt-4 inline-flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-4 py-2 text-sm text-gray-700">
                          <span>📎</span>
                          <span className="font-medium">{sendFile.name}</span>
                          <span className="text-gray-400">
                            ({formatFileSize(sendFile.size)})
                          </span>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={handleSendFile}
                      disabled={sendLoading || !sendFile}
                      className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-gray-300 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                    >
                      {sendLoading ? (
                        <>
                          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          上传中...
                        </>
                      ) : (
                        "🔢 上传并生成编号"
                      )}
                    </button>
                  </div>
                )}

                {sendError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2">
                    <span>⚠️</span>
                    <span>{sendError}</span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ====== RECEIVE TAB ====== */}
        {tab === "receive" && (
          <div className="space-y-6">
            {/* Code input */}
            {!receivedData && (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="text-5xl mb-4">📥</div>
                  <p className="text-gray-600 text-sm">
                    输入其他设备上生成的 4 位编号
                  </p>
                </div>
                <div className="flex gap-3">
                  <input
                    type="text"
                    value={receiveCode}
                    onChange={(e) => setReceiveCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    onKeyDown={(e) => e.key === "Enter" && handleReceive()}
                    placeholder="输入编号，如 3827"
                    className="flex-1 px-4 py-3 border border-gray-200 rounded-xl text-center text-2xl font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-teal-300 focus:border-teal-400"
                    maxLength={6}
                    autoFocus
                  />
                </div>
                <button
                  onClick={handleReceive}
                  disabled={receiveLoading || receiveCode.length < 4}
                  className="w-full py-3 bg-teal-500 hover:bg-teal-600 disabled:bg-gray-300 text-white font-medium rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  {receiveLoading ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      获取中...
                    </>
                  ) : (
                    "获取内容"
                  )}
                </button>
                {receiveError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-start gap-2">
                    <span>⚠️</span>
                    <span>{receiveError}</span>
                  </div>
                )}
              </div>
            )}

            {/* Receive result */}
            {receivedData && (
              <div className="space-y-4">
                {/* Back button */}
                <button
                  onClick={() => { setReceivedData(null); setReceiveCode(""); }}
                  className="text-gray-500 hover:text-gray-700 text-sm"
                >
                  ← 查询其他编号
                </button>

                {/* Text content */}
                {receivedData.type === "text" && receivedData.content && (
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h2 className="font-semibold text-gray-800">
                        💬 文本内容
                      </h2>
                      <button
                        onClick={handleCopyText}
                        className="px-4 py-1.5 bg-teal-500 hover:bg-teal-600 text-white text-sm font-medium rounded-lg transition-colors"
                      >
                        {copied ? "✅ 已复制" : "📋 复制内容"}
                      </button>
                    </div>
                    <div className="bg-white border border-gray-200 rounded-xl p-4 whitespace-pre-wrap text-sm text-gray-700 max-h-80 overflow-y-auto">
                      {receivedData.content}
                    </div>
                  </div>
                )}

                {/* File content */}
                {receivedData.type === "file" && (
                  <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center">
                    <div className="text-5xl mb-4">📎</div>
                    <h2 className="text-lg font-semibold text-gray-800 mb-1">
                      {receivedData.fileName || "未知文件"}
                    </h2>
                    <p className="text-sm text-gray-500 mb-6">
                      文件大小：{formatFileSize(receivedData.fileSize)}
                    </p>
                    <button
                      onClick={handleDownloadFile}
                      className="px-6 py-3 bg-teal-500 hover:bg-teal-600 text-white font-medium rounded-xl transition-colors inline-flex items-center gap-2"
                    >
                      ⬇️ 下载文件
                    </button>
                  </div>
                )}

                {/* Expiry info */}
                <div className="flex items-center justify-between text-xs text-gray-500 bg-gray-100 rounded-lg px-4 py-2">
                  <span>
                    剩余时间：{formatTimeLeft(receivedData.expiresAt)}
                  </span>
                  <span>
                    过期时间：{new Date(receivedData.expiresAt).toLocaleString("zh-CN")}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
