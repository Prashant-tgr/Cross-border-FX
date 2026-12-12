declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export type GA4EventName =
  | 'sign_up'
  | 'login'
  | 'generate_lead'
  | 'form_start';

export function trackGA4Event(
  eventName: GA4EventName,
  parameters: Record<string, string | number | boolean> = {},
): void {
  if (typeof window === 'undefined') return;

  try {
    if (typeof window.gtag === 'function') {
      window.gtag('event', eventName, parameters);
    } else if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event: eventName, ...parameters });
    }
  } catch {
    // Analytics must never affect application behavior.
  }
}

export function trackGA4EventOnce(
  eventName: GA4EventName,
  sessionKey: string,
): boolean {
  if (typeof window === 'undefined') return false;

  try {
    if (sessionStorage.getItem(sessionKey) === '1') return false;
    sessionStorage.setItem(sessionKey, '1');
  } catch {
    // Continue tracking when session storage is unavailable.
  }

  trackGA4Event(eventName);
  return true;
}
