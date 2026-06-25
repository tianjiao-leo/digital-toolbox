import ModuleSection from "@/components/ModuleSection";
import ToolCard from "@/components/ToolCard";

// ====== Module 1: AI 神器 (20 slots) ======
const AI_TOOLS = [
  { title: "AI 文案生成", desc: "输入需求，一键生成高质量文案", icon: "✍️", available: false },
  { title: "AI 图片识别", desc: "上传图片，智能识别内容与文字", icon: "🔍", available: false },
  { title: "AI 翻译助手", desc: "多语言互译，比传统翻译更自然", icon: "🌐", available: false },
  { title: "AI 代码解释", desc: "粘贴代码，AI 逐行解读逻辑", icon: "💻", available: false },
  { title: "AI 语音转文字", desc: "上传音频，自动转写为文本", icon: "🎙️", available: false },
  { title: "AI PPT 生成", desc: "输入主题，自动生成演示文稿大纲", icon: "📊", available: false },
  { title: "AI 思维导图", desc: "输入关键词，自动生成思维导图", icon: "🧠", available: false },
  { title: "AI 简历优化", desc: "AI 分析简历，给出修改建议", icon: "📄", available: false },
  { title: "AI 邮件助手", desc: "写邮件不再烦恼，AI 帮你润色", icon: "📧", available: false },
  { title: "AI 对话助手", desc: "通用 AI 对话，问答翻译写作全搞定", icon: "🤖", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
  { title: "待定工具", desc: "更多 AI 工具即将上线", icon: "🔮", available: false },
];

// ====== Module 2: 工具箱 (20 slots) ======
const TOOLBOX = [
  { title: "简历生成器", desc: "上传 doc/pdf 简历文件，在线编辑美化导出", icon: "📄", available: true, href: "/toolbox/resume-generator" },
  { title: "跨设备传输", desc: "4位编号跨设备传文本/文件，1小时自动删除", icon: "📋", available: true, href: "/toolbox/clipboard-transfer" },
  { title: "Base64 编解码", desc: "文本与 Base64 互转，支持 Unicode", icon: "🔣", available: false },
  { title: "正则测试器", desc: "写正则表达式，实时看匹配结果", icon: "🔤", available: false },
  { title: "时间戳转换", desc: "Unix 时间戳 ↔ 日期时间在线互转", icon: "🕐", available: false },
  { title: "URL 编解码", desc: "URL 编码解码，参数解析神器", icon: "🔗", available: false },
  { title: "代码 Diff 对比", desc: "左右两栏代码对比，差异高亮显示", icon: "≠", available: false },
  { title: "UUID 生成器", desc: "批量生成 UUID v1/v4，即复制用", icon: "🆔", available: false },
  { title: "字数统计", desc: "中英文混合字数、行数、段落统计", icon: "📝", available: false },
  { title: "Markdown 编辑器", desc: "实时预览，一键复制 HTML/Markdown", icon: "📋", available: false },
  { title: "二维码生成器", desc: "输入文字或链接，一键生成二维码", icon: "📱", available: false },
  { title: "文本加密解密", desc: "AES 对称加密，安全分享加密文本", icon: "🔒", available: false },
  { title: "图片压缩", desc: "调节质量与尺寸，对比压缩前后", icon: "🖼️", available: false },
  { title: "图片格式转换", desc: "PNG ↔ JPG ↔ WebP 在线互转", icon: "🔄", available: false },
  { title: "颜色取色器", desc: "屏幕取色 + HEX/RGB/HSL 格式转换", icon: "🎨", available: false },
  { title: "图片转 Base64", desc: "图片转 Base64 编码，CSS 内联用", icon: "📦", available: false },
  { title: "MD5/SHA 哈希", desc: "文本或文件计算哈希校验值", icon: "#️⃣", available: false },
  { title: "随机密码生成", desc: "自定义长度与字符集，强度可视化", icon: "🔑", available: false },
  { title: "单位换算", desc: "长度、重量、温度、存储单位互转", icon: "📏", available: false },
  { title: "日期计算器", desc: "日期差计算、N天后日期、工作日统计", icon: "📅", available: false },
];

// ====== Module 3: 探索更多 (20 slots) ======
const MODULE3 = Array.from({ length: 20 }, () => ({
  title: "待定模块",
  desc: "精彩内容即将揭晓，敬请期待",
  icon: "🎁",
  available: false,
}));

export default function Home() {
  return (
    <div>
      {/* Hero Section */}
      <section className="header-gradient">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="text-center">
            <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight">
              数字百宝箱
            </h1>
            <p className="mt-4 text-lg sm:text-xl text-white/80 max-w-2xl mx-auto">
              汇集 AI 神器与实用工具，一站式解决你的工作和生活需求
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <a
                href="#ai-tools"
                className="inline-flex items-center gap-2 rounded-full bg-white/20 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/30 transition-colors backdrop-blur-sm"
              >
                🤖 AI 神器
              </a>
              <a
                href="#toolbox"
                className="inline-flex items-center gap-2 rounded-full bg-white/20 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/30 transition-colors backdrop-blur-sm"
              >
                🧰 工具箱
              </a>
              <a
                href="#coming-soon"
                className="inline-flex items-center gap-2 rounded-full bg-white/20 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/30 transition-colors backdrop-blur-sm"
              >
                🎁 探索更多
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Module 1: AI 神器 */}
      <ModuleSection
        id="ai-tools"
        title="🤖 AI 神器"
        subtitle="精选 AI 在线工具，让 AI 成为你的得力助手"
      >
        {AI_TOOLS.map((tool, i) => (
          <ToolCard
            key={`ai-${i}`}
            title={tool.title}
            description={tool.desc}
            icon={tool.icon}
            available={tool.available}
            index={i + 1}
          />
        ))}
      </ModuleSection>

      {/* Module 2: 工具箱 */}
      <div className="bg-white/60">
        <ModuleSection
          id="toolbox"
          title="🧰 工具箱"
          subtitle="开发者必备的实用在线工具，即开即用，无需安装"
        >
          {TOOLBOX.map((tool, i) => (
            <ToolCard
              key={`tool-${i}`}
              title={tool.title}
              description={tool.desc}
              icon={tool.icon}
              available={tool.available}
              href={tool.href as string | undefined}
              index={i + 1}
            />
          ))}
        </ModuleSection>
      </div>

      {/* Module 3: 探索更多 */}
      <ModuleSection
        id="coming-soon"
        title="🎁 探索更多"
        subtitle="更多实用模块即将上线，敬请期待"
      >
        {MODULE3.map((tool, i) => (
          <ToolCard
            key={`m3-${i}`}
            title={tool.title}
            description={tool.desc}
            icon={tool.icon}
            available={tool.available}
            index={i + 1}
          />
        ))}
      </ModuleSection>
    </div>
  );
}
