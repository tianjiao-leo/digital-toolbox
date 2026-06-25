import { NextRequest, NextResponse } from "next/server";
import { loadIndex, getFileBuffer, getFileUrl } from "@/lib/storage";

export async function GET(request: NextRequest) {
  try {
    const code = request.nextUrl.searchParams.get("code");
    if (!code) {
      return NextResponse.json({ error: "请输入编号" }, { status: 400 });
    }

    const index = await loadIndex();
    const entry = index[code];

    if (!entry) {
      return NextResponse.json({ error: "编号不存在或已过期" }, { status: 404 });
    }

    if (Date.now() > entry.expiresAt) {
      return NextResponse.json({ error: "内容已过期" }, { status: 410 });
    }

    if (entry.type !== "file") {
      return NextResponse.json({ error: "该编号不是文件类型" }, { status: 400 });
    }

    // Try Vercel Blob URL first (redirect)
    const blobUrl = await getFileUrl(code, entry.content);
    if (blobUrl) {
      return NextResponse.redirect(blobUrl);
    }

    // Local file download
    const fileBuffer = await getFileBuffer(entry.content);
    if (!fileBuffer) {
      return NextResponse.json({ error: "文件不存在" }, { status: 404 });
    }

    const fileName = entry.fileName || entry.content;
    const encodedName = encodeURIComponent(fileName);

    const body = new Uint8Array(fileBuffer);
    return new NextResponse(body, {
      headers: {
        "Content-Type": entry.mimeType || "application/octet-stream",
        "Content-Disposition": `attachment; filename*=UTF-8''${encodedName}`,
        "Content-Length": String(body.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Download error:", error);
    return NextResponse.json({ error: "文件下载失败" }, { status: 500 });
  }
}
