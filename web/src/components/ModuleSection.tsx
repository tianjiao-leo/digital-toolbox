interface ModuleSectionProps {
  id: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export default function ModuleSection({
  id,
  title,
  subtitle,
  children,
}: ModuleSectionProps) {
  return (
    <section id={id} className="py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <div className="module-accent mb-3" />
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {title}
          </h2>
          <p className="mt-2 text-gray-500 text-sm sm:text-base">{subtitle}</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {children}
        </div>
      </div>
    </section>
  );
}
