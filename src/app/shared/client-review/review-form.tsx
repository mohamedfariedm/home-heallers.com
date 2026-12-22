'use client';

import { useModal } from '@/app/shared/modal-views/use-modal';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useState } from 'react';
import { Controller, SubmitHandler, type FieldErrors } from 'react-hook-form';
import {
  PiXBold,
  PiUser,
  PiTextT,
  PiImage,
} from 'react-icons/pi';
import { ActionIcon } from 'rizzui';
import Spinner from '@/components/ui/spinner';
import Upload from '@/components/ui/upload';
import axios from 'axios';
import Cookies from 'js-cookie';
import toast from 'react-hot-toast';
import FormGroup from '../form-group';
import {
  ReviewFormInput,
  ReviewFormSchema,
} from '@/utils/validators/review-form.schema';
import {
  useCreateClientReview,
  useUpdateClientReview,
} from '@/framework/client-review';
import { useTranslation } from 'react-i18next';
import { UiString } from '@/components/ui/ui-string';
import { Textarea } from '@/components/ui/textarea';
import {
  ModalFormTabs,
  ModalFormTabPanel,
  ModalFormTabPanelCard,
  ModalFormTabsFooter,
  useTabStepGate,
  modalFormTabsClassName,
  type ModalFormTabItem,
} from '@/components/ui/modal-form-tabs';

type ReviewTabId = 'general' | 'content' | 'media';

const REVIEW_TABS: {
  id: ReviewTabId;
  label: string;
  icon: typeof PiUser;
}[] = [
  { id: 'general', label: 'General', icon: PiUser },
  { id: 'content', label: 'Content', icon: PiTextT },
  { id: 'media', label: 'Media', icon: PiImage },
];

const GENERAL_ERROR_KEYS = [
  'titleEN',
  'titleAR',
  'nameEN',
  'nameAR',
  'positionEN',
  'positionAR',
  'rate',
];
const CONTENT_ERROR_KEYS = ['textEN', 'textAR'];

function reviewTabHasErrors(
  tabId: ReviewTabId,
  errors: FieldErrors<ReviewFormInput> | Record<string, unknown>
): boolean {
  const has = (keys: string[]) =>
    keys.some((key) => Boolean((errors as Record<string, unknown>)?.[key]));

  switch (tabId) {
    case 'general':
      return has(GENERAL_ERROR_KEYS);
    case 'content':
      return has(CONTENT_ERROR_KEYS);
    case 'media':
      return false;
    default:
      return false;
  }
}

export default function UpdateCreateBrand({
  initValues,
}: {
  initValues?: any;
}) {
  const { t } = useTranslation('client-review');
  const { closeModal } = useModal();
  const [reset, setReset] = useState({});
  const { mutate: update } = useUpdateClientReview();
  const { mutate: create, isPending } = useCreateClientReview();
  const [isoading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState(0);
  const stepGate = useTabStepGate({ enabled: !initValues, tabs: REVIEW_TABS, tabHasErrors: reviewTabHasErrors, activeTab, setActiveTab });
  const [isImageData, setImage] = useState(
    initValues ? initValues?.image : null
  );
  let [imageError, setImageError] = useState(0);

  const handleFileUpload = (event: any, type: 'Image' | 'File') => {
    setLoading(true);
    const file = event.target.files?.[0];
    const formData = new FormData();
    formData.append('attachment[]', file);
    axios
      .post(process.env.NEXT_PUBLIC_ATTACHMENT_URL as string, formData, {
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${Cookies.get('auth_token')}`,
        },
      })
      .then((response) => {
        console.log(response.data.data);
        if (type === 'Image') {
          setImage(response.data.data);
        }
        toast.success(
          t('client_review_uploaded', {
            type: t(
              type === 'Image'
                ? 'client_review_type_image'
                : 'client_review_type_file'
            ),
          })
        );
      })
      .catch((error) => {
        console.log(error);
        toast.error(t('client_review_upload_retry'));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const onSubmit: SubmitHandler<ReviewFormInput> = (data) => {
    console.log(data);

    if (initValues) {
      update({
        ...data,
        title: {
          en: data.titleEN,
          ar: data.titleAR,
        },
        name: {
          en: data.nameEN,
          ar: data.nameAR,
        },
        position: {
          en: data.positionEN,
          ar: data.positionAR,
        },
        text: {
          en: data.textEN,
          ar: data.textAR,
        },
        rate: data.rate,
        image: isImageData || initValues.image,
        brand_id: initValues.id,
      });
    } else {
      create({
        ...data,
        title: {
          en: data.titleEN,
          ar: data.titleAR,
        },
        name: {
          en: data.nameEN,
          ar: data.nameAR,
        },
        position: {
          en: data.positionEN,
          ar: data.positionAR,
        },
        text: {
          en: data.textEN,
          ar: data.textAR,
        },
        rate: data.rate,
        image: isImageData,
      });
    }
  };

  const onInvalid = (formErrors: FieldErrors<ReviewFormInput>) => {
    const tabIndex = REVIEW_TABS.findIndex((tab) =>
      reviewTabHasErrors(tab.id, formErrors)
    );
    if (tabIndex >= 0) setActiveTab(tabIndex);
  };

  const goToTab = (index: number) => {
    setActiveTab(Math.max(0, Math.min(REVIEW_TABS.length - 1, index)));
  };

  return (
    <Form<ReviewFormInput>
      resetValues={reset}
      onSubmit={onSubmit}
      onInvalid={onInvalid}
      validationSchema={ReviewFormSchema}
      useFormProps={{
        defaultValues: {
          titleEN: initValues?.title?.en || '',
          titleAR: initValues?.title?.ar || '',
          nameEN: initValues?.name?.en || '',
          nameAR: initValues?.name?.ar || '',
          positionEN: initValues?.position?.en || '',
          positionAR: initValues?.position?.ar || '',
          textEN: initValues?.text?.en || '',
          textAR: initValues?.text?.ar || '',
          rate: initValues?.rate,
        },
      }}
      className={modalFormTabsClassName}
    >
      {({ register, control, formState: { errors, isLoading } }) => {
        const tabsWithErrors: ModalFormTabItem[] = REVIEW_TABS.map((tab) => ({
          ...tab,
          hasError: reviewTabHasErrors(tab.id, errors),
        }));

        return (
          <>
            <div className="flex shrink-0 items-center justify-between border-b border-gray-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#143087] to-[#39519B] shadow">
                  <PiUser className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-gray-900">
                    {initValues
                      ? t('client_review_update')
                      : t('client_review_add')}
                  </h4>
                  <p className="mt-0.5 text-xs text-gray-400">
                    <UiString value="Fill each tab — save stays available on every step" />
                  </p>
                </div>
              </div>
              <ActionIcon
                size="sm"
                variant="outline"
                onClick={closeModal}
                className="rounded-lg border-gray-200 text-gray-500 hover:border-[#143087]/40 hover:bg-blue-50 hover:text-[#143087]"
              >
                <PiXBold className="h-4 w-4" />
              </ActionIcon>
            </div>

            <ModalFormTabs
              tabs={tabsWithErrors}
              activeTab={activeTab}
              onTabChange={setActiveTab}
 gate={stepGate}
            >
              <ModalFormTabPanel>
                <div className="space-y-5">
                  <ModalFormTabPanelCard
                    title="General"
                    description="Reviewer identity and rating"
                  >
                    <Input
                      label={t('client_review_title_en')}
                      placeholder={t('client_review_title_en')}
                      {...register('titleEN')}
                      error={errors.titleEN?.message}
                    />
                    <Input
                      label={t('client_review_title_ar')}
                      placeholder={t('client_review_title_ar')}
                      {...register('titleAR')}
                      error={errors.titleAR?.message}
                    />
                    <Input
                      label={t('client_review_name_en')}
                      placeholder={t('client_review_name_en')}
                      {...register('nameEN')}
                      error={errors.nameEN?.message}
                    />
                    <Input
                      label={t('client_review_name_ar')}
                      placeholder={t('client_review_name_ar')}
                      {...register('nameAR')}
                      error={errors.nameAR?.message}
                    />
                    <Input
                      label={t('client_review_position_en')}
                      placeholder={t('client_review_position_en')}
                      {...register('positionEN')}
                      error={errors.positionEN?.message}
                    />
                    <Input
                      label={t('client_review_position_ar')}
                      placeholder={t('client_review_position_ar')}
                      {...register('positionAR')}
                      error={errors.positionAR?.message}
                    />
                    <div className="sm:col-span-2">
                      <label className="text-sm text-gray-700">
                        {t('client_review_rate')}
                      </label>
                      <Controller
                        name="rate"
                        control={control}
                        render={({ field }) => (
                          <select
                            className="w-full rounded-lg border border-gray-300 p-2"
                            value={
                              field.value != null ? String(field.value) : ''
                            }
                            onChange={(e) => {
                              const v = e.target.value;
                              field.onChange(
                                v ? parseInt(v, 10) : undefined
                              );
                            }}
                          >
                            <option value="">
                              {t('client_review_rate_placeholder')}
                            </option>
                            <option value="1">1</option>
                            <option value="2">2</option>
                            <option value="3">3</option>
                            <option value="4">4</option>
                            <option value="5">5</option>
                          </select>
                        )}
                      />
                      {errors.rate && (
                        <p className="text-sm text-red-500">
                          {errors.rate.message as any}
                        </p>
                      )}
                    </div>
                  </ModalFormTabPanelCard>
                </div>
              </ModalFormTabPanel>

              <ModalFormTabPanel>
                <div className="space-y-5">
                  <ModalFormTabPanelCard
                    title="Content"
                    description="Review text in both languages"
                    contentClassName="grid gap-4 sm:grid-cols-1"
                  >
                    <Textarea
                      label={t('client_review_text_en')}
                      placeholder={t('client_review_text_en')}
                      {...register('textEN')}
                      error={errors.textEN?.message}
                    />
                    <Textarea
                      label={t('client_review_text_ar')}
                      placeholder={t('client_review_text_ar')}
                      {...register('textAR')}
                      error={errors.textAR?.message}
                    />
                  </ModalFormTabPanelCard>
                </div>
              </ModalFormTabPanel>

              <ModalFormTabPanel>
                <div className="space-y-5">
                  <ModalFormTabPanelCard
                    title="Media"
                    description="Reviewer photo"
                    contentClassName="grid gap-4 sm:grid-cols-1"
                  >
                    <FormGroup
                      title={t('client_review_image')}
                      className="relative pt-2 @3xl:grid-cols-12"
                    >
                      {isoading && (
                        <div className="absolute z-10 m-auto flex h-[100%] w-[100%] items-center justify-center ">
                          <Spinner size="xl" />
                        </div>
                      )}
                      <Upload
                        title={t('client_review_image')}
                        accept="img"
                        onChange={(e) => {
                          setImageError(0);
                          handleFileUpload(e, 'Image');
                        }}
                      />
                      {imageError ? (
                        <p className="rizzui-input-error-text mt-0.5 text-xs text-red">
                          {t('client_review_image_required')}
                        </p>
                      ) : (
                        ''
                      )}
                      {(isImageData?.[0]?.thumbnail ||
                        isImageData?.[0]?.original) && (
                        <div className="relative mt-2 flex w-full items-center justify-center">
                          <img
                            src={
                              isImageData[0].thumbnail ||
                              isImageData[0].original
                            }
                            alt={t('client_review_preview_alt')}
                            className="h-auto w-48 rounded border border-gray-200 shadow-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setImage(null)}
                            className="absolute -right-2 -top-2 rounded-full border border-gray-300 bg-white p-1 shadow hover:bg-red-50"
                            title={t('client_review_remove_image')}
                          >
                            <PiXBold className="h-4 w-4 text-red-500" />
                          </button>
                        </div>
                      )}
                    </FormGroup>
                  </ModalFormTabPanelCard>
                </div>
              </ModalFormTabPanel>
            </ModalFormTabs>

            <ModalFormTabsFooter
              activeTab={activeTab}
              tabCount={REVIEW_TABS.length}
              onPrev={() => goToTab(activeTab - 1)}
              onNext={() => goToTab(activeTab + 1)}
 gate={stepGate}
              onCancel={closeModal}
              cancelLabel={t('client_review_cancel')}
              isLoading={isLoading || isPending}
              disabled={isLoading || isPending}
              submitLabel={
                initValues
                  ? t('client_review_update')
                  : t('client_review_create')
              }
            />
          </>
        );
      }}
    </Form>
  );
}
