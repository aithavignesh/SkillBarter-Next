import type { ReactNode } from "react";
import { ChevronRight, Search } from "lucide-react";

type AppPageShellProps = {
  title: string;
  eyebrow?: string;
  description?: string;
  icon?: ReactNode;
  actions?: ReactNode;
  search?: { value: string; onChange: (value: string) => void; placeholder?: string };
  children: ReactNode;
};

export function AppPageShell({
  title,
  eyebrow,
  description,
  icon,
  actions,
  search,
  children,
}: AppPageShellProps) {
  return (
    <main className="sb-page-shell">
      <div className="sb-page-shell__inner">
        <nav aria-label="Breadcrumb">
          <ol className="sb-page-shell__breadcrumb">
            <li>Workspace</li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li aria-current="page" className="sb-page-shell__breadcrumb-current">
              {title}
            </li>
          </ol>
        </nav>
        <header className="sb-page-heading">
          <div className="min-w-0">
            {eyebrow && (
              <div className="sb-page-heading__eyebrow">
                {icon}
                <span>{eyebrow}</span>
              </div>
            )}
            <h1 className="sb-page-heading__title">{title}</h1>
            {description && <p className="sb-page-heading__description">{description}</p>}
          </div>
          {(search || actions) && (
            <div className="flex flex-wrap items-center gap-2">
              {search && (
                <label className="relative block w-full min-w-0 sm:w-[280px]">
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search.value}
                    onChange={(e) => search.onChange(e.target.value)}
                    placeholder={search.placeholder || "Search"}
                    aria-label={search.placeholder || `Search ${title}`}
                    className="sb-control h-10 w-full pl-9 pr-3 text-xs"
                  />
                </label>
              )}
              {actions}
            </div>
          )}
        </header>
        <div className="pt-6">{children}</div>
      </div>
    </main>
  );
}
