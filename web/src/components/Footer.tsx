export default function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-400">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-lg">🧰</span>
            <span className="text-sm font-medium text-gray-300">
              数字百宝箱 - 你的在线工具箱
            </span>
          </div>
          <p className="text-xs">
            © {new Date().getFullYear()} 数字百宝箱. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
