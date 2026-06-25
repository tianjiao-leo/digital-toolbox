import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "请上传文件" }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileName = file.name.toLowerCase();
    const originalName = file.name;

    // Generate unique filename and ensure uploads directory
    const uniqueId = crypto.randomBytes(8).toString("hex");
    const uploadsDir = path.join(
      process.cwd(),
      "public",
      "uploads"
    );
    await mkdir(uploadsDir, { recursive: true });

    let text = "";
    let html: string | null = null;
    let previewUrl: string | null = null;
    let images: string[] = [];

    // ===== PARSE DOCX =====
    if (fileName.endsWith(".docx")) {
      const mammoth = await import("mammoth");

      // Convert to HTML with embedded images as base64
      const htmlResult = await mammoth.convertToHtml({
        buffer,
      });
      html = htmlResult.value;

      // Also extract raw text for editing
      const textResult = await mammoth.extractRawText({ buffer });
      text = textResult.value;

      // Extract image base64 data from the HTML for separate use
      const imgRegex = /<img[^>]+src="([^"]+)"[^>]*>/g;
      let match;
      while ((match = imgRegex.exec(html)) !== null) {
        if (match[1].startsWith("data:image")) {
          images.push(match[1]);
        }
      }
    }

    // ===== PARSE PDF =====
    else if (fileName.endsWith(".pdf")) {
      // Save PDF for direct preview
      const pdfFileName = `resume-${uniqueId}.pdf`;
      const pdfPath = path.join(uploadsDir, pdfFileName);
      await writeFile(pdfPath, buffer);
      previewUrl = `/uploads/${pdfFileName}`;

      // Extract text
      try {
        const pdfParse = await import("pdf-parse");
        const parseFn = (pdfParse as any).default || pdfParse;
        const data = await parseFn(buffer);
        text = data.text;
      } catch {
        text = "[PDF 文本提取失败，请查看下方原始文件预览]";
      }
    }

    // ===== PARSE TXT =====
    else if (fileName.endsWith(".txt")) {
      text = new TextDecoder().decode(buffer);
    }

    // ===== OLD DOC =====
    else if (fileName.endsWith(".doc")) {
      return NextResponse.json(
        {
          error: "暂不支持 .doc 格式，请转换为 .docx 或 .pdf 后上传",
        },
        { status: 400 }
      );
    }

    // ===== UNSUPPORTED =====
    else {
      return NextResponse.json(
        {
          error: "不支持的文件格式，请上传 docx/pdf/txt 文件",
        },
        { status: 400 }
      );
    }

    // Validate we got something
    if (!text || text.trim().length === 0) {
      return NextResponse.json(
        { error: "未能从文件中提取到文本内容" },
        { status: 400 }
      );
    }

    // Clean up text
    text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
    text = text.replace(/\n{3,}/g, "\n\n");

    return NextResponse.json({
      success: true,
      text,
      html,        // docx: full HTML with inline images
      previewUrl,  // pdf: URL to view original PDF
      images,      // extracted image data URIs
      fileName: originalName,
      size: file.size,
      fileType: fileName.endsWith(".docx")
        ? "docx"
        : fileName.endsWith(".pdf")
          ? "pdf"
          : "txt",
    });
  } catch (error) {
    console.error("Parse error:", error);
    return NextResponse.json(
      { error: "文件解析失败，请检查文件是否完整" },
      { status: 500 }
    );
  }
}
