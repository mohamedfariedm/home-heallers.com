'use client';

import { useMemo, useState } from 'react';
import { PiXBold } from 'react-icons/pi';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Title, Text } from '@/components/ui/text';
import { Badge } from '@/components/ui/badge';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { useCreateCenter, useUpdateCenter } from '@/framework/centers';
import Spinner from '@/components/ui/spinner';
import { Tabs, TabList, Tab, TabPanels, TabPanel } from '@/components/ui/tabs';
import {
  centerFormSchema,
  type CenterFormInput,
} from '@/utils/validators/center-form.schema';
import { buildCenterRequestBody } from '@/utils/b2b/center-request-body';
import { crFieldLabel } from '@/utils/b2b/validators';
import CenterPriceList from './center-price-list';
import CenterAccount from './center-account';
import { usePermissions } from '@/context/PermissionsContext';
import { useTranslation } from 'react-i18next';

const ENTITY_TYPES = [
  { value: 'medical_center', label: 'Medical center' },
  { value: 'charity', label: 'Charity' },
  { value: 'insurance', label: 'Insurance' },
  { value: 'partner', label: 'Partner' },
] as const;

const PRICE_LIST_TAB = 1;

export default function CenterForm({
  initValues: initialCenter,
}: {
  initValues?: any;
}) {
  // After a create, the form stays open on the new center so prices can be added.
  const [createdCenter, setCreatedCenter] = useState<any>(null);
  const initValues = initialCenter ?? createdCenter;
  const { t } = useTranslation('common');
  const { closeModal } = useModal();
  const { permissions } = usePermissions();
  const { mutateAsync: createCenter, isPending: isCreating } = useCreateCenter({
    closeOnSuccess: false,
  });
  const { mutateAsync: updateCenter, isPending: isUpdating } =
    useUpdateCenter();
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  const isEdit = !!initValues?.id;
  const canViewAccount =
    !!permissions?.includes('b2b.statements.view') ||
    !!permissions?.includes('b2b.payments.record');
  const codeLocked = !!initValues?.has_b2b_reservations;
  const isB2bReady = !!initValues?.is_b2b_ready;
  const missingFields: string[] = Array.isArray(initValues?.b2b_missing_fields)
    ? initValues.b2b_missing_fields
    : [];

  const defaultValues = useMemo<CenterFormInput>(
    () => ({
      name: {
        en: initValues?.name?.en || '',
        ar: initValues?.name?.ar || '',
      },
      phone: initValues?.phone || '',
      email: initValues?.email || '',
      status: initValues?.status || 'active',
      code: initValues?.code || '',
      entity_type: initValues?.entity_type || '',
      legal_name: initValues?.legal_name || '',
      vat_number: initValues?.vat_number || '',
      cr_number: initValues?.cr_number || '',
      building_number: initValues?.building_number || '',
      street: initValues?.street || '',
      district: initValues?.district || '',
      city: initValues?.city || '',
      postal_code: initValues?.postal_code || '',
      additional_number: initValues?.additional_number || '',
      short_address: initValues?.short_address || '',
      payment_terms_days: initValues?.payment_terms_days ?? 30,
      invoice_grouping: initValues?.invoice_grouping || 'consolidated',
      billing_email: initValues?.billing_email || '',
      finance_contact_name: initValues?.finance_contact_name || '',
      finance_contact_mobile: initValues?.finance_contact_mobile || '',
    }),
    [initValues]
  );

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm<CenterFormInput>({
    resolver: zodResolver(centerFormSchema),
    defaultValues,
  });

  const entityType = watch('entity_type') as string;
  const crLabel = crFieldLabel(
    entityType === 'charity' ? 'charity' : (entityType as any) || null
  );

  const onSubmit: SubmitHandler<CenterFormInput> = async (data) => {
    const requestBody = buildCenterRequestBody(data, {
      isUpdate: isEdit,
      hasB2bReservations: codeLocked,
    });
    setLoading(true);
    try {
      if (initValues) {
        await updateCenter({ id: initValues.id, ...requestBody });
      } else {
        const created = await createCenter(requestBody);
        if (created?.id) {
          setCreatedCenter(created);
          setActiveTab(PRICE_LIST_TAB);
        } else {
          closeModal();
        }
      }
    } catch (err: any) {
      const serverErrors = err?.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        Object.entries(serverErrors).forEach(([field, msgs]) => {
          const message = Array.isArray(msgs) ? msgs[0] : msgs;
          if (message) {
            setError(field as any, {
              type: 'server',
              message: String(message),
            });
          }
        });
      }
      if (err?.response?.data?.code === 'center_code_immutable') {
        setError('code', {
          type: 'server',
          message: err?.response?.data?.message || 'Code cannot be changed',
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const detailsForm = (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="space-y-5 px-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label={`${t('name_en', 'Name (English)')} *`}
            placeholder="Enter center name in English"
            {...register('name.en')}
            error={errors.name?.en?.message}
          />
          <Input
            label={`${t('name_ar', 'Name (Arabic)')} *`}
            placeholder="أدخل اسم المركز بالعربية"
            dir="rtl"
            {...register('name.ar')}
            error={errors.name?.ar?.message}
          />
          <Input
            label={t('phone', 'Phone')}
            placeholder="+966501234567"
            {...register('phone')}
            error={errors.phone?.message}
          />
          <Input
            label={t('email', 'Email')}
            type="email"
            placeholder="info@center.com"
            {...register('email')}
            error={errors.email?.message}
          />
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t('status', 'Status')}
            </label>
            <select
              {...register('status')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700">
              {t('entity_type', 'Entity type')}
            </label>
            <select
              {...register('entity_type')}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">—</option>
              {ENTITY_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <Input
            label={t('code', 'Code')}
            placeholder="CTR01"
            disabled={codeLocked}
            {...register('code')}
            error={errors.code?.message}
          />
          <Input
            label={t('legal_name', 'Legal name')}
            {...register('legal_name')}
            error={errors.legal_name?.message}
          />
          <Input
            label={t('vat_number', 'VAT number')}
            placeholder="3XXXXXXXXXXXX3"
            {...register('vat_number')}
            error={errors.vat_number?.message}
          />
          <Input
            label={crLabel}
            {...register('cr_number')}
            error={errors.cr_number?.message}
          />
        </div>

        <div>
          <Title as="h6" className="mb-3 text-sm font-semibold">
            {t('national_address', 'National address')}
          </Title>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label={t('building_number', 'Building number')}
              placeholder="1234"
              {...register('building_number')}
              error={errors.building_number?.message}
            />
            <Input
              label={t('street', 'Street')}
              {...register('street')}
              error={errors.street?.message}
            />
            <Input
              label={t('district', 'District')}
              {...register('district')}
              error={errors.district?.message}
            />
            <Input
              label={t('city', 'City')}
              {...register('city')}
              error={errors.city?.message}
            />
            <Input
              label={t('postal_code', 'Postal code')}
              placeholder="12345"
              {...register('postal_code')}
              error={errors.postal_code?.message}
            />
            <Input
              label={t('additional_number', 'Additional number')}
              placeholder="1234"
              {...register('additional_number')}
              error={errors.additional_number?.message}
            />
            <Input
              label={t('short_address', 'Short address')}
              placeholder="RRRD2929"
              {...register('short_address')}
              error={errors.short_address?.message}
            />
          </div>
        </div>

        <div>
          <Title as="h6" className="mb-3 text-sm font-semibold">
            {t('billing', 'Billing')}
          </Title>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Input
              label={t('payment_terms_days', 'Payment terms (days)')}
              type="number"
              min={0}
              {...register('payment_terms_days')}
              error={errors.payment_terms_days?.message}
            />
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                {t('invoice_grouping', 'Invoice grouping')}
              </label>
              <select
                {...register('invoice_grouping')}
                className="w-full rounded-lg border border-gray-300 px-3 py-2"
              >
                <option value="consolidated">Consolidated</option>
                <option value="per_patient">Per patient</option>
              </select>
            </div>
            <Input
              label={t('billing_email', 'Billing email')}
              type="email"
              {...register('billing_email')}
              error={errors.billing_email?.message}
            />
            <Input
              label={t('finance_contact_name', 'Finance contact name')}
              {...register('finance_contact_name')}
              error={errors.finance_contact_name?.message}
            />
            <Input
              label={t('finance_contact_mobile', 'Finance contact mobile')}
              {...register('finance_contact_mobile')}
              error={errors.finance_contact_mobile?.message}
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 px-6 py-4">
        <Button
          type="button"
          variant="outline"
          onClick={closeModal}
          disabled={isCreating || isUpdating}
        >
          {t('cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={isCreating || isUpdating || loading}>
          {isCreating || isUpdating || loading ? (
            <>
              <Spinner size="sm" className="me-2" />
              {initValues
                ? t('updating', 'Updating...')
                : t('creating', 'Creating...')}
            </>
          ) : initValues ? (
            t('update_center', 'Update Center')
          ) : (
            t('create_center', 'Create Center')
          )}
        </Button>
      </div>
    </form>
  );

  const saveFirstNotice = (
    <div className="space-y-3 px-6 py-10 text-center">
      <Text className="text-gray-600">
        {t(
          'center_save_details_first',
          'Save the center details first, then you can use this tab.'
        )}
      </Text>
      <Button type="button" variant="outline" onClick={() => setActiveTab(0)}>
        {t('center_back_to_details', 'Back to details')}
      </Button>
    </div>
  );

  const centerDisplayName =
    initValues?.name?.en ||
    initValues?.name?.ar ||
    initValues?.legal_name ||
    initValues?.code ||
    undefined;

  return (
    <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto">
      <div className="flex items-center justify-between px-6 py-4">
        <div className="flex items-center gap-3">
          <Title as="h4" className="text-xl">
            {initValues
              ? t('edit_center', 'Edit Center')
              : t('create_center', 'Create Center')}
          </Title>
          {isEdit ? (
            <Badge
              color={isB2bReady ? 'success' : 'warning'}
              renderAsDot
              className="ms-1"
            >
              <span className="ms-2 font-medium">
                {isB2bReady
                  ? t('b2b_ready', 'B2B ready')
                  : t('b2b_not_ready', 'B2B not ready')}
              </span>
            </Badge>
          ) : null}
        </div>
        <Button variant="text" onClick={closeModal} className="h-auto p-1">
          <PiXBold className="h-5 w-5" />
        </Button>
      </div>

      {isEdit && !isB2bReady && missingFields.length > 0 ? (
        <div className="mx-6 mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <Text className="font-medium">
            {t('b2b_missing_fields', 'Missing for B2B')}:
          </Text>{' '}
          {missingFields.join(', ')}
        </div>
      ) : null}

      <Tabs selectedIndex={activeTab} onChange={setActiveTab}>
        <TabList className="mx-6 mb-2 flex gap-4 border-b border-gray-200">
          <Tab className="px-1 py-2 text-sm font-medium outline-none data-[selected]:border-b-2 data-[selected]:border-gray-900">
            {t('center_details', 'Details')}
          </Tab>
          <Tab className="px-1 py-2 text-sm font-medium outline-none data-[selected]:border-b-2 data-[selected]:border-gray-900">
            {t('center_price_list', 'Price list')}
          </Tab>
          {canViewAccount ? (
            <Tab className="px-1 py-2 text-sm font-medium outline-none data-[selected]:border-b-2 data-[selected]:border-gray-900">
              {t('center_account', 'Account')}
            </Tab>
          ) : null}
        </TabList>
        <TabPanels>
          <TabPanel unmount={false}>{detailsForm}</TabPanel>
          <TabPanel>
            {isEdit ? (
              <CenterPriceList centerId={Number(initValues.id)} />
            ) : (
              saveFirstNotice
            )}
          </TabPanel>
          {canViewAccount ? (
            <TabPanel>
              {isEdit ? (
                <CenterAccount
                  centerId={Number(initValues.id)}
                  centerName={centerDisplayName}
                />
              ) : (
                saveFirstNotice
              )}
            </TabPanel>
          ) : null}
        </TabPanels>
      </Tabs>
    </div>
  );
}
