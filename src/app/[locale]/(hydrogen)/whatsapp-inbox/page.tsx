'use client';

import { Suspense } from 'react';
import AdminPageShell from '@/components/ui/admin-page-shell';
import WhatsAppInbox from '@/app/shared/whatsapp/inbox';
import { WhatsAppInboxProvider } from '@/lib/whatsapp/inbox-context';
import { resolveWhatsAppInboxPermissions } from '@/app/shared/whatsapp/permissions';
import { usePermissions } from '@/context/PermissionsContext';
import { useSession } from 'next-auth/react';
import { Text } from '@/components/ui/text';
import { getToken } from '@/framework/utils/get-token';
import Spinner from '@/components/ui/spinner';
import { PiChatCenteredDotsDuotone } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';

function WhatsAppInboxPageContent() {
  const { t } = useTranslation('pages');
  const { permissions } = usePermissions();
  const pageHeader = {
    title: t('whatsapp_title'),
    description: t('whatsapp_description'),
    breadcrumb: [
      { href: '/', name: t('home') },
      { name: t('whatsapp_breadcrumb') },
    ],
  };
  const { data: session, status } = useSession();
  const effectivePermissions =
    (session?.user as { permissions?: string[] })?.permissions ?? permissions;
  const inboxPermissions = resolveWhatsAppInboxPermissions(effectivePermissions);
  const token = typeof window !== 'undefined' ? getToken() : null;
  const apiEnabled = status === 'authenticated' && !!token;

  return (
    <WhatsAppInboxProvider
      apiEnabled={apiEnabled}
      hasManagePermission={inboxPermissions.manage}
    >
      <AdminPageShell
        title={pageHeader.title}
        description={pageHeader.description}
        icon={<PiChatCenteredDotsDuotone />}
        breadcrumb={pageHeader.breadcrumb}
        maxWidth="full"
      >
        {!inboxPermissions.manage && (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <Text className="font-medium text-amber-900">
              Missing permission: whatsapp.manage
            </Text>
            <Text className="mt-1 text-sm text-amber-800">
              Ask an administrator to assign{' '}
              <code className="text-xs">whatsapp.manage</code> to your role. API
              calls may return 403 until then.
            </Text>
          </div>
        )}

        {!apiEnabled && status !== 'loading' && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 p-4">
            <Text className="font-medium text-red-900">Not signed in</Text>
            <Text className="mt-1 text-sm text-red-800">
              Log in so the <code className="text-xs">auth_token</code> cookie is
              set before using the inbox.
            </Text>
          </div>
        )}

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <WhatsAppInbox />
        </div>
      </AdminPageShell>
    </WhatsAppInboxProvider>
  );
}

export default function WhatsAppInboxPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center gap-2 p-8">
          <Spinner />
          <Text>Loading WhatsApp inbox…</Text>
        </div>
      }
    >
      <WhatsAppInboxPageContent />
    </Suspense>
  );
}
