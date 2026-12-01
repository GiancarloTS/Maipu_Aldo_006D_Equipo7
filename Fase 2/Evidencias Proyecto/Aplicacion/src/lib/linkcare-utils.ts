export type VisualMedicationStatus = 'Tomado' | 'Pendiente' | 'Aprobado' | 'Revisión';

export function isValidPersonName(value: string): boolean {
  const name = value.trim();
  return name.length >= 2
    && name.length <= 100
    && (name.match(/\p{L}/gu)?.length ?? 0) >= 2
    && /^\p{L}[\p{L}\p{M} .'-]*$/u.test(name);
}

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= 254
    && /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(email);
}

export function isValidPhone(value: string): boolean {
  const phone = value.trim();
  const digits = phone.replace(/\D/g, '');
  return /^\+?[\d\s().-]+$/.test(phone) && digits.length >= 8 && digits.length <= 15;
}

export function isValidChileanRut(value: string): boolean {
  const rut = value.replace(/[.\s-]/g, '').toUpperCase();
  if (!/^\d{7,8}[0-9K]$/.test(rut)) return false;

  const body = rut.slice(0, -1);
  let multiplier = 2;
  let sum = 0;
  for (let index = body.length - 1; index >= 0; index -= 1) {
    sum += Number(body[index]) * multiplier;
    multiplier = multiplier === 7 ? 2 : multiplier + 1;
  }

  const remainder = 11 - (sum % 11);
  const verifier = remainder === 11 ? '0' : remainder === 10 ? 'K' : String(remainder);
  return rut.endsWith(verifier);
}

export function normalizeChileanRutInput(value: string): string {
  return value.replace(/[^0-9K]/gi, '').toUpperCase().slice(0, 9);
}

export function formatChileanRut(value: string): string {
  const compact = normalizeChileanRutInput(value);
  const bodyLength = compact.length >= 9 ? 8 : compact.length === 8 ? 7 : compact.length;
  const body = compact.slice(0, bodyLength);
  const verifier = compact.slice(bodyLength);
  const formattedBody = body.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return verifier ? `${formattedBody}-${verifier}` : formattedBody;
}

export function calculateAge(birthDate?: string | null, today = new Date()): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return null;

  const [year, month, day] = birthDate.split('-').map(Number);
  const parsedDate = new Date(year, month - 1, day);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.getFullYear() !== year || parsedDate.getMonth() !== month - 1 || parsedDate.getDate() !== day) {
    return null;
  }

  let age = today.getFullYear() - year;
  if (today.getMonth() < month - 1 || (today.getMonth() === month - 1 && today.getDate() < day)) {
    age -= 1;
  }

  return age >= 0 && age <= 120 ? age : null;
}

export function formatTime(value?: string | null): string {
  if (!value) return 'Sin horario';

  const [hourValue, minuteValue] = value.split(':');
  const hour = Number(hourValue ?? 0);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const normalizedHour = hour % 12 || 12;

  return `${normalizedHour}:${minuteValue ?? '00'} ${suffix}`;
}

export function mapStatus(rawStatus?: string | null): VisualMedicationStatus {
  switch (rawStatus) {
    case 'administrado':
      return 'Tomado';
    case 'pendiente':
      return 'Pendiente';
    case 'aprobado':
      return 'Aprobado';
    case 'revision':
      return 'Revisión';
    case 'revisión':
      return 'Revisión';
    default:
      return 'Pendiente';
  }
}

export function getCurrentMedicationStatus(
  status: string,
  frequencyHours: number,
  lastAdministration?: string | null,
  now = Date.now(),
): string {
  if (status !== 'aprobado' || !lastAdministration || !Number.isFinite(frequencyHours) || frequencyHours <= 0) {
    return status;
  }

  const administeredAt = Date.parse(lastAdministration);
  const doseIntervalMs = frequencyHours * 60 * 60 * 1000;
  return Number.isFinite(administeredAt) && now < administeredAt + doseIntervalMs
    ? 'administrado'
    : status;
}
