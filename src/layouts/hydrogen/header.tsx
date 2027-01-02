'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { NotificationBellButton } from '@/layouts/notification-dropdown';
import HamburgerButton from '@/layouts/hamburger-button';
import SearchWidget from '@/components/search/search';
import ProfileMenu from '@/layouts/profile-menu';
import Sidebar from '@/layouts/hydrogen/sidebar';
import cn from '@/utils/class-names';
import Logo from '@/components/logo';
import { useIsMounted } from '@/hooks/use-is-mounted';
import { useWindowScroll } from '@/hooks/use-window-scroll';
import SettingsButton from '@/components/settings/settings-button';
import LanguageChanger from '@/components/LanguageChanger';
import { useUiString } from '@/hooks/use-ui-string';
import SupportChatButton from '@/layouts/support-chat-button';

function HeaderMenuRight() {
  return (
    <div className="ms-auto flex shrink-0 items-center gap-2 text-gray-700 xs:gap-3 xl:gap-4">
      <LanguageChanger />
      <SupportChatButton />
      <NotificationBellButton />
      <SettingsButton />
      <ProfileMenu />
    </div>
  );
}

export default function Header() {
  const ui = useUiString();
  const isMounted = useIsMounted();
  const windowScroll = useWindowScroll();
  return (
    <header
      className={cn(
        'sticky top-0 z-50 flex items-center bg-white/85 px-4 py-3.5 backdrop-blur-xl md:px-5 lg:px-6 2xl:py-4 3xl:px-8 4xl:px-10',
        ((isMounted && windowScroll.y) as number) > 2
          ? 'border-b border-gray-100 shadow-sm shadow-blue-900/5'
          : 'border-b border-transparent'
      )}
    >
      <div className="flex w-full max-w-2xl items-center">
        <HamburgerButton
          view={
            <Suspense fallback={null}>
              <Sidebar className="static w-full 2xl:w-full" />
            </Suspense>
          }
        />
        <Link
          href={'/'}
          aria-label={ui('Site Logo')}
          className="me-4 w-9 shrink-0 lg:me-5 xl:hidden"
        >
          <Logo iconOnly={true} />
        </Link>
        <SearchWidget />
      </div>
      <HeaderMenuRight />
    </header>
  );
}
