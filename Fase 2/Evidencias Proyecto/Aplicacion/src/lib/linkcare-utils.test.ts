import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateAge,
  formatChileanRut,
  formatTime,
  getCurrentMedicationStatus,
  isValidChileanRut,
  isValidEmail,
  isValidPersonName,
  isValidPhone,
  mapStatus,
  normalizeChileanRutInput,
} from './linkcare-utils.ts';

test('calculateAge valida fecha y considera si ya pasó el cumpleaños', () => {
  assert.equal(calculateAge('2000-11-11', new Date(2026, 10, 10)), 25);
  assert.equal(calculateAge('2000-11-09', new Date(2026, 10, 10)), 26);
  assert.equal(calculateAge('2027-01-01', new Date(2026, 10, 10)), null);
  assert.equal(calculateAge('2001-02-29', new Date(2026, 10, 10)), null);
  assert.equal(calculateAge('1906-11-10', new Date(2026, 10, 10)), 120);
  assert.equal(calculateAge('1905-11-10', new Date(2026, 10, 10)), null);
  assert.equal(calculateAge('1883-11-10', new Date(2026, 10, 10)), null);
});

test('valida nombre, correo, teléfono y RUT antes de guardar', () => {
  assert.equal(isValidPersonName('María José Pérez'), true);
  assert.equal(isValidPersonName('María 123'), false);
  assert.equal(isValidPersonName('A-'), false);
  assert.equal(isValidEmail('persona@ejemplo.cl'), true);
  assert.equal(isValidEmail('persona@ejemplo'), false);
  assert.equal(isValidPhone('+56 9 1234 5678'), true);
  assert.equal(isValidPhone('123'), false);
  assert.equal(isValidPhone('++56912345678'), false);
  assert.equal(isValidChileanRut('12.345.678-5'), true);
  assert.equal(isValidChileanRut('123456785'), true);
  assert.equal(isValidChileanRut('12.345.678-0'), false);
  assert.equal(isValidChileanRut('1.000.005-K'), true);
  assert.equal(isValidChileanRut('1000005k'), true);
  assert.equal(isValidChileanRut('1000005'), false);
  assert.equal(normalizeChileanRutInput('12.345.678-5'), '123456785');
  assert.equal(normalizeChileanRutInput('1.000.005-k'), '1000005K');
  assert.equal(formatChileanRut('1000005k'), '1.000.005-K');
  assert.equal(formatChileanRut('123456785'), '12.345.678-5');
  assert.equal(formatChileanRut('12.345.678-K'), '12.345.678-K');
});

test('formatTime convierte time sin zona a formato legible', () => {
  assert.equal(formatTime('08:00:00'), '8:00 AM');
  assert.equal(formatTime('21:00:00'), '9:00 PM');
});

test('mapStatus convierte estados del backend a etiquetas visuales', () => {
  assert.equal(mapStatus('administrado'), 'Tomado');
  assert.equal(mapStatus('pendiente'), 'Pendiente');
  assert.equal(mapStatus('aprobado'), 'Aprobado');
});

test('getCurrentMedicationStatus refleja una dosis reciente y respeta su frecuencia', () => {
  const now = Date.parse('2026-11-16T12:00:00.000Z');

  assert.equal(getCurrentMedicationStatus('aprobado', 8, '2026-11-16T08:00:00.000Z', now), 'administrado');
  assert.equal(getCurrentMedicationStatus('aprobado', 8, '2026-11-16T03:00:00.000Z', now), 'aprobado');
  assert.equal(getCurrentMedicationStatus('pendiente', 8, '2026-11-16T11:00:00.000Z', now), 'pendiente');
});
