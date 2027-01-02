'use client';

import dynamic from 'next/dynamic';
import cn from '@/utils/class-names';
import CogSolidIcon from '@/components/icons/cog-solid';
import { ActionIcon } from '@/components/ui/action-icon';
import { DrawerHeader } from '@/components/settings/settings-drawer';
import { usePresets } from '@/config/color-presets';
import { useApplyColorPreset, useColorPresets } from '@/hooks/use-theme-color';
import { useDrawer } from '@/app/shared/drawer-views/use-drawer';
import { useTranslation } from 'react-i18next';
const SettingsDrawer = dynamic(
  () => import('@/components/settings/settings-drawer'),
  {
    ssr: false,
  }
);

export default function SettingsButton({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const { t } = useTranslation('forms');
  const COLOR_PRESETS = usePresets();
  const { openDrawer, closeDrawer } = useDrawer();
  const { colorPresets } = useColorPresets();

  // to apply color preset value in css variable
  useApplyColorPreset<any>(colorPresets ?? COLOR_PRESETS[0].colors);

  return (
    <ActionIcon
      aria-label={t('settings')}
      variant="text"
      className={cn(
        'relative h-[34px] w-[34px] shadow backdrop-blur-md hover:bg-blue-50 hover:text-[#143087] dark:bg-gray-100 md:h-9 md:w-9',
        className
      )}
      onClick={() =>
        openDrawer({
          view: (
            <>
              <DrawerHeader onClose={closeDrawer} />
              <SettingsDrawer onClose={closeDrawer} />
            </>
          ),
          placement:
            typeof document !== 'undefined' &&
            ((document.documentElement.getAttribute('lang') || '')
              .toLowerCase()
              .startsWith('ar') ||
              document.documentElement.getAttribute('dir') === 'rtl')
              ? 'left'
              : 'right',
          customSize: '420px',
        })
      }
    >
      {children ? (
        children
      ) : (
        <CogSolidIcon
          strokeWidth={1.8}
          className="h-[22px] w-auto animate-spin-slow"
        />
      )}
    </ActionIcon>
  );
}
