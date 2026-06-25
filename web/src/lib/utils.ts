/**
 * Resume templates with their style configs
 */
export interface ResumeTemplate {
  id: string;
  name: string;
  description: string;
  primaryColor: string;
  bgColor: string;
  headerBg: string;
  fontFamily: string;
}

export const RESUME_TEMPLATES: ResumeTemplate[] = [
  {
    id: "classic",
    name: "经典简洁",
    description: "黑白配色，简洁大方，适合大多数场景",
    primaryColor: "#1e293b",
    bgColor: "#ffffff",
    headerBg: "#f1f5f9",
    fontFamily: "var(--font-sans), sans-serif",
  },
  {
    id: "modern",
    name: "现代蓝调",
    description: "蓝色主调，现代感强，适合互联网行业",
    primaryColor: "#1e40af",
    bgColor: "#ffffff",
    headerBg: "#eff6ff",
    fontFamily: "var(--font-sans), sans-serif",
  },
  {
    id: "teal",
    name: "青蓝商务",
    description: "青蓝色系，专业大方，适合商务岗位",
    primaryColor: "#0d9488",
    bgColor: "#ffffff",
    headerBg: "#f0fdfa",
    fontFamily: "var(--font-sans), sans-serif",
  },
  {
    id: "minimal",
    name: "极致简约",
    description: "黑白灰极致简约，适合设计师和创意岗",
    primaryColor: "#374151",
    bgColor: "#fafafa",
    headerBg: "#e5e7eb",
    fontFamily: "var(--font-sans), sans-serif",
  },
  {
    id: "bold",
    name: "醒目深色",
    description: "深色主题，视觉冲击力强，让人眼前一亮",
    primaryColor: "#ffffff",
    bgColor: "#1e293b",
    headerBg: "#0f172a",
    fontFamily: "var(--font-sans), sans-serif",
  },
];
