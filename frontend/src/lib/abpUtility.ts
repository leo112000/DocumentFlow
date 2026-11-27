import AppConsts from './appconst';

declare global {
  interface Window {
    abp: any;
  }
}

export function getAbp(): any {
  return window.abp;
}

export function L(key: string, sourceName?: string): string {
  const abp = getAbp();
  if (!abp?.localization?.localize) {
    return key;
  }
  const source = sourceName || AppConsts.localization.defaultLocalizationSourceName;
  const localized = abp.localization.localize(key, source);
  // Fallback if localization source name differs from template
  if (localized === key && source !== 'AbpProjectName') {
    const fallback = abp.localization.localize(key, 'AbpProjectName');
    if (fallback && fallback !== key) {
      return fallback;
    }
  }
  return localized || key;
}

export function Lf(key: string, ...args: (string | number)[]): string {
  let text = L(key);
  args.forEach((arg, idx) => {
    text = text.replace(`{${idx}}`, String(arg));
  });
  return text;
}

export function isGranted(permissionName: string): boolean {
  if (!permissionName) return true;
  const abp = getAbp();
  return Boolean(abp?.auth?.isGranted?.(permissionName));
}

export function deepExtend<T extends Record<string, any>>(target: T, ...sources: any[]): T {
  for (const source of sources) {
    if (!source || typeof source !== 'object') continue;
    for (const key of Object.keys(source)) {
      const val = source[key];
      if (val && typeof val === 'object' && !Array.isArray(val)) {
        if (!target[key] || typeof target[key] !== 'object') {
          (target as any)[key] = {};
        }
        deepExtend((target as any)[key], val);
      } else {
        (target as any)[key] = val;
      }
    }
  }
  return target;
}

export function setDefaultLocalizationCookie() {
  const abp = getAbp();
  if (!abp?.utils?.getCookieValue('Abp.Localization.CultureName')) {
    const language = navigator.language || 'en';
    abp?.utils?.setCookieValue(
      'Abp.Localization.CultureName',
      language,
      new Date(Date.now() + 5 * 365 * 86400000),
      abp.appPath
    );
  }
}
