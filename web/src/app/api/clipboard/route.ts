import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import {
  loadIndex,
  saveIndex,
  storeFile,
  deleteFile,
  cleanupExpired,
  type ClipboardEntry,
} from "@/lib/storage";

const TTL_MS = 60 * 60 * 1000; // 1 hour

function generateCode(index: Record<string, ClipboardEntry>): string {
  for (let attempt = 0; attempt < 100; attempt++) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    if (!index[code]) return code;
  }
  for (let attempt = 0; attempt < 100; attempt++) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    if (!index[code]) return code;
  }
  return crypto.randomBytes(4).toString("hex");
}

// ===== POST: Create new entry =====
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const type = formData.get("type") as string;

    const index = await loadIndex();
    await cleanupExpired(index);

    const code = generateCode(index);
    const now = Date.now();

    let entry: ClipboardEntry;

    if (type === "text") {
      const content = formData.get("content") as string;
      if (!content || !content.trim()) {
        return NextResponse.json({ error: "文本内容不能为空" }, { status: 400 });
      }
      entry = {
        code,
        type: "text",
        content: content.trim(),
        createdAt: now,
        expiresAt: now + TTL_MS,
      };
    } else if (type === "file") {
      const file = formData.get("file") as File | null;
      if (!file) {
        return NextResponse.json({ error: "请选择文件" }, { status: 400 });
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await storeFile(code, buffer, file.name, file.type);

      entry = {
        code,
        type: "file",
        content: result.path,
        fileName: file.name,
        mimeType: file.type,
        fileSize: file.size,
        createdAt: now,
        expiresAt: now + TTL_MS,
      };
    } else {
      return NextResponse.json({ error: "无效的类型" }, { status: 400 });
    }

    index[code] = entry;
    await saveIndex(index);

    return NextResponse.json({
      success: true,
      code,
      expiresAt: entry.expiresAt,
    });
  } catch (error) {
    console.error("Clipboard create error:", error);
    return NextResponse.json({ error: "创建失败，请重试" }, { status: 500 });
  }
}

// ===== GET: Retrieve entry by code =====
export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code");
    if (!code) {
      return NextResponse.json({ error: "请输入编号" }, { status: 400 });
    }

    const index = await loadIndex();
    await cleanupExpired(index);

    const entry = index[code];
    if (!entry) {
      return NextResponse.json({ error: "编号不存在或已过期" }, { status: 404 });
    }

    if (Date.now() > entry.expiresAt) {
      delete index[code];
      await saveIndex(index);
      return NextResponse.json({ error: "内容已过期" }, { status: 410 });
    }

    return NextResponse.json({
      success: true,
      type: entry.type,
      content: entry.type === "text" ? entry.content : undefined,
      fileName: entry.fileName,
      fileSize: entry.fileSize,
      mimeType: entry.mimeType,
      createdAt: entry.createdAt,
      expiresAt: entry.expiresAt,
    });
  } catch (error) {
    console.error("Clipboard get error:", error);
    return NextResponse.json({ error: "查询失败" }, { status: 500 });
  }
}

// ===== DELETE: Delete entry by code =====
export async function DELETE(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code");
    if (!code) {
      return NextResponse.json({ error: "请输入编号" }, { status: 400 });
    }

    const index = await loadIndex();
    const entry = index[code];
    if (!entry) {
      return NextResponse.json({ error: "编号不存在" }, { status: 404 });
    }

    if (entry.type === "file") await deleteFile(entry.content);
    delete index[code];
    await saveIndex(index);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Clipboard delete error:", error);
    return NextResponse.json({ error: "删除失败" }, { status: 500 });
  }
}
