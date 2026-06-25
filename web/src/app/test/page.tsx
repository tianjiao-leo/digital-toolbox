"use client";

import { useState } from "react";

export default function TestPage() {
  const [count, setCount] = useState(0);
  const [msg, setMsg] = useState("等待点击...");

  return (
    <div style={{ padding: 40, fontSize: 20, fontFamily: "sans-serif" }}>
      <h1>移动端测试页</h1>

      <p>计数器: <strong>{count}</strong></p>
      <button
        onClick={() => setCount(count + 1)}
        style={{
          padding: "16px 32px",
          fontSize: 20,
          background: "teal",
          color: "white",
          border: "none",
          borderRadius: 12,
        }}
      >
        点击 +1
      </button>

      <hr style={{ margin: "30px 0" }} />

      <p>{msg}</p>
      <button
        onClick={() => {
          setMsg("按钮已点击: " + new Date().toLocaleTimeString("zh-CN"));
        }}
        style={{
          padding: "16px 32px",
          fontSize: 18,
          background: "#333",
          color: "white",
          border: "none",
          borderRadius: 12,
        }}
      >
        测试点击
      </button>

      <hr style={{ margin: "30px 0" }} />

      <p>页面加载时间: {new Date().toLocaleTimeString("zh-CN")}</p>
    </div>
  );
}
