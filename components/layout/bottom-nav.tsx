'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Users, MessageCircle, CreditCard, User } from '@/components/ui/icons';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/creators', label: 'Creators', icon: Users },
  { href: '/subscriptions', label: 'My Creators', icon: CreditCard },
  { href: '/messages', label: 'Messages', icon: MessageCircle },
  { href: '/profile', label: 'Profile', icon: User },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main"
      className="fixed inset-x-4 bottom-2 z-40 mx-auto h-16 max-w-md rounded-full border border-foreground/10 bg-background/70 p-[3px] shadow-lg shadow-black/10 backdrop-blur-xl backdrop-saturate-150 dark:border-foreground/15 dark:bg-zinc-900/65 dark:shadow-black/40 md:hidden">
      <div className="flex h-full">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === '/creators'
              ? pathname === '/creators' || pathname.startsWith('/creators/')
              : item.href === '/subscriptions'
                ? pathname === '/subscriptions'
                : item.href === '/profile'
                  ? pathname === '/profile' || pathname.startsWith('/profile/') || pathname === '/settings'
                  : pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] leading-[14px] text-foreground',
                isActive ? 'bg-foreground/[0.09] font-bold dark:bg-foreground/[0.14]' : 'hover:bg-foreground/5'
              )}
            >
              <Icon className="size-[23px]" aria-hidden />
              <span className="max-w-full truncate px-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
