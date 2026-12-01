import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { createElement, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { calculateAge, formatChileanRut, isValidChileanRut, isValidPersonName, isValidPhone, normalizeChileanRutInput } from '@/lib/linkcare-utils';
import { createPatientForCurrentUser } from '@/lib/linkcare-data';

const formatISODate = (date: Date): string => {
  const localDate = new Date(date.getTime() - (date.getTimezoneOffset() * 60000));
  return localDate.toISOString().slice(0, 10);
};

const parseISODate = (value: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;

  const parsedDate = new Date(`${value}T12:00:00`);
  if (Number.isNaN(parsedDate.getTime())) return null;

  return formatISODate(parsedDate) === value ? parsedDate : null;
};

export default function NewPatientScreen() {
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [principalDiagnosis, setPrincipalDiagnosis] = useState('');
  const [rut, setRut] = useState('');
  const [isRutFocused, setIsRutFocused] = useState(false);
  const [allergies, setAllergies] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [createdPatientId, setCreatedPatientId] = useState<string | null>(null);
  const earliestBirthDate = new Date();
  earliestBirthDate.setFullYear(earliestBirthDate.getFullYear() - 120);
  const minimumBirthDate = formatISODate(earliestBirthDate);

  const handleDateChange = (_event: unknown, selectedDate?: Date) => {
    setShowDatePicker(false);

    if (!selectedDate) {
      return;
    }

    setBirthDate(formatISODate(selectedDate));
  };

  const handleSave = async () => {
    setErrorMessage('');
    const parsedDate = parseISODate(birthDate);
    const missingFields = [
      !name.trim() ? 'nombre completo' : null,
      !birthDate ? 'fecha de nacimiento' : null,
    ].filter((field): field is string => field !== null);

    if (missingFields.length > 0) {
      setErrorMessage(`Completa los campos obligatorios: ${missingFields.join(' y ')}.`);
      return;
    }

    if (!isValidPersonName(name)) {
      setErrorMessage('El nombre debe tener entre 2 y 100 letras; puedes usar espacios, guiones y apóstrofes.');
      return;
    }

    if (!parsedDate) {
      setErrorMessage('Selecciona una fecha de nacimiento válida.');
      return;
    }

    if (calculateAge(birthDate) === null) {
      setErrorMessage('La edad debe estar entre 0 y 120 años.');
      return;
    }

    if (rut.trim() && !isValidChileanRut(rut)) {
      setErrorMessage('Revisa el RUT ingresado.');
      return;
    }

    if (emergencyContact.trim() && !isValidPhone(emergencyContact)) {
      setErrorMessage('Ingresa entre 8 y 15 dígitos para el contacto de emergencia.');
      return;
    }

    setIsSaving(true);
    try {
      const result = await createPatientForCurrentUser({
        nombre: name,
        fechaNacimiento: birthDate,
        diagnosticoPrincipal: principalDiagnosis,
        rut: formatChileanRut(rut),
        alergias: allergies,
        contactoEmergencia: emergencyContact,
      });

      if (!result.success || !result.patientId) {
        setErrorMessage(result.error ?? 'No se pudo registrar el paciente. Intenta nuevamente.');
        return;
      }

      setCreatedPatientId(result.patientId);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'No se pudo registrar el paciente.');
    } finally {
      setIsSaving(false);
    }
  };

  const datePickerValue = birthDate ? parseISODate(birthDate) ?? new Date() : new Date();

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.screen} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Volver a pacientes">
              <Text style={styles.backText}>←</Text>
            </Pressable>
            <View>
              <Text style={styles.eyebrow}>FICHA CLÍNICA</Text>
              <Text style={styles.title}>Nuevo paciente</Text>
            </View>
          </View>

          <View style={styles.form}>
            <Text style={styles.intro}>Datos básicos del paciente</Text>
            {errorMessage ? <Text style={styles.errorBox} accessibilityRole="alert">{errorMessage}</Text> : null}
            <Text style={styles.label}>Nombre completo *</Text>
            <TextInput value={name} onChangeText={setName} style={styles.input} placeholder="Nombre y apellidos" autoCapitalize="words" maxLength={100} accessibilityLabel="Nombre completo del paciente" />

            <Text style={styles.label}>Fecha de nacimiento *</Text>
            {Platform.OS === 'web' ? (
              createElement('input', {
                type: 'date',
                value: birthDate,
                min: minimumBirthDate,
                max: formatISODate(new Date()),
                onChange: (event) => setBirthDate(event.currentTarget.value),
                'aria-label': 'Fecha de nacimiento',
                style: {
                  height: 48,
                  width: '100%',
                  boxSizing: 'border-box',
                  border: '1px solid #94A3B8',
                  borderRadius: 10,
                  padding: '0 13px',
                  marginBottom: 15,
                  color: '#0F172A',
                  backgroundColor: '#fff',
                  fontSize: 15,
                },
              })
            ) : (
              <>
                <Pressable style={[styles.input, styles.dateButton]} onPress={() => setShowDatePicker(true)} accessibilityRole="button" accessibilityLabel="Seleccionar fecha de nacimiento">
                  <Text style={[styles.dateText, !birthDate && styles.placeholderText]}>{birthDate || 'Selecciona la fecha'}</Text>
                </Pressable>
                {showDatePicker && (
                  <DateTimePicker
                    value={datePickerValue}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    minimumDate={earliestBirthDate}
                    maximumDate={new Date()}
                    onChange={handleDateChange}
                  />
                )}
              </>
            )}

            <Text style={styles.label}>Diagnóstico principal</Text>
            <TextInput value={principalDiagnosis} onChangeText={setPrincipalDiagnosis} style={styles.input} placeholder="Opcional" accessibilityLabel="Diagnóstico principal del paciente" />

            <Text style={styles.label}>RUT</Text>
            <TextInput
              value={isRutFocused ? rut : formatChileanRut(rut)}
              onChangeText={(value) => setRut(normalizeChileanRutInput(value))}
              onFocus={() => setIsRutFocused(true)}
              onBlur={() => setIsRutFocused(false)}
              style={styles.input}
              placeholder="Ingresa sin puntos ni guion"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={12}
              accessibilityLabel="RUT del paciente"
            />

            <Text style={styles.label}>Alergias</Text>
            <TextInput value={allergies} onChangeText={setAllergies} style={styles.input} placeholder="Sin alergias conocidas" accessibilityLabel="Alergias del paciente" />

            <Text style={styles.label}>Contacto de emergencia</Text>
            <TextInput value={emergencyContact} onChangeText={setEmergencyContact} style={styles.input} placeholder="Teléfono de contacto" keyboardType="phone-pad" maxLength={20} accessibilityLabel="Contacto de emergencia" />

            <Pressable style={[styles.primaryButton, isSaving && styles.disabledButton]} onPress={handleSave} disabled={isSaving} accessibilityRole="button" accessibilityLabel={isSaving ? 'Guardando paciente' : 'Registrar paciente'}>
              <Text style={styles.primaryText}>{isSaving ? 'Guardando...' : 'Registrar paciente'}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <Modal
        visible={createdPatientId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (createdPatientId) {
            router.replace({ pathname: '/qr-patient-summary' as any, params: { patientId: createdPatientId } });
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard} accessibilityViewIsModal>
            <Text style={styles.modalTitle} accessibilityRole="alert">Paciente creado</Text>
            <Text style={styles.modalMessage}>La ficha quedó registrada y vinculada. Ya puedes compartir su código QR.</Text>
            <Pressable
              style={styles.primaryButton}
              onPress={() => {
                if (!createdPatientId) return;
                router.replace({ pathname: '/qr-patient-summary' as any, params: { patientId: createdPatientId } });
              }}
              accessibilityRole="button"
              accessibilityLabel="Ver ficha y código QR del paciente"
            >
              <Text style={styles.primaryText}>Ver ficha y código QR</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F0F4F8' },
  flex: { flex: 1 },
  screen: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 32, paddingBottom: 36 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  backButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  backText: { color: '#023047', fontSize: 20, fontWeight: '700' },
  eyebrow: { color: '#006B73', fontSize: 10, fontWeight: '800', letterSpacing: 0.8, marginBottom: 2 },
  title: { color: '#023047', fontSize: 25, fontWeight: '800' },
  form: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: '#DCEAF1', padding: 19 },
  errorBox: { backgroundColor: '#FEF2F2', borderColor: '#FECACA', borderWidth: 1, borderRadius: 12, color: '#B91C1C', fontSize: 13, fontWeight: '600', marginBottom: 14, paddingHorizontal: 12, paddingVertical: 10 },
  intro: { color: '#023047', fontSize: 17, fontWeight: '800', marginBottom: 18 },
  label: { color: '#334155', fontSize: 13, fontWeight: '800', marginBottom: 7 },
  input: { minHeight: 49, borderWidth: 1, borderColor: '#DCEAF1', borderRadius: 12, paddingHorizontal: 13, marginBottom: 15, color: '#023047', backgroundColor: '#F8FAFC', justifyContent: 'center' },
  dateButton: { alignItems: 'flex-start' },
  dateText: { color: '#0F172A', fontSize: 15 },
  placeholderText: { color: '#64748B' },
  primaryButton: { minHeight: 52, backgroundColor: '#006B73', borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginTop: 5 },
  modalOverlay: { flex: 1, justifyContent: 'center', backgroundColor: 'rgba(2, 48, 71, 0.55)', padding: 24 },
  modalCard: { backgroundColor: '#fff', borderRadius: 20, padding: 24 },
  modalTitle: { color: '#023047', fontSize: 21, fontWeight: '800', marginBottom: 10 },
  modalMessage: { color: '#475569', fontSize: 15, lineHeight: 22, marginBottom: 18 },
  disabledButton: { opacity: 0.65 },
  primaryText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
