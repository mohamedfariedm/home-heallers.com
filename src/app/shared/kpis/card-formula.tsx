'use client';

import { useState } from 'react';
import Link from 'next/link';
import { PiFunctionBold, PiXBold } from 'react-icons/pi';
import { Modal } from '@/components/ui/modal';
import cn from '@/utils/class-names';

/** Explanation of one statistics card, shown behind "عرض المعادلة". */
export type CardFormula = {
  /** How the number is calculated. */
  how: string;
  /** Which records it is read from. */
  source: string;
  /** Which date the page range applies to. */
  dates: string;
  note?: string;
};

export type CardFormulaLink = { label: string; href: string };

interface CardFormulaProps {
  title: string;
  value?: React.ReactNode;
  formula: CardFormula;
  /** Lists to pick from when the number has no single list page. */
  links?: CardFormulaLink[];
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
}

/**
 * Button + popup. Render it next to the clickable card, never inside it:
 * React events bubble through the popup's portal and would open the card.
 */
export function CardFormulaPopup({
  title,
  value,
  formula,
  links,
  isOpen,
  onOpenChange,
  className,
}: CardFormulaProps) {
  const rows = [
    { label: 'طريقة الحساب', text: formula.how },
    { label: 'مصدر البيانات', text: formula.source },
    { label: 'فلتر التاريخ', text: formula.dates },
    ...(formula.note ? [{ label: 'ملاحظة', text: formula.note }] : []),
  ];

  return (
    <>
      <button
        type="button"
        onClick={() => onOpenChange(true)}
        className={cn(
          'inline-flex items-center gap-1 rounded-md border border-gray-200 bg-white px-2 py-1 text-[11px] font-medium text-gray-500 transition-colors hover:border-[#143087]/40 hover:text-[#143087] dark:border-gray-600 dark:bg-gray-800 dark:text-gray-400 dark:hover:text-blue-300',
          className
        )}
      >
        <PiFunctionBold className="h-3 w-3" />
        عرض المعادلة
      </button>

      <Modal isOpen={isOpen} onClose={() => onOpenChange(false)} customSize="520px">
        <div dir="rtl" className="px-6 pb-7 pt-5 text-right">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                <bdi>{title}</bdi>
              </h3>
              {value !== undefined ? (
                <p className="mt-1 text-2xl font-bold text-[#143087] dark:text-blue-300">
                  <bdi>{typeof value === 'number' ? value.toLocaleString() : value}</bdi>
                </p>
              ) : null}
            </div>
            <button
              type="button"
              aria-label="إغلاق"
              onClick={() => onOpenChange(false)}
              className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <PiXBold className="h-4 w-4" />
            </button>
          </div>

          <dl className="space-y-4">
            {rows.map((row) => (
              <div key={row.label}>
                <dt className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  {row.label}
                </dt>
                <dd className="mt-1 text-sm leading-6 text-gray-800 dark:text-gray-200">
                  {row.text}
                </dd>
              </div>
            ))}
          </dl>

          {links?.length ? (
            <div className="mt-5 border-t border-gray-100 pt-4 dark:border-gray-700">
              <p className="mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                افتح القائمة
              </p>
              <div className="flex flex-wrap gap-2">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="rounded-lg border border-[#143087]/30 px-3 py-1.5 text-sm font-medium text-[#143087] hover:bg-blue-50 dark:text-blue-300 dark:hover:bg-blue-900/20"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </Modal>
    </>
  );
}

/** Wraps a card with its formula button, anchored to the bottom end corner. */
export default function WithCardFormula({
  children,
  title,
  value,
  formula,
}: {
  children: React.ReactNode;
  title: string;
  value?: React.ReactNode;
  formula?: CardFormula;
}) {
  const [isOpen, setIsOpen] = useState(false);
  if (!formula) return <>{children}</>;

  return (
    <div className="relative h-full">
      {children}
      <CardFormulaPopup
        title={title}
        value={value}
        formula={formula}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        className="absolute bottom-3 end-4 z-20"
      />
    </div>
  );
}
