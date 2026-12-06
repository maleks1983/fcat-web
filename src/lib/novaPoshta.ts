/** Nova Poshta tracking page of a waybill (the site expects the number base64-encoded and reversed). */
export function novaPoshtaUrl(trackingNumber: number | string | null | undefined): string | null {
  const digits = String(trackingNumber ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const encoded = btoa(digits).replace(/=+$/g, '').split('').reverse().join('');
  return `https://tracking.novaposhta.ua/#/uk/${encoded}`;
}
