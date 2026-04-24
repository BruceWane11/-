import { NavLink } from 'react-router-dom';
import type { SVGProps } from 'react';

const tabs = [
  { path: '/', label: '首页', icon: HomeIcon },
  { path: '/learn', label: '学习', icon: BookIcon },
  { path: '/review', label: '复习', icon: RefreshIcon },
  { path: '/dashboard', label: '统计', icon: ChartIcon },
  { path: '/library', label: '词库', icon: ListIcon },
];

function HomeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M9 21v-6h6v6" />
    </svg>
  );
}

function BookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
      <path d="M8 6h8" />
      <path d="M8 10h8" />
    </svg>
  );
}

function RefreshIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M20 12a8 8 0 0 1-8 8 8 8 0 0 1-7.7-6" />
      <path d="M4 12a8 8 0 0 1 8-8 8 8 0 0 1 7.7 6" />
      <path d="M20 7v5h-5" />
      <path d="M4 17v-5h5" />
    </svg>
  );
}

function ChartIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M4 19V5" />
      <path d="M4 19h16" />
      <path d="M8 17v-6" />
      <path d="M12 17V7" />
      <path d="M16 17v-9" />
    </svg>
  );
}

function ListIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" {...props}>
      <path d="M8 6h13" />
      <path d="M8 12h13" />
      <path d="M8 18h13" />
      <path d="M3 6h.01" />
      <path d="M3 12h.01" />
      <path d="M3 18h.01" />
    </svg>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1">
        <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8 pt-5 pb-24">
          <div className="animate-fade-in">{children}</div>
        </div>
      </main>

      <nav
        className="fixed bottom-0 left-0 right-0 z-20 border-t border-black/10 bg-white/70 backdrop-blur-xl"
        aria-label="主导航"
      >
        <div className="mx-auto w-full max-w-4xl px-2 pt-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)]">
          <div className="grid grid-cols-5 gap-1 rounded-2xl border border-black/10 bg-white/60 shadow-[0_-14px_40px_rgba(0,0,0,0.10)]">
            {tabs.map((tab) => (
              <NavLink
                key={tab.path}
                to={tab.path}
                end={tab.path === '/'}
                className={({ isActive }) =>
                  `group flex flex-col items-center justify-center gap-1 rounded-xl py-2.5 text-[11px] transition-all ${
                    isActive
                      ? 'text-dark-text bg-black/5'
                      : 'text-dark-muted hover:text-dark-secondary hover:bg-black/4'
                  }`
                }
              >
                <tab.icon className="h-5 w-5 opacity-90 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                <span className="leading-none">{tab.label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      </nav>
    </div>
  );
}
