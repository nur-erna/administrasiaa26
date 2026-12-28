import React, { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import type { SemesterConfig, UserSession } from '../types';
import { getInitials } from '../utils/curriculum';
import { BrandMark } from './BrandMark';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface AppShellProps {
  session: UserSession;
  config: SemesterConfig;
  navItems: NavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  breadcrumbTitle: string;
  topBarAction?: React.ReactNode;
  onLogout: () => void;
  onSwitchPreviewRole?: () => void;
  children: React.ReactNode;
}

export function AppShell({
  session,
  config,
  navItems,
  activeNav,
  onSelectNav,
  breadcrumbTitle,
  topBarAction,
  onLogout,
  onSwitchPreviewRole,
  children,
}: AppShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (id: string) => {
    onSelectNav(id);
    setMobileMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[#DCE2DE] px-5">
          <BrandMark />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup menu navigasi"
            className="rounded-lg p-1.5 text-[#495952] hover:bg-[#EEF2F0] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pt-5 pb-3 text-xs text-[#66756F]">
          <span className="font-data text-[#14231D]">{config.academicYear}</span>
          <span className="mx-1.5" aria-hidden="true">
            ·
          </span>
          <span>Semester {config.semester}</span>
        </div>

        <nav aria-label="Navigasi utama" className="space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeNav;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? 'bg-[#E9F2EE] font-semibold text-[#0E5A3E]'
                    : 'font-medium text-[#495952] hover:bg-[#F3F6F4] hover:text-[#14231D]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#0E5A3E]' : 'text-[#66756F]'}`}
                  />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                  <span className="font-data ml-2 text-xs font-medium text-[#8A6319]">
                    {item.badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#DCE2DE] p-4">
        {session.mode === 'preview' && onSwitchPreviewRole && (
          <button
            type="button"
            onClick={onSwitchPreviewRole}
            className="mb-3 w-full rounded-lg border border-[#DCE2DE] bg-[#F6F8F7] px-3 py-2 text-xs font-medium text-[#14231D] transition-colors hover:bg-[#E9F2EE] hover:text-[#0E5A3E]"
          >
            {session.role === 'admin'
              ? 'Lihat sebagai Portal Guru'
              : 'Lihat sebagai Admin Kurikulum'}
          </button>
        )}

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#DCE2DE] bg-[#EEF2F0] text-xs font-semibold text-[#0E5A3E]">
            {getInitials(session.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-[#14231D]">{session.fullName}</div>
            <div className="truncate text-xs text-[#66756F]">
              {session.role === 'admin'
                ? session.adminRole === 'koordinator'
                  ? 'Koordinator Kurikulum'
                  : 'Staf Kurikulum'
                : session.nig || 'Guru'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#DCE2DE] px-3 py-2 text-xs font-medium text-[#495952] transition-colors hover:border-[#C4CEC8] hover:bg-[#F6F8F7] hover:text-[#14231D]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Keluar
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F6F8F7]">
      {/* Sidebar Desktop */}
      <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 border-r border-[#DCE2DE] lg:block">
        {sidebarContent}
      </aside>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Tutup lapisan navigasi"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute inset-0 bg-[#14231D]/40"
          />
          <div className="relative h-full w-[272px] max-w-[85vw] border-r border-[#DCE2DE] bg-white">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Kolom Utama */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#DCE2DE] bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="rounded-lg p-2 text-[#495952] hover:bg-[#EEF2F0] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-[#66756F] sm:inline whitespace-nowrap">
                {session.role === 'admin' ? 'Admin Kurikulum' : 'Portal Guru'}
              </span>
              <span className="hidden text-[#C4CEC8] sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-[#14231D]">{breadcrumbTitle}</span>
              {session.mode === 'preview' && (
                <span className="hidden text-xs font-medium text-[#8A6319] md:inline whitespace-nowrap">
                  · Mode Pratinjau Lokal
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">{topBarAction}</div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
