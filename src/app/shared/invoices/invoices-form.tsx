'use client';

import { useState, useEffect, type ChangeEvent } from 'react';
import {
  type FieldErrors,
  type SubmitHandler,
  useForm,
  FormProvider,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Trash2,
  Edit,
  Plus,
  Save,
  X,
  FileText,
} from 'lucide-react';
import { ActionIcon } from 'rizzui';
import {
  PiXBold,
  PiReceipt,
  PiListBullets,
  PiCalculator,
} from 'react-icons/pi';
import Spinner from '@/components/ui/spinner';
import FormGroup from '@/components/form-group';
import {
  ModalFormTabs,
  ModalFormTabPanel,
  ModalFormTabPanelCard,
  ModalFormTabsFooter,
  useTabStepGate,
  modalFormTabsClassName,
  type ModalFormTabItem,
} from '@/components/ui/modal-form-tabs';
import { useModal } from '../modal-views/use-modal';
import { useCreateInvoices, useUpdateInvoices, useDeleteInvoiceDetail } from '@/framework/invoices';
import { usePatients } from '@/framework/patients';
import { useDoctors } from '@/framework/doctors';
import { useCategories } from '@/framework/categories';
import { resolveCategoryLabel } from '@/utils/invoice-category';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import { UiString } from '@/components/ui/ui-string';

// -------------------- Zod Schemas --------------------
const InvoiceDetailSchema = z.object({
  id: z.union([z.string(), z.number(), z.null()]).optional(),
  customer_name: z.string().min(1, 'Customer name is required'),
  category_id: z.coerce.number().min(1, 'Category selection is required'),
  category_name: z.string().min(1, 'Category name is required'),
  session_price: z.coerce.number().min(0, 'Session price must be non-negative'),
  session_count: z.coerce.number().min(1, 'Session count must be at least 1'),
  doctor_id: z.coerce.number().min(1, 'Doctor selection is required'),
  national_id: z.union([z.string(), z.number(), z.null()]).optional(),
  tax_percentage: z
    .enum(['0%', '15%', '20%', 'معافاه', 'صفریة'])
    .default('15%'),
});

const InvoiceFormSchema = z.object({
  invoice_number: z.string().min(1, 'Invoice number is required'),
  invoice_date: z.string().min(1, 'Invoice date is required'),
  discount: z.coerce.number().min(0, 'Discount must be non-negative'),
  payment_discount: z.coerce.number().min(0, 'Payment discount must be non-negative'),
  total_before_tax: z.coerce
    .number()
    .min(0, 'Total before tax must be non-negative'),
  tax_total: z.coerce.number().min(0, 'Tax total must be non-negative'),
  grand_total: z.coerce.number().min(0, 'Grand total must be non-negative'),
  balance_due: z.coerce.number().min(0, 'Balance due must be non-negative'),
  status: z
    .enum(['قيد الانتظار', 'موافق عليه', 'ملغاة'])
    .default('قيد الانتظار'),
  is_paid: z.boolean().default(false),
  notes: z.string().optional(),
  details: z
    .array(InvoiceDetailSchema)
    .min(1, 'At least one invoice detail is required'),
});

type InvoiceFormInput = z.infer<typeof InvoiceFormSchema>;

// -------------------- Types --------------------
interface InvoiceDetail {
  id?: string | number | null;
  customer_name: string;
  category_id: number | string;
  category_name: string;
  session_price: number | string;
  session_count: number | string;
  doctor_id: number | string;
  national_id?: string | number | null;
  tax_percentage?: string;
}

interface Invoice {
  id?: string | number;
  invoice_number: string;
  invoice_date: string;
  discount: number | string;
  payment_discount?: number | string;
  total_before_tax: number | string;
  tax_total: number | string;
  grand_total: number | string;
  balance_due: number | string;
  status: string;
  is_paid?: boolean;
  notes?: string;
  details: InvoiceDetail[];
}

// -------------------- Tabs --------------------
type InvoiceTabId = 'header' | 'details' | 'totals';

const INVOICE_TABS: {
  id: InvoiceTabId;
  label: string;
  icon: typeof PiReceipt;
}[] = [
  { id: 'header', label: 'Header', icon: PiReceipt },
  { id: 'details', label: 'Line items', icon: PiListBullets },
  { id: 'totals', label: 'Totals', icon: PiCalculator },
];

const HEADER_ERROR_KEYS = ['invoice_number', 'invoice_date', 'status'];
const DETAILS_ERROR_KEYS = ['details'];
const TOTALS_ERROR_KEYS = [
  'discount',
  'payment_discount',
  'total_before_tax',
  'tax_total',
  'grand_total',
  'balance_due',
  'is_paid',
  'notes',
];

function invoiceTabHasErrors(
  tabId: InvoiceTabId,
  errors: FieldErrors<InvoiceFormInput> | Record<string, unknown>
): boolean {
  const has = (keys: string[]) =>
    keys.some((key) => Boolean((errors as Record<string, unknown>)?.[key]));

  switch (tabId) {
    case 'header':
      return has(HEADER_ERROR_KEYS);
    case 'details':
      return has(DETAILS_ERROR_KEYS);
    case 'totals':
      return has(TOTALS_ERROR_KEYS);
    default:
      return false;
  }
}

// -------------------- Helpers --------------------
const taxRateFrom = (v: unknown): number => {
  if (v == null) return 0.15;
  const s = String(v).trim();
  // Handle both Arabic variations: "معافاه" and "معافاة"
  if (['معافاه', 'معافاة', 'صفریة', 'صفرية'].includes(s)) return 0;
  if (s.endsWith('%')) {
    const n = Number(s.replace('%', '').trim());
    return isNaN(n) ? 0 : n / 100;
  }
  const n = Number(s);
  if (!isNaN(n)) return n > 1 ? n / 100 : n;
  return 0;
};

type TaxPercentage = '0%' | '15%' | '20%' | 'معافاه' | 'صفریة';

// Normalize any backend tax percentage value into one of the allowed enum values
const normalizeTaxPercentage = (v: unknown): TaxPercentage => {
  if (v == null) return '15%';
  const s = String(v).trim();

  // Handle both Arabic variations: "معافاه" and "معافاة" - normalize to "معافاه"
  if (s === 'معافاة' || s === 'معافاه') {
    return 'معافاه';
  }

  // Zero-rated, as set by the reservation form (Persian "ی"); also accept the Arabic "ي" spelling.
  if (s === 'صفریة' || s === 'صفرية') {
    return 'صفریة';
  }

  // Already in correct format
  if (s === '0%' || s === '15%' || s === '20%') {
    return s as '0%' | '15%' | '20%';
  }

  // Common numeric backend formats like "0", "0.00", 0, 15, "15.00", etc.
  const n = Number(s);
  if (!isNaN(n)) {
    if (n === 0) return '0%';
    if (n === 15) return '15%';
    if (n === 20) return '20%';
  }

  // Never invent tax for a value we don't recognise — that silently changes stored totals on save.
  return '0%';
};

const toNum = (v: unknown) => Number(v ?? 0) || 0;

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

// -------------------- Per-line Calculation Hook --------------------
const useInvoiceCalculations = (
  details: Array<{
    session_price: number | string;
    session_count: number | string;
    tax_percentage?: string | number | null;
  }>,
  discount: string | number,
  paymentDiscount: string | number,
  enabled: boolean,
  setValue: (name: any, value: any) => void
) => {
  useEffect(() => {
    if (!enabled) return;

    const totalBeforeTax = details.reduce((sum, d) => {
      const price = toNum(d.session_price);
      const count = toNum(d.session_count);
      return sum + price * count;
    }, 0);

    const discountTotal = toNum(discount) + toNum(paymentDiscount);
    const taxTotal = details.reduce((sum, d) => {
      const price = toNum(d.session_price);
      const count = toNum(d.session_count);
      const lineTotal = price * count;
      const share = totalBeforeTax > 0 ? lineTotal / totalBeforeTax : 0;
      const taxable = Math.max(0, lineTotal - discountTotal * share);
      const rate = taxRateFrom(d.tax_percentage ?? '15%');
      return sum + taxable * rate;
    }, 0);

    const roundedBeforeTax = round2(totalBeforeTax);
    const roundedTax = round2(taxTotal);
    const grandTotal = round2(roundedBeforeTax - discountTotal + roundedTax);

    setValue('total_before_tax', roundedBeforeTax);
    setValue('tax_total', roundedTax);
    setValue('grand_total', grandTotal);
    setValue('balance_due', grandTotal);
  }, [details, discount, paymentDiscount, enabled, setValue]);
};

// -------------------- Component --------------------
export default function InvoiceManager({
  initValues,
  onSaved,
}: {
  initValues?: Invoice;
  onSaved?: () => void;
}) {
  const { closeModal } = useModal();
  const [activeTab, setActiveTab] = useState(0);
  const stepGate = useTabStepGate({ enabled: !initValues, tabs: INVOICE_TABS, tabHasErrors: invoiceTabHasErrors, activeTab, setActiveTab });
  const [editingDetail, setEditingDetail] = useState<InvoiceDetail | null>(
    null
  );
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [detailErrors, setDetailErrors] = useState<z.ZodError | null>(null);
  const [recalculateTotals, setRecalculateTotals] = useState(!initValues);

  const { mutate: create, isPending: isCreating } = useCreateInvoices();
  const { mutate: update, isPending: isUpdating } = useUpdateInvoices();
  const { mutate: deleteDetail } = useDeleteInvoiceDetail();
  const { data: clientData, isLoading: clientsLoading } = usePatients('');
  const { data: doctorsData, isLoading: doctorsLoading } = useDoctors('');
  const { data: categoriesData, isLoading: categoriesLoading } = useCategories('');

  const statusOptions = [
    { value: 'قيد الانتظار', label: 'قيد الانتظار' },
    { value: 'موافق عليه', label: 'موافق عليه' },
    { value: 'ملغاة', label: 'ملغاة' },
  ];
  const taxPercentageOptions = [
    { value: '0%', label: '0%' },
    { value: '15%', label: '15%' },
    { value: '20%', label: '20%' },
    { value: 'معافاه', label: 'معافاه' },
    { value: 'صفریة', label: 'صفریة' },
  ];


  console.log({initValues});

  // ---------- useForm ----------
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
    reset,
    trigger: gateTrigger,
    clearErrors: gateClearErrors,
    control: gateControl,
  } = useForm<InvoiceFormInput>({
    resolver: zodResolver(InvoiceFormSchema),
    defaultValues: {
      invoice_number:
        initValues?.invoice_number ||
        `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`,
      // API returns an ISO datetime; <input type="date"> only accepts YYYY-MM-DD.
      invoice_date:
        initValues?.invoice_date?.slice(0, 10) ||
        new Date().toISOString().split('T')[0],
      discount: Number(initValues?.discount ?? 0),
      payment_discount: Number(initValues?.payment_discount ?? 0),
      total_before_tax: Number(initValues?.total_before_tax ?? 0),
      tax_total: Number(initValues?.tax_total ?? 0),
      grand_total: Number(initValues?.grand_total ?? 0),
      balance_due: Number(initValues?.balance_due ?? 0),
      status:
        (initValues?.status as 'قيد الانتظار' | 'موافق عليه' | 'ملغاة') ??
        'قيد الانتظار',
      is_paid: initValues?.is_paid ?? false,
      notes: initValues?.notes || '',
      // Normalize backend details into the shape expected by the form & Zod schema
      details:
        initValues?.details?.map((d: any) => ({
          id: d.id,
          customer_name:
            resolveLocalizedName(
              d.customer_name ?? (initValues as any)?.customer_name,
              'ar'
            ) || '',
          category_id: Number(d.category_id ?? d.category?.id ?? 0),
          category_name: resolveCategoryLabel(d),
          session_price:
            d.session_price ??
            initValues?.details?.[0]?.session_price ??
            0,
          session_count:
            d.session_count ??
            1,
          doctor_id:
            d.doctor_id ??
            (initValues as any)?.doctor_id ??
            0,
          national_id:
            d.national_id ??
            null,
          tax_percentage: normalizeTaxPercentage(
            d.tax_percentage
          ),
        })) || [],
    } as any,
  });

  const details = watch('details') || [];
  const discount = watch('discount');
  const paymentDiscount = watch('payment_discount');

  // ---------- Calculations ----------
  useInvoiceCalculations(details, discount, paymentDiscount, recalculateTotals, setValue);

  // ---------- Handlers ----------
  const handleCategoryChange = (event: ChangeEvent<HTMLSelectElement>) => {
    if (!editingDetail) return;
    const selectedId = Number(event.target.value);
    const selected = categoriesData?.data?.find(
      (category: { id: number; name?: unknown }) =>
        Number(category.id) === selectedId
    );
    setEditingDetail({
      ...editingDetail,
      category_id: selectedId,
      category_name: resolveLocalizedName(selected?.name),
    });
    setDetailErrors(null);
  };

  const handleDoctorChange = (event: ChangeEvent<HTMLSelectElement>) => {
    if (!editingDetail) return;
    setEditingDetail({
      ...editingDetail,
      doctor_id: event.target.value,
    });
    setDetailErrors(null);
  };

  const handleAddDetail = () => {
    setEditingDetail({
      customer_name: '',
      category_id: 0,
      category_name: '',
      session_price: 0,
      session_count: 1,
      doctor_id: 0,
      national_id: '',
      tax_percentage: '15%',
    });
    setIsAddingNew(true);
    setEditingIndex(null);
    setDetailErrors(null);
  };

  const handleEditDetail = (index: number) => {
    const d = details[index];
    setEditingDetail({
      ...d,
      tax_percentage: normalizeTaxPercentage(d.tax_percentage),
    });
    setIsAddingNew(false);
    setEditingIndex(index);
    setDetailErrors(null);
  };

  const handleSaveDetail = () => {
    if (!editingDetail) return;
    try {
      const validatedDetail = InvoiceDetailSchema.parse({
        ...editingDetail,
        session_price: editingDetail.session_price,
        session_count: editingDetail.session_count,
        doctor_id: editingDetail.doctor_id,
        category_id: editingDetail.category_id,
        category_name: editingDetail.category_name,
      });

      const newDetail: InvoiceDetail = {
        ...validatedDetail,
        id: validatedDetail.id ?? undefined,
      };

      if (isAddingNew) {
        setValue('details', [...details, newDetail] as any);
      } else if (editingIndex !== null) {
        const updated = details.map((d: InvoiceDetail, i: number) =>
          i === editingIndex ? newDetail : d
        );
        setValue('details', updated as any);
      }
      setRecalculateTotals(true);

      setEditingDetail(null);
      setIsAddingNew(false);
      setEditingIndex(null);
      setDetailErrors(null);
    } catch (error) {
      if (error instanceof z.ZodError) {
        setDetailErrors(error);
      }
    }
  };

  const handleDeleteDetail = (index: number) => {
    const detail = details[index];
    if (detail && detail.id) {
      deleteDetail(detail.id);
    }
    setValue(
      'details',
      details.filter((_: InvoiceDetail, i: number) => i !== index)
    );
    setRecalculateTotals(true);
  };

  const handleDetailFieldChange = (field: keyof InvoiceDetail, value: any) => {
    if (!editingDetail) return;
    setEditingDetail({ ...editingDetail, [field]: value });
    setDetailErrors(null);
  };

  // ---------- Submit ----------
  const onSubmit: SubmitHandler<InvoiceFormInput> = (data) => {
    const payload = {
      invoice_number: data.invoice_number,
      invoice_date: data.invoice_date,
      discount: Number(data.discount),
      payment_discount: Number(data.payment_discount ?? 0),
      total_before_tax: Number(data.total_before_tax),
      tax_total: Number(data.tax_total),
      grand_total: Number(data.grand_total),
      balance_due: Number(data.balance_due),
      status: data.status,
      is_paid: data.is_paid,
      notes: data.notes,
      details: data.details.map((detail) => ({
        id: detail.id ?? undefined,
        customer_name:
          resolveLocalizedName(detail.customer_name, 'ar') ||
          detail.customer_name,
        national_id: detail.national_id ?? null,
        doctor_id: Number(detail.doctor_id),
        category_id: Number(detail.category_id),
        category_name: detail.category_name,
        session_price: Number(detail.session_price),
        session_count: Number(detail.session_count),
        tax_percentage: detail.tax_percentage,
      })),
    };

    // Modal is closed by the mutation's onSuccess so failures stay visible.
    if (initValues?.id) {
      update(
        { ...payload, id: initValues.id },
        onSaved ? { onSuccess: onSaved } : undefined
      );
    } else {
      create(payload);
    }
    console.log('Submitted Payload:', JSON.stringify(payload, null, 2));
  };

  const onInvalid = (formErrors: FieldErrors<InvoiceFormInput>) => {
    const tabIndex = INVOICE_TABS.findIndex((tab) =>
      invoiceTabHasErrors(tab.id, formErrors)
    );
    if (tabIndex >= 0) setActiveTab(tabIndex);
  };

  const goToTab = (index: number) => {
    setActiveTab(Math.max(0, Math.min(INVOICE_TABS.length - 1, index)));
  };

  // ---------- Sample Data ----------
  const loadSampleData = () => {
    const sampleData: Invoice = {
      invoice_number: 'INV-2025-001',
      invoice_date: '2025-07-29',
      discount: 20.0,
      total_before_tax: 780.0,
      tax_total: 39.0,
      grand_total: 819.0,
      balance_due: 819.0,
      status: 'موافق عليه',
      is_paid: false,
      notes: 'Sample invoice for testing purposes',
      details: [
        {
          customer_name: 'Ahmed Mostafa',
          category_id: 1,
          category_name: 'Physiotherapy',
          session_price: 200,
          session_count: 2,
          doctor_id: 10,
          national_id: '1234567890123',
          tax_percentage: '15%',
        },
        {
          customer_name: 'Sarah Ali',
          category_id: 2,
          category_name: 'Consultation',
          session_price: 150,
          session_count: 3,
          doctor_id: 11,
          national_id: '9876543210987',
          tax_percentage: '15%',
        },
      ],
    };
    reset(sampleData as any);
  };

  // ---------- Render ----------
  const isLoadingAny = clientsLoading || doctorsLoading || categoriesLoading;
  console.log(errors);

  // Normalize `errors.details` so we never call `.map` on a non-array.
  const detailErrorsRaw = (errors as any)?.details;
  const detailErrorsArray: any[] = Array.isArray(detailErrorsRaw)
    ? detailErrorsRaw
    : detailErrorsRaw && typeof detailErrorsRaw === 'object'
    ? Object.keys(detailErrorsRaw)
        .filter((k) => !isNaN(Number(k)))
        .sort((a, b) => Number(a) - Number(b))
        .map((k) => detailErrorsRaw[k])
    : [];

  const formatErrorItem = (item: any): string => {
    if (item == null) return '';
    if (typeof item === 'string') return item;
    if (item.message) return String((item as any).message);
    if (Array.isArray(item))
      return item.map((i) => formatErrorItem(i)).join(', ');
    if (typeof item === 'object') {
      return Object.entries(item as any)
        .map(
          ([key, val]) =>
            `${key}: ${
              (val as any)?.message ??
              (typeof val === 'string' ? val : JSON.stringify(val))
            }`
        )
        .join(', ');
    }
    return String(item);
  };


  const tabsWithErrors: ModalFormTabItem[] = INVOICE_TABS.map((tab) => ({
    ...tab,
    hasError: invoiceTabHasErrors(tab.id, errors),
  }));

  if (isLoadingAny) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="space-y-4 text-center">
          <Spinner size="xl" />
          <p className="text-muted-foreground"><UiString value="Loading invoice data..." /></p>
        </div>
      </div>
    );
  }

  return (
    <FormProvider {...({ control: gateControl, trigger: gateTrigger, clearErrors: gateClearErrors } as any)}>
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      className={modalFormTabsClassName}
    >
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] shadow">
            <PiReceipt className="h-5 w-5 text-white" />
          </div>
          <div>
            <h4 className="text-lg font-bold text-gray-900">
              <UiString value={initValues ? 'Update Invoice' : 'Create Invoice'} />
            </h4>
            <p className="mt-0.5 text-xs text-gray-400">
              <UiString value="Fill each tab — save stays available on every step" />
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!initValues && (
            <Button
              onClick={loadSampleData}
              variant="outline"
              size="sm"
              type="button"
              className="border-gray-200"
            >
              <UiString value="Load Sample" />
            </Button>
          )}
          <ActionIcon
            size="sm"
            variant="outline"
            onClick={closeModal}
            className="rounded-lg border-gray-200 text-gray-500 hover:border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
          >
            <PiXBold className="h-4 w-4" />
          </ActionIcon>
        </div>
      </div>

      <ModalFormTabs
        tabs={tabsWithErrors}
        activeTab={activeTab}
        onTabChange={setActiveTab}
 gate={stepGate}
      >
        {/* ── Header ── */}
        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title="Invoice meta"
              description="Number, date, and status"
            >
              <FormGroup className="hidden" title="Invoice Number">
                <Input
                  disabled
                  placeholder="e.g. INV-2025-001"
                  {...register('invoice_number')}
                  className="bg-gray-50 font-mono"
                />
                {errors.invoice_number && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.invoice_number.message}
                  </p>
                )}
              </FormGroup>
              <FormGroup title="Invoice Date">
                <Input
                  type="date"
                  placeholder="Select date"
                  {...register('invoice_date')}
                />
                {errors.invoice_date && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.invoice_date.message}
                  </p>
                )}
              </FormGroup>
              <FormGroup title="Status">
                <select
                  {...register('status')}
                  className="w-full rounded-lg border border-gray-300 bg-white p-3 focus:border-transparent focus:ring-2 focus:ring-[#143087]/20"
                >
                  <option value=""><UiString value="Select Status" /></option>
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.status && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.status.message}
                  </p>
                )}
              </FormGroup>
            </ModalFormTabPanelCard>
          </div>
        </ModalFormTabPanel>

        {/* ── Line items ── */}
        <ModalFormTabPanel>
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h5 className="text-sm font-semibold text-gray-900">
                  <UiString value="Invoice Line Items" /> ({details.length})
                </h5>
                <p className="mt-0.5 text-xs text-gray-500">
                  <UiString value="Add customers, categories, and session pricing" />
                </p>
              </div>
              <Button onClick={handleAddDetail} size="sm" type="button">
                <Plus className="mr-2 h-4 w-4" />
                <UiString value="Add Detail" />
              </Button>
            </div>

            {errors.details && (
              <p className="text-sm text-red-500">{errors.details.message}</p>
            )}

            <div className="space-y-4">
              {details.map((detail: InvoiceDetail, index: number) => (
                <Card
                  key={String(detail.id ?? index)}
                  className="border-l-4 border-l-emerald-500 shadow-sm"
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-4">
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-emerald-600">
                            Customer
                          </p>
                          <p className="font-semibold text-gray-900">
                            {resolveLocalizedName(detail.customer_name, 'ar') ||
                              '—'}
                          </p>
                          {detail.national_id && (
                            <p className="rounded bg-gray-100 px-2 py-1 text-xs text-gray-500">
                              ID: {detail.national_id}
                            </p>
                          )}
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-emerald-600">
                            Category
                          </p>
                          <p className="font-semibold text-gray-900">
                            {detail.category_name || '—'}
                          </p>
                          <p className="rounded bg-blue-50 px-2 py-1 text-xs text-[#143087]">
                            Tax: {detail.tax_percentage || '15%'}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-emerald-600">
                            Doctor
                          </p>
                          <p className="font-semibold text-gray-900">
                            {doctorsData?.data?.find(
                              (d: any) => d.id === Number(detail.doctor_id)
                            )?.name?.en || `Dr. ID: ${detail.doctor_id}`}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium text-emerald-600">
                            Pricing
                          </p>
                          <p className="font-medium text-gray-700">
                            {Number(detail.session_price)} ر.س ×{' '}
                            {detail.session_count}
                          </p>
                          <p className="rounded bg-emerald-50 px-3 py-1 text-lg font-bold text-emerald-600">
                            {Number(detail.session_price) *
                              Number(detail.session_count)}{' '}
                            ر.س
                          </p>
                        </div>
                      </div>
                      <div className="ml-4 flex gap-2">
                        <Button
                          onClick={() => handleEditDetail(index)}
                          size="sm"
                          variant="outline"
                          className="hover:bg-blue-50"
                          type="button"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          onClick={() => handleDeleteDetail(index)}
                          size="sm"
                          variant="outline"
                          className="border-red-200 text-red-600 hover:bg-red-50"
                          type="button"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}

              {details.length === 0 && (
                <div className="rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 py-12 text-center text-gray-500">
                  <FileText className="mx-auto mb-4 h-12 w-12 text-gray-400" />
                  <p className="text-lg font-medium">
                    <UiString value="No invoice details added yet" />
                  </p>
                  <p className="text-sm">
                    <UiString value="Click Add Detail to get started with your first line item." />
                  </p>
                </div>
              )}
            </div>

            {editingDetail && (
              <Card className="border-2 border-[#143087] shadow-xl">
                <CardHeader className="bg-[#143087] text-white">
                  <CardTitle className="flex items-center justify-between">
                    {isAddingNew ? 'Add New Detail' : 'Edit Detail'}
                    <Button
                      onClick={() => {
                        setEditingDetail(null);
                        setDetailErrors(null);
                      }}
                      size="sm"
                      color="secondary"
                      className="bg-white/20 hover:bg-white/30"
                      type="button"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6 bg-blue-50/30 p-6">
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <FormGroup title="Customer Name *">
                      <Input
                        value={
                          resolveLocalizedName(editingDetail.customer_name, 'ar') ||
                          ''
                        }
                        onChange={(e) =>
                          handleDetailFieldChange(
                            'customer_name',
                            e.target.value
                          )
                        }
                        placeholder="Enter customer name"
                        className="bg-white"
                      />
                      {detailErrors?.errors.find((err) =>
                        err.path.includes('customer_name')
                      ) && (
                        <p className="mt-1 text-sm text-red-500">
                          {
                            detailErrors.errors.find((err) =>
                              err.path.includes('customer_name')
                            )?.message
                          }
                        </p>
                      )}
                    </FormGroup>
                    <FormGroup title="National ID">
                      <Input
                        value={(editingDetail.national_id as any) ?? ''}
                        onChange={(e) =>
                          handleDetailFieldChange(
                            'national_id',
                            e.target.value
                          )
                        }
                        placeholder="Enter national ID (optional)"
                        className="bg-white"
                      />
                    </FormGroup>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <FormGroup title="Category *">
                      <select
                        value={
                          Number(editingDetail.category_id)
                            ? String(editingDetail.category_id)
                            : ''
                        }
                        onChange={handleCategoryChange}
                        className="w-full rounded-lg border border-gray-300 bg-white p-3 focus:border-transparent focus:ring-2 focus:ring-[#143087]/20"
                      >
                        <option value=""><UiString value="Select Category" /></option>
                        {categoriesData?.data?.map(
                          (category: { id: number; name?: unknown }) => (
                            <option key={category.id} value={category.id}>
                              {resolveLocalizedName(category.name) ||
                                category.id}
                            </option>
                          )
                        )}
                      </select>
                      {detailErrors?.errors.find((err) =>
                        err.path.includes('category_id')
                      ) && (
                        <p className="mt-1 text-sm text-red-500">
                          {
                            detailErrors.errors.find((err) =>
                              err.path.includes('category_id')
                            )?.message
                          }
                        </p>
                      )}
                    </FormGroup>
                    <FormGroup title="Doctor *">
                      <select
                        value={String(editingDetail.doctor_id ?? '')}
                        onChange={handleDoctorChange}
                        className="w-full rounded-lg border border-gray-300 bg-white p-3 focus:border-transparent focus:ring-2 focus:ring-[#143087]/20"
                      >
                        <option value=""><UiString value="Select Doctor" /></option>
                        {doctorsData?.data?.map((doctor: any) => (
                          <option key={doctor.id} value={doctor.id}>
                            {doctor.name?.en || doctor.name?.ar || doctor.id}
                          </option>
                        ))}
                      </select>
                      {detailErrors?.errors.find((err) =>
                        err.path.includes('doctor_id')
                      ) && (
                        <p className="mt-1 text-sm text-red-500">
                          {
                            detailErrors.errors.find((err) =>
                              err.path.includes('doctor_id')
                            )?.message
                          }
                        </p>
                      )}
                    </FormGroup>
                  </div>

                  <div className="grid grid-cols-1 gap-6 md:grid-cols-4">
                    <FormGroup title="Session Price (ر.س)">
                      <Input
                        type="number"
                        step="0.01"
                        value={String(editingDetail.session_price)}
                        onChange={(e) =>
                          handleDetailFieldChange(
                            'session_price',
                            e.target.value
                          )
                        }
                        placeholder="Enter session price"
                        className="bg-white"
                      />
                      {detailErrors?.errors.find((err) =>
                        err.path.includes('session_price')
                      ) && (
                        <p className="mt-1 text-sm text-red-500">
                          {
                            detailErrors.errors.find((err) =>
                              err.path.includes('session_price')
                            )?.message
                          }
                        </p>
                      )}
                    </FormGroup>

                    <FormGroup title="Session Count">
                      <Input
                        type="number"
                        value={String(editingDetail.session_count)}
                        onChange={(e) =>
                          handleDetailFieldChange(
                            'session_count',
                            e.target.value
                          )
                        }
                        placeholder="Enter session count"
                        className="bg-white"
                      />
                      {detailErrors?.errors.find((err) =>
                        err.path.includes('session_count')
                      ) && (
                        <p className="mt-1 text-sm text-red-500">
                          {
                            detailErrors.errors.find((err) =>
                              err.path.includes('session_count')
                            )?.message
                          }
                        </p>
                      )}
                    </FormGroup>

                    <FormGroup title="Tax Percentage *">
                      <select
                        value={editingDetail.tax_percentage || '15%'}
                        onChange={(e) =>
                          handleDetailFieldChange(
                            'tax_percentage',
                            e.target.value
                          )
                        }
                        className="w-full rounded-lg border border-gray-300 bg-white p-3 focus:border-transparent focus:ring-2 focus:ring-[#143087]/20"
                      >
                        {taxPercentageOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      {detailErrors?.errors.find((err) =>
                        err.path.includes('tax_percentage')
                      ) && (
                        <p className="mt-1 text-sm text-red-500">
                          {
                            detailErrors.errors.find((err) =>
                              err.path.includes('tax_percentage')
                            )?.message
                          }
                        </p>
                      )}
                    </FormGroup>
                  </div>

                  <div className="flex justify-end gap-3 border-t border-gray-200 pt-4">
                    <Button
                      onClick={() => {
                        setEditingDetail(null);
                        setDetailErrors(null);
                      }}
                      variant="outline"
                      type="button"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSaveDetail}
                      className="bg-[#143087] hover:bg-[#0F2466]"
                      type="button"
                    >
                      <Save className="mr-2 h-4 w-4" />
                      Save Detail
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </ModalFormTabPanel>

        {/* ── Totals / payment / notes ── */}
        <ModalFormTabPanel>
          <div className="space-y-5">
            <ModalFormTabPanelCard
              title="Payment & discount"
              description="Discount and payment status"
            >
              <FormGroup title="Coupon discount (ر.س)">
                <Input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 20.00"
                  {...register('discount', {
                    valueAsNumber: true,
                    onChange: () => setRecalculateTotals(true),
                  })}
                />
                {errors.discount && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.discount.message}
                  </p>
                )}
              </FormGroup>
              <FormGroup title="Payment discount (ر.س)">
                <Input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 0.00"
                  {...register('payment_discount', {
                    valueAsNumber: true,
                    onChange: () => setRecalculateTotals(true),
                  })}
                />
                {errors.payment_discount && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.payment_discount.message}
                  </p>
                )}
              </FormGroup>
              <FormGroup title="Payment Status">
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={watch('is_paid')}
                    onChange={() => setValue('is_paid', !watch('is_paid'))}
                    label={<UiString value="Paid" /> as any}
                  />
                </div>
                {errors.is_paid && (
                  <p className="mt-1 text-sm text-red-500">
                    {errors.is_paid.message}
                  </p>
                )}
              </FormGroup>
            </ModalFormTabPanelCard>

            <ModalFormTabPanelCard
              title="Notes"
              description="Optional terms or special instructions"
              contentClassName="sm:grid-cols-1"
            >
              <Textarea
                {...register('notes')}
                placeholder="Add any additional notes, terms, or special instructions for this invoice..."
                className="min-h-[120px] resize-none bg-white"
              />
            </ModalFormTabPanelCard>

            <ModalFormTabPanelCard
              title="Invoice summary"
              description="Calculated totals from line items"
              contentClassName="sm:grid-cols-2 md:grid-cols-4"
            >
              <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-[#E8ECF5] to-blue-100 p-4 text-center">
                <p className="mb-1 text-xs font-medium text-[#143087]">
                  <UiString value="Total Before Tax" />
                </p>
                <p className="text-xl font-bold text-[#0F2466]">
                  {Number(watch('total_before_tax'))} ر.س
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-emerald-100 p-4 text-center">
                <p className="mb-1 text-xs font-medium text-emerald-600">
                  <UiString value="Tax (per-line)" />
                </p>
                <p className="text-xl font-bold text-emerald-800">
                  {Number(watch('tax_total'))} ر.س
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-gradient-to-br from-red-50 to-red-100 p-4 text-center">
                <p className="mb-1 text-xs font-medium text-red-600"><UiString value="Coupon discount" /></p>
                <p className="text-xl font-bold text-red-800">
                  -{Number(watch('discount'))} ر.س
                </p>
              </div>
              <div className="rounded-xl border border-red-200 bg-gradient-to-br from-red-50 to-red-100 p-4 text-center">
                <p className="mb-1 text-xs font-medium text-red-600">Payment discount</p>
                <p className="text-xl font-bold text-red-800">
                  -{Number(watch('payment_discount') ?? 0)} ر.س
                </p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] p-4 text-center text-white shadow">
                <p className="mb-1 text-xs font-medium opacity-90">
                  <UiString value="Grand Total" />
                </p>
                <p className="text-2xl font-bold">
                  {Number(watch('grand_total'))} ر.س
                </p>
              </div>
            </ModalFormTabPanelCard>

            {(detailErrorsArray?.length ?? 0) > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
                <p className="mb-2 font-medium">
                  <UiString value="Please fix the following line-item errors:" />
                </p>
                <ul className="list-inside list-disc space-y-1 text-sm">
                  {detailErrorsArray.map((err: any, idx: number) => (
                    <li key={idx}>
                      <strong><UiString value="Item" /> {idx + 1}:</strong> {formatErrorItem(err)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-600"><UiString value="Status" />:</span>
              <Badge
                color={
                  watch('status') === 'موافق عليه' ? 'primary' : 'secondary'
                }
                className={
                  watch('status') === 'موافق عليه'
                    ? 'border-green-200 bg-green-100 text-green-800'
                    : ''
                }
              >
                {watch('status')}
              </Badge>
            </div>
          </div>
        </ModalFormTabPanel>
      </ModalFormTabs>

      <ModalFormTabsFooter
        activeTab={activeTab}
        tabCount={INVOICE_TABS.length}
        onPrev={() => goToTab(activeTab - 1)}
        onNext={() => goToTab(activeTab + 1)}
 gate={stepGate}
        onCancel={closeModal}
        isLoading={isCreating || isUpdating}
        submitLabel={initValues ? 'Update Invoice' : 'Create Invoice'}
      />
    </form>
    </FormProvider>
  );
}
