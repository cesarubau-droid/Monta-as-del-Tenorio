/**
 * Server-side logic for reservation and contact requests.
 *
 * Flow: form → API → Telegram notice to the owners → they contact the customer.
 * WhatsApp is optional for the customer; the 30% deposit is paid with PayPal.
 */
import { cabins, tours } from '../data/offer';
import { whatsappUrl } from '../data/site';
import type { Lang } from '../i18n/routes';

export type InquiryType = 'reservation' | 'contact';
export type Fields = Record<string, string | string[]>;
export type Errors = Record<string, string>;

const CABIN_VALUES = [...cabins.map((c) => c.slug), 'any', 'none'];
const TOUR_VALUES = tours.map((t) => t.slug);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const str = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export interface Reservation {
  type: 'reservation';
  lang: Lang;
  name: string;
  email: string;
  phone: string;
  country: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  cabin: string;
  tours: string[];
  breakfast: boolean;
  message: string;
}
export interface Contact {
  type: 'contact';
  lang: Lang;
  name: string;
  email: string;
  phone: string;
  message: string;
}

/** Today in Costa Rica (UTC-6), as YYYY-MM-DD. */
function todayCR(): string {
  return new Date(Date.now() - 6 * 3600_000).toISOString().slice(0, 10);
}

export function parseInquiry(raw: Fields): { data?: Reservation | Contact; errors: Errors; spam: boolean } {
  const errors: Errors = {};
  const spam = str(raw.website) !== ''; // honeypot
  const type = raw.type === 'contact' ? 'contact' : 'reservation';
  const lang: Lang = raw.lang === 'es' ? 'es' : 'en';
  const name = str(raw.name, 100);
  const email = str(raw.email, 200).toLowerCase();
  const consent = ['on', 'true', '1', 'yes'].includes(str(raw.consent));

  if (name.length < 2) errors.name = 'required';
  if (!email) errors.email = 'required';
  else if (!EMAIL_RE.test(email)) errors.email = 'email';
  if (!consent) errors.consent = 'consent';

  const phone = str(raw.phone, 40);
  const digits = phone.replace(/\D/g, '');

  if (type === 'contact') {
    const message = str(raw.message, 2000);
    if (message.length < 2) errors.message = 'required';
    if (phone && (digits.length < 7 || digits.length > 15 || /[^\d\s+()\-.]/.test(phone))) errors.phone = 'phone';
    return { data: Object.keys(errors).length ? undefined : { type, lang, name, email, phone, message }, errors, spam };
  }

  if (!phone) errors.phone = 'required';
  else if (digits.length < 7 || digits.length > 15 || /[^\d\s+()\-.]/.test(phone)) errors.phone = 'phone';

  const cabin = CABIN_VALUES.includes(str(raw.cabin)) ? str(raw.cabin) : 'any';
  const checkIn = str(raw.checkIn, 10);
  const checkOut = str(raw.checkOut, 10);
  const today = todayCR();
  if (!DATE_RE.test(checkIn)) errors.checkIn = 'required';
  else if (checkIn < today) errors.checkIn = 'past';
  if (cabin !== 'none') {
    if (!DATE_RE.test(checkOut)) errors.checkOut = 'required';
    else if (!errors.checkIn && checkOut <= checkIn) errors.checkOut = 'dates';
  }

  const adults = Math.min(Math.max(parseInt(str(raw.adults, 3), 10) || 0, 0), 30);
  const children = Math.min(Math.max(parseInt(str(raw.children, 3), 10) || 0, 0), 30);
  if (adults < 1) errors.adults = 'guests';

  const tourList = (Array.isArray(raw.tours) ? raw.tours : raw.tours ? [raw.tours] : [])
    .map((x) => str(x, 30))
    .filter((x) => TOUR_VALUES.includes(x));

  const data: Reservation = {
    type,
    lang,
    name,
    email,
    phone,
    country: str(raw.country, 60),
    checkIn,
    checkOut: cabin === 'none' ? '' : checkOut,
    adults,
    children,
    cabin,
    tours: [...new Set(tourList)],
    breakfast: ['on', 'true', '1', 'yes'].includes(str(raw.breakfast)),
    message: str(raw.message, 2000),
  };
  return { data: Object.keys(errors).length ? undefined : data, errors, spam };
}

/** Contact details sent with a cart (same rules as the reservation form). */
export function parseCustomer(raw: Fields): { data?: { lang: Lang; name: string; email: string; phone: string; country: string; message: string }; errors: Errors; spam: boolean } {
  const errors: Errors = {};
  const spam = str(raw.website) !== '';
  const lang: Lang = raw.lang === 'es' ? 'es' : 'en';
  const name = str(raw.name, 100);
  const email = str(raw.email, 200).toLowerCase();
  const phone = str(raw.phone, 40);
  const digits = phone.replace(/\D/g, '');
  if (name.length < 2) errors.name = 'required';
  if (!email) errors.email = 'required';
  else if (!EMAIL_RE.test(email)) errors.email = 'email';
  if (!phone) errors.phone = 'required';
  else if (digits.length < 7 || digits.length > 15 || /[^\d\s+()\-.]/.test(phone)) errors.phone = 'phone';
  if (!['on', 'true', '1', 'yes'].includes(str(raw.consent))) errors.consent = 'consent';
  const data = { lang, name, email, phone, country: str(raw.country, 60), message: str(raw.message, 2000) };
  return { data: Object.keys(errors).length ? undefined : data, errors, spam };
}

export function makeReference(): string {
  const d = new Date(Date.now() - 6 * 3600_000).toISOString().slice(2, 10).replace(/-/g, '');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `MT-${d}-${rand}`;
}

/** Notice for the owners, in Spanish. */
export function inquiryNotice(ref: string, d: Reservation | Contact): string[] {
  const lines = [
    d.type === 'contact' ? '✉️ Nuevo mensaje de contacto' : '🏡 Nueva solicitud de reserva',
    `Referencia: ${ref}`,
    ...customerNotice(d),
  ];
  if (d.type === 'reservation') {
    lines.push(
      `Fechas: ${d.checkIn}${d.checkOut ? ` → ${d.checkOut}` : ''}`,
      `Personas: ${d.adults} adultos, ${d.children} niños`,
      `Cabaña: ${d.cabin}`,
      `Tours: ${d.tours.join(', ') || 'ninguno'}`,
    );
  }
  return d.message ? [...lines, '', d.message] : lines;
}

/** How to reach the customer, shared by every notice. */
export function customerNotice(c: { lang: Lang; name: string; email: string; phone: string; country?: string }): string[] {
  return [
    `Nombre: ${c.name}`,
    c.phone && `Teléfono: ${c.phone}`,
    `Correo: ${c.email}`,
    c.country && `País: ${c.country}`,
    `Idioma: ${c.lang === 'es' ? 'español' : 'inglés'}`,
  ].filter((l): l is string => Boolean(l));
}

const plural = (n: number, [one, many]: string[]) => (n === 1 ? one : many);

/** Pre-filled WhatsApp message so the conversation starts with all details. */
export function reservationWhatsapp(ref: string, r: Reservation): string | null {
  const es = r.lang === 'es';
  const cabinName =
    r.cabin === 'any' ? (es ? 'Aún no sé' : 'Not sure yet')
    : r.cabin === 'none' ? (es ? 'Sin hospedaje (solo tours)' : 'No lodging (tours only)')
    : cabins.find((c) => c.slug === r.cabin)?.name[r.lang] ?? r.cabin;
  const tourNames = r.tours.map((s) => tours.find((t) => t.slug === s)?.name[r.lang] ?? s);
  const lines = [
    es
      ? `¡Hola Montañas del Tenorio! Acabo de enviar una solicitud de reserva (ref. ${ref}).`
      : `Hi Montañas del Tenorio! I just sent a reservation request (ref. ${ref}).`,
    `• ${es ? 'Nombre' : 'Name'}: ${r.name}`,
    r.checkOut
      ? `• ${es ? 'Fechas' : 'Dates'}: ${r.checkIn} → ${r.checkOut}`
      : `• ${es ? 'Fecha' : 'Date'}: ${r.checkIn}`,
    `• ${es ? 'Personas' : 'Guests'}: ${r.adults} ${plural(r.adults, es ? ['adulto', 'adultos'] : ['adult', 'adults'])}${r.children ? `, ${r.children} ${plural(r.children, es ? ['niño', 'niños'] : ['child', 'children'])}` : ''}`,
    `• ${es ? 'Cabaña' : 'Cabin'}: ${cabinName}`,
    tourNames.length ? `• Tours: ${tourNames.join(', ')}` : '',
    r.breakfast ? `• ${es ? 'Desayuno: sí' : 'Breakfast: yes'}` : '',
    es ? '¿Me confirman la disponibilidad?' : 'Could you confirm availability?',
  ].filter(Boolean);
  return whatsappUrl(lines.join('\n'));
}

/* Best-effort rate limit per serverless instance (5 requests / 10 min / IP).
 * For stronger protection use Cloudflare rate limiting rules or Turnstile. */
const WINDOW = 600_000;
const MAX_IPS = 5000;
const hits = new Map<string, number[]>();
export function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW);
  recent.push(now);
  hits.delete(ip); // re-insert so the Map stays ordered by last activity
  hits.set(ip, recent);
  if (hits.size > MAX_IPS) {
    // Drop expired entries, then the least recently seen IPs — never wipe everyone's counters.
    for (const [key, times] of hits) if (now - times[times.length - 1] >= WINDOW) hits.delete(key);
    for (const key of hits.keys()) {
      if (hits.size <= MAX_IPS) break;
      hits.delete(key);
    }
  }
  return recent.length > 5;
}

