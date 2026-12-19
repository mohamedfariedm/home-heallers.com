import dayjs from 'dayjs';
import 'dayjs/locale/ar';

function currentLocale() {
  if (typeof document !== 'undefined') {
    const lang = document.documentElement.getAttribute('lang') || '';
    if (lang.toLowerCase().startsWith('ar')) return 'ar';
  }
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/ar')) {
    return 'ar';
  }
  return 'en';
}

export function formatDate(
  date?: Date,
  format: string = 'DD MMM, YYYY'
): string {
  if (!date) return '';
  const parsed = dayjs(date);
  if (!parsed.isValid()) return '—';
  return parsed.locale(currentLocale()).format(format);
}

export function formatDateTime(
  value?: string | Date | null,
  format: string = 'DD MMM YYYY, hh:mm A'
): string {
  if (!value) return '—';
  const parsed = dayjs(value);
  if (!parsed.isValid()) return '—';
  return parsed.locale(currentLocale()).format(format);
}
