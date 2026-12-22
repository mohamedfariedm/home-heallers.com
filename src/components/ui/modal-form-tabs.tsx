'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import toast from 'react-hot-toast';
import { PiCaretLeft, PiCaretRight } from 'react-icons/pi';
import { Tabs, TabList, Tab, TabPanels, TabPanel } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import cn from '@/utils/class-names';
import { useTranslation } from 'react-i18next';
import { translateUiString } from '@/utils/translate-ui-string';

export type ModalFormTabItem = {
  id: string;
  label: string;
  icon?: React.ComponentType<{ className?: string }>;
  hasError?: boolean;
};

export type TabStepGate = {
  /** True while the form is being created: tabs must be completed in order. */
  enabled: boolean;
  /** Tab strip clicks are ignored while gated; use Next / Previous. */
  onTabChange: (index: number) => void;
  /** Validates the current tab, then moves to the next one when it passes. */
  next: (methods?: ReturnType<typeof useFormContext> | null) => Promise<void>;
  isValidating: boolean;
};

type UseTabStepGateOptions = {
  /** Pass `!initValues` (create only). Edit forms keep free navigation. */
  enabled: boolean;
  tabs: ReadonlyArray<{ id: string }>;
  /** The form's own per-tab error check (the one that drives the red dots). */
  tabHasErrors?: (tabId: any, errors: any) => boolean;
  /** For forms without react-hook-form: return true when the tab is complete. */
  validateStep?: (tabIndex: number) => boolean | Promise<boolean>;
  activeTab: number;
  setActiveTab: (index: number) => void;
};

/**
 * Step-by-step create flow. On create only the current tab is open: Next validates
 * it and unlocks the following one. On edit (`enabled` false) nothing changes.
 */
export function useTabStepGate({
  enabled,
  tabs,
  tabHasErrors,
  validateStep,
  activeTab,
  setActiveTab,
}: UseTabStepGateOptions): TabStepGate {
  const { t: formsT } = useTranslation('forms');
  const [maxStep, setMaxStep] = useState(0);
  const [isValidating, setIsValidating] = useState(false);

  // A submit error (or any caller) must never land on a tab that isn't unlocked yet.
  useEffect(() => {
    if (enabled && activeTab > maxStep) setActiveTab(maxStep);
  }, [enabled, activeTab, maxStep, setActiveTab]);

  const onTabChange = useCallback(
    (index: number) => {
      if (!enabled) setActiveTab(index);
    },
    [enabled, setActiveTab]
  );

  const next = useCallback(
    async (methods?: ReturnType<typeof useFormContext> | null) => {
      if (activeTab >= tabs.length - 1) return;
      if (!enabled) {
        setActiveTab(activeTab + 1);
        return;
      }

      setIsValidating(true);
      try {
        let ok = true;
        if (validateStep) {
          ok = await validateStep(activeTab);
        } else if (methods && tabHasErrors) {
          await methods.trigger();
          const errors: Record<string, unknown> =
            (methods.control as any)?._formState?.errors ?? {};
          const tabId = tabs[activeTab].id;
          ok = !tabHasErrors(tabId, errors);
          // Validation covers the whole form; only this tab's errors should show now.
          Object.keys(errors).forEach((key) => {
            if (!tabHasErrors(tabId, { [key]: errors[key] })) {
              methods.clearErrors(key as any);
            }
          });
        }

        if (!ok) {
          toast.error(
            translateUiString(
              'Please complete the required fields on this tab first.',
              formsT
            )
          );
          return;
        }
        setMaxStep((m) => Math.max(m, activeTab + 1));
        setActiveTab(activeTab + 1);
      } finally {
        setIsValidating(false);
      }
    },
    [enabled, tabs, tabHasErrors, validateStep, activeTab, setActiveTab]
  );

  return { enabled, onTabChange, next, isValidating };
}

/** Keeps only the errors that belong to one tab (for forms that validate by hand). */
export function scopeErrorsToTab<T extends Record<string, unknown>>(
  tabId: string,
  errors: T,
  tabHasErrors: (tabId: any, errors: any) => boolean
): Partial<T> {
  const scoped: Partial<T> = {};
  (Object.keys(errors) as Array<keyof T>).forEach((key) => {
    if (tabHasErrors(tabId, { [key]: errors[key] })) scoped[key] = errors[key];
  });
  return scoped;
}

/** Outer form class: tall modal so tab panels fit with less inner scroll */
export const modalFormTabsClassName =
  'flex h-[92vh] max-h-[92vh] flex-col overflow-hidden';

export function ModalFormTabPanelCard({
  title,
  description,
  children,
  className,
  contentClassName,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  const { t } = useTranslation('forms');
  return (
    <div
      className={cn(
        'rounded-xl border border-gray-200 bg-gray-50/50 p-5 dark:border-gray-300 dark:bg-gray-100/40',
        className
      )}
    >
      <div className="mb-4 border-b border-gray-200 pb-3 dark:border-gray-300">
        <h5 className="text-sm font-semibold text-gray-900">
          {translateUiString(title, t)}
        </h5>
        {description ? (
          <p className="mt-1 text-xs text-gray-500">
            {translateUiString(description, t)}
          </p>
        ) : null}
      </div>
      <div className={cn('grid gap-4 sm:grid-cols-2', contentClassName)}>
        {children}
      </div>
    </div>
  );
}

type ModalFormTabsProps = {
  tabs: ModalFormTabItem[];
  activeTab: number;
  onTabChange: (index: number) => void;
  children: React.ReactNode;
  className?: string;
  gate?: TabStepGate;
};

/** Tab strip + scrollable panel area. Pass TabPanel children via TabPanels children. */
export function ModalFormTabs({
  tabs,
  activeTab,
  onTabChange,
  children,
  className,
  gate,
}: ModalFormTabsProps) {
  const { t: formsT } = useTranslation('forms');
  const gated = Boolean(gate?.enabled);
  return (
    <Tabs
      selectedIndex={activeTab}
      onChange={gated ? gate!.onTabChange : onTabChange}
      className={cn('flex min-h-0 flex-1 flex-col', className)}
    >
      <div className="shrink-0 border-b border-gray-200 bg-white px-6">
        <TabList className="inline-flex w-full justify-start gap-1 overflow-x-auto border-0 p-0">
          {tabs.map((tab, index) => {
            const Icon = tab.icon;
            return (
              <Tab
                key={tab.id}
                disabled={gated && index !== activeTab}
                className={({ selected }: { selected: boolean }) =>
                  cn(
                    'relative flex shrink-0 items-center gap-2 rounded-t-lg px-4 py-3 text-sm font-medium outline-none transition-all',
                    selected
                      ? 'border-b-2 border-[#143087] bg-blue-50/60 text-[#143087]'
                      : gated
                        ? 'cursor-not-allowed text-gray-400'
                        : 'text-gray-600 hover:bg-blue-50/40 hover:text-[#143087]'
                  )
                }
              >
                {Icon ? <Icon className="h-4 w-4" /> : null}
                {translateUiString(tab.label, formsT)}
                {tab.hasError ? (
                  <span className="absolute right-1 top-2 h-2 w-2 rounded-full bg-red-500" />
                ) : null}
              </Tab>
            );
          })}
        </TabList>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
        <TabPanels>{children}</TabPanels>
      </div>
    </Tabs>
  );
}

export function ModalFormTabPanel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <TabPanel unmount={false} className={cn('outline-none', className)}>
      {children}
    </TabPanel>
  );
}

type ModalFormTabsFooterProps = {
  activeTab: number;
  tabCount: number;
  onPrev: () => void;
  onNext: () => void;
  submitLabel: React.ReactNode;
  cancelLabel?: React.ReactNode;
  isLoading?: boolean;
  disabled?: boolean;
  onCancel?: () => void;
  gate?: TabStepGate;
};

export function ModalFormTabsFooter({
  activeTab,
  tabCount,
  onPrev,
  onNext,
  submitLabel,
  cancelLabel,
  isLoading,
  disabled,
  onCancel,
  gate,
}: ModalFormTabsFooterProps) {
  const { t } = useTranslation();
  const { t: formsT } = useTranslation('forms');
  const methods = useFormContext();
  const gated = Boolean(gate?.enabled);
  const isLast = activeTab === tabCount - 1;
  const resolvedCancelLabel =
    typeof cancelLabel === 'string'
      ? translateUiString(cancelLabel, formsT)
      : (cancelLabel ?? t('shared_cancel', 'Cancel'));
  const resolvedSubmitLabel =
    typeof submitLabel === 'string'
      ? translateUiString(submitLabel, formsT)
      : submitLabel;
  // While creating, save only appears on the last step and Next is the primary action before it.
  const showSubmit = !gated || isLast;
  const handleNext = () => {
    if (gated) void gate!.next(methods);
    else onNext();
  };

  return (
    <div className="flex shrink-0 items-center justify-between border-t border-gray-100 bg-gray-50/80 px-6 py-4">
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={activeTab === 0}
          onClick={onPrev}
          className="border-gray-200 hover:border-[#143087]/40 hover:text-[#143087]"
        >
          <PiCaretLeft className="me-1 h-4 w-4 rtl:rotate-180" />
          {t('shared_previous', 'Previous')}
        </Button>
        {!gated ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isLast}
            onClick={handleNext}
            className="border-gray-200 hover:border-[#143087]/40 hover:text-[#143087]"
          >
            {t('shared_next', 'Next')}
            <PiCaretRight className="ms-1 h-4 w-4 rtl:rotate-180" />
          </Button>
        ) : null}
      </div>
      <div className="flex gap-3">
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="border-gray-200 hover:border-[#143087]/40 hover:text-[#143087]"
          >
            {resolvedCancelLabel}
          </Button>
        ) : null}
        {gated && !isLast ? (
          <Button
            type="button"
            onClick={handleNext}
            isLoading={gate!.isValidating}
            className="bg-[#143087] hover:bg-[#0F2466]"
          >
            {t('shared_next', 'Next')}
            <PiCaretRight className="ms-1 h-4 w-4 rtl:rotate-180" />
          </Button>
        ) : null}
        {showSubmit ? (
          <Button
            type="submit"
            isLoading={isLoading}
            disabled={disabled}
            className="bg-[#143087] hover:bg-[#0F2466]"
          >
            {resolvedSubmitLabel}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
