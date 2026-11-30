import {
  ChannelType,
  Client,
  Promotion,
  PromotionStatus,
} from '../types/commercial';

function getLocalTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TODAY_ISO = getLocalTodayISO();

export function formatPEN(amount: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatShortDate(isoDate: string): string {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const months = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
}

export function channelLabel(channel: ChannelType): string {
  if (channel === 'mayorista') return 'Al por Mayor';
  if (channel === 'minorista') return 'Al por Menor';
  return 'Mayor y Menor';
}

export function getPromotionStatus(
  startDate: string,
  endDate: string
): PromotionStatus {
  if (endDate < TODAY_ISO) return 'Vencida';
  if (startDate > TODAY_ISO) return 'Programada';
  return 'Activa';
}

export function getDaysRemaining(endDate: string): number {
  const todayMs = new Date(`${TODAY_ISO}T00:00:00`).getTime();
  const endMs = new Date(`${endDate}T00:00:00`).getTime();
  return Math.ceil((endMs - todayMs) / (1000 * 60 * 60 * 24));
}

export function normalizePeruPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('51') && digits.length >= 11) return digits;
  return `51${digits}`;
}

export function buildWhatsAppMessage(
  template: string,
  client: Client,
  promo: Promotion
): string {
  return template
    .replace(/\{cliente\}/g, client.name)
    .replace(/\{contacto\}/g, client.contactPerson || client.name)
    .replace(/\{promocion\}/g, promo.title)
    .replace(/\{codigo\}/g, promo.code)
    .replace(/\{descuento\}/g, String(promo.discountPct))
    .replace(/\{min_unidades\}/g, String(promo.minUnits))
    .replace(/\{fecha_inicio\}/g, formatShortDate(promo.startDate))
    .replace(/\{fecha_fin\}/g, formatShortDate(promo.endDate))
    .replace(
      /\{canal\}/g,
      client.channel === 'mayorista' ? 'al por mayor' : 'al por menor'
    );
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const cleanPhone = normalizePeruPhone(phone);
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export function exportToCSV(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [
      headers.map(escapeCell).join(','),
      ...rows.map((r) => r.map(escapeCell).join(',')),
    ].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
