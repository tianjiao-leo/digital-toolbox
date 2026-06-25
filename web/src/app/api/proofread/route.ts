import { NextRequest, NextResponse } from "next/server";

interface TypoFix {
  original: string;
  corrected: string;
}

interface Optimization {
  original: string;
  improved: string;
  reason: string;
}

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text || text.trim().length === 0) {
      return NextResponse.json({ error: "文本内容为空" }, { status: 400 });
    }

    const apiKey = process.env.ANTHROPIC_AUTH_TOKEN;
    const baseUrl =
      process.env.ANTHROPIC_BASE_URL || "https://api.deepseek.com/anthropic";
    const model = process.env.ANTHROPIC_MODEL || "deepseek-v4-pro";

    if (!apiKey) {
      return NextResponse.json(
        { error: "API 密钥未配置" },
        { status: 500 }
      );
    }

    const prompt = `你是一位专业的中文简历校对专家。请仔细检查以下简历文本，找出并修复所有问题。

请完成两个任务：
1. **错别字检查**：找出所有错别字、用词不当、标点错误
2. **句式优化**：找出表达不流畅、冗余啰嗦、可以更专业的句子，给出优化版本

请严格按以下 JSON 格式返回（不要包含任何其他内容）：
{
  "correctedText": "完整修正后的文本（包含所有错别字修正和句式优化）",
  "typos": [
    {"original": "原文中的错别字部分", "corrected": "修正后的文字"}
  ],
  "optimizations": [
    {"original": "原文中的问题句子", "improved": "优化后的句子", "reason": "优化理由"}
  ]
}

注意：
- typos 数组只列出确实有错别字的地方，不要列出没有问题的内容
- optimizations 数组只列出确实需要优化的句子，不要列出已经很通顺的句子
- 如果没有任何问题，对应数组返回空 []
- 简历是正式文档，保持专业、简洁的风格

以下是需要校对的简历文本：
---
${text}
---`;

    const response = await fetch(`${baseUrl}/v1/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 8192,
        thinking: { type: "disabled" },
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("AI API error:", response.status, errText);
      return NextResponse.json(
        { error: `AI 服务调用失败 (${response.status})` },
        { status: 502 }
      );
    }

    const data = await response.json();

    // Try multiple response formats
    let content = "";
    // Anthropic format (content is an array of blocks)
    if (Array.isArray(data.content)) {
      // Find the text block (skip thinking blocks from DeepSeek)
      const textBlock = data.content.find(
        (b: { type: string }) => b.type === "text"
      );
      if (textBlock) {
        content = textBlock.text || "";
      }
    }
    // OpenAI/DeepSeek format
    else if (data.choices?.[0]?.message?.content) {
      content = data.choices[0].message.content;
    }
    // Direct text
    else if (typeof data === "string") {
      content = data;
    }

    if (!content) {
      return NextResponse.json({
        error: "AI 服务返回异常，请稍后重试",
        _debug: JSON.stringify(data).substring(0, 800),
      });
    }

    // Extract JSON from the response
    let parsed;
    try {
      // Try direct parse first
      parsed = JSON.parse(content);
    } catch {
      // Try to extract JSON block from markdown code fences
      const jsonFence = content.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (jsonFence) {
        try {
          parsed = JSON.parse(jsonFence[1]);
        } catch { /* continue */ }
      }
      // Try generic JSON extraction
      if (!parsed) {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          try {
            parsed = JSON.parse(jsonMatch[0]);
          } catch { /* continue */ }
        }
      }
      if (!parsed) {
        console.error("Failed to parse AI response:", content.substring(0, 500));
        return NextResponse.json(
          { error: "AI 返回格式异常，请重试" },
          { status: 500 }
        );
      }
    }

    const typos: TypoFix[] = parsed.typos || [];
    const optimizations: Optimization[] = parsed.optimizations || [];
    const correctedText: string = parsed.correctedText || text;

    return NextResponse.json({
      success: true,
      correctedText,
      typos,
      optimizations,
      typoCount: typos.length,
      optimizationCount: optimizations.length,
    });
  } catch (error) {
    console.error("Proofread error:", error);
    return NextResponse.json(
      { error: "校对服务异常，请稍后重试" },
      { status: 500 }
    );
  }
}
