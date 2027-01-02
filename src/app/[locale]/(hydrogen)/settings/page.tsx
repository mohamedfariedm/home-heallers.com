'use client';

import SettingsForm from '@/components/SettingsForm';
import Spinner from '@/components/ui/spinner';
import AdminPageShell from '@/components/ui/admin-page-shell';
import { useSettings, useUpdateSettings } from '@/framework/site-settings';
import { Settings } from '@/types/settings';
import { PiGearDuotone } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';

export default function SettingsPage() {
  const { t } = useTranslation('pages');
  const { data, isLoading } = useSettings();
  const { mutate: update, isPending } = useUpdateSettings();

  const handleSave = async (settings: Settings) => {
    update({ id: data?.data?.[0]?.id, setting: settings });
  };

  return (
    <AdminPageShell
      title={t('settings_title')}
      description={t('settings_description')}
      icon={<PiGearDuotone />}
      status={
        isPending ? (
          <div className="flex items-center gap-2 text-sm text-[#143087]">
            <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-[#143087]" />
            {t('settings_saving')}
          </div>
        ) : null
      }
    >
      {isLoading ? (
        <div className="flex items-center justify-center py-32">
          <Spinner size="lg" />
        </div>
      ) : (
        <SettingsForm
          onSave={handleSave}
          initialSettings={data?.data[0].setting}
          embedded
        />
      )}
    </AdminPageShell>
  );
}
