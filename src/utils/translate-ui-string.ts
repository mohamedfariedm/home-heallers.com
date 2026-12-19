import type { ReactNode } from 'react';
import type { TFunction } from 'i18next';

const ARABIC = /[\u0600-\u06FF]/;

export function uiStringKey(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

export function translateUiString(
  value: string,
  t: TFunction
): string {
  const trimmed = value.trim();
  if (!trimmed || ARABIC.test(trimmed) || !/[A-Za-z]/.test(trimmed)) {
    return value;
  }

  const required = /\s*\*$/.test(trimmed);
  const core = required ? trimmed.replace(/\s*\*$/, '') : trimmed;
  const key = uiStringKey(core);
  if (!key) return value;

  const translated = t(key, { defaultValue: '' });
  if (!translated) return value;
  return required ? `${translated} *` : translated;
}

export function translateUiNode(
  value: ReactNode,
  t: TFunction
): ReactNode {
  if (typeof value === 'string') return translateUiString(value, t);
  return value;
}
