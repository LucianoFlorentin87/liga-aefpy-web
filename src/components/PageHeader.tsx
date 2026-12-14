export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="league-list-header">
      <div className="container-page py-6">
        <h1 className="league-page-title text-xl font-extrabold text-[var(--color-navy-900)] sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-[var(--color-gray-500)]">{subtitle}</p>}
      </div>
    </div>
  );
}
