export function localeRangeArrow(locale?: string) {
  if (locale) {
    return locale.toLowerCase().startsWith('ar') ? '←' : '→';
  }

  if (typeof document !== 'undefined') {
    const lang = document.documentElement.getAttribute('lang') || '';
    if (lang.toLowerCase().startsWith('ar')) return '←';
  }

  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/ar')) {
    return '←';
  }

  return '→';
}
