'use client';

import React from 'react';
import Link from 'next/link';
import { resolveKpisPermissions } from '@/app/shared/kpis/permissions';
import { routes } from '@/config/routes';
import { usePermissions } from '@/context/PermissionsContext';
import cn from '@/utils/class-names';

export type StaffRef = { id: number; name: string | null; email?: string | null };

/**
 * The dashboard user behind a change: name and email, opening that user's page (who they are and
 * everything they did). Plain text for viewers who may not open user pages.
 */
export default function StaffLink({
  user,
  fallback = '—',
  inline = false,
}: {
  user: StaffRef | null | undefined;
  fallback?: React.ReactNode;
  inline?: boolean;
}) {
  const { permissions } = usePermissions();
  if (!user) return <>{fallback}</>;

  const name = user.name || (user.email ? '' : `#${user.id}`);
  const content = (
    <>
      {name && <span className="font-medium">{name}</span>}
      {inline && name && user.email && ' '}
      {user.email && (
        <bdi className={cn('whitespace-nowrap text-xs', !inline && 'block')}>
          {inline && name ? `(${user.email})` : user.email}
        </bdi>
      )}
    </>
  );

  if (!resolveKpisPermissions(permissions).viewUsers) return <span>{content}</span>;

  return (
    <Link
      href={routes.kpis.users(user.id)}
      className={cn('text-[#143087] hover:underline', inline ? 'inline' : 'inline-block')}
    >
      {content}
    </Link>
  );
}
