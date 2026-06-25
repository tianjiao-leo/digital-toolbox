import Link from "next/link";

const NAV_ITEMS = [
  { label: "AI 神器", href: "/#ai-tools" },
  { label: "工具箱", href: "/#toolbox" },
  { label: "探索更多", href: "/#coming-soon" },
];

export default function Header() {
  return (
    <header className="header-gradient sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 group">
            <span className="text-2xl">🧰</span>
            <span className="text-xl font-bold text-white tracking-tight">
              数字百宝箱
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="px-4 py-2 text-white/90 hover:text-white hover:bg-white/10 rounded-lg transition-colors text-sm font-medium"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </header>
  );
}
