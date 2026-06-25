import Link from "next/link";

interface ToolCardProps {
  title: string;
  description: string;
  icon: string;
  href?: string;
  available?: boolean;
  index: number;
}

export default function ToolCard({
  title,
  description,
  icon,
  href,
  available = false,
  index,
}: ToolCardProps) {
  const content = (
    <div
      className={`tool-card relative bg-white rounded-xl border border-gray-100 p-5 h-full flex flex-col gap-3 ${
        available
          ? "cursor-pointer hover:border-teal-300 hover:shadow-lg"
          : "opacity-60 cursor-default"
      }`}
    >
      <div className="flex items-start justify-between">
        <span className="text-3xl">{icon}</span>
        {available ? (
          <span className="inline-flex items-center rounded-full bg-teal-50 px-2 py-1 text-xs font-medium text-teal-700 ring-1 ring-inset ring-teal-600/20">
            可用
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-gray-50 px-2 py-1 text-xs font-medium text-gray-500 ring-1 ring-inset ring-gray-500/20">
            即将上线
          </span>
        )}
      </div>
      <div>
        <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
        <p className="mt-1 text-xs text-gray-500 line-clamp-2">
          {description}
        </p>
      </div>
      <div className="mt-auto text-xs text-gray-400 font-mono">
        #{String(index).padStart(2, "0")}
      </div>
    </div>
  );

  if (available && href) {
    return <Link href={href}>{content}</Link>;
  }
  return content;
}
