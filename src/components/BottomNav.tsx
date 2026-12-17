'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Dumbbell, History, Library, User, Utensils } from 'lucide-react';
import { msg, t } from '@/lib/i18n';

const NAV_ITEMS = [
  { href: '/', label: msg('Antrenman'), icon: Dumbbell },
  { href: '/nutrition', label: msg('Beslenme'), icon: Utensils },
  { href: '/history', label: msg('Geçmiş'), icon: History },
  { href: '/exercises', label: msg('Hareketler'), icon: Library },
  { href: '/profile', label: msg('Profil'), icon: User },
];

export function BottomNav() {
  const pathname = usePathname();

  if (pathname?.startsWith('/workout')) {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-line bg-nav backdrop-blur-md pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-lg items-center justify-around px-1.5 py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/'
              ? pathname === '/' || pathname?.startsWith('/routines')
              : pathname?.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-accent-text' : 'text-muted hover:text-fg'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.4 : 1.9} />
              <span className="truncate">{t(item.label)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
