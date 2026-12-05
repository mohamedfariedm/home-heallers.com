/**
 * Excel export is a plain permission (not a role name).
 * `*_export` gates the export button; `*_export_unmasked_mobile` is an add-on
 * that only affects the generated file (mobiles are masked without it).
 */
export type ExportModule =
  | 'clients'
  | 'doctors'
  | 'reservations'
  | 'customer_supports';

export const EXPORT_PERMISSIONS: Record<
  ExportModule,
  { export: string; unmaskedMobile?: string }
> = {
  clients: { export: 'clients_export' },
  doctors: { export: 'doctors_export' },
  reservations: {
    export: 'reservations_export',
    unmaskedMobile: 'reservations_export_unmasked_mobile',
  },
  customer_supports: {
    export: 'customer_supports_export',
    unmaskedMobile: 'customer_supports_export_unmasked_mobile',
  },
};

export const MASKED_MOBILE_HINT = 'Mobile numbers will be masked';

export interface ExportAccess {
  canExport: boolean;
  /** Set when the user can export but will get masked mobile numbers. */
  hint?: string;
}

export function resolveExportAccess(
  userPermissions: string[] = [],
  module: ExportModule
): ExportAccess {
  const keys = EXPORT_PERMISSIONS[module];
  const canExport = userPermissions.includes(keys.export);
  const masked =
    canExport &&
    !!keys.unmaskedMobile &&
    !userPermissions.includes(keys.unmaskedMobile);

  return { canExport, hint: masked ? MASKED_MOBILE_HINT : undefined };
}
