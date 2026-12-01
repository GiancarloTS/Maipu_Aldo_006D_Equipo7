import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';

import { AuthFormSkeleton } from '@/components/ui/skeleton';
import { RoleColors } from '@/constants/theme';
import { isValidEmail, isValidPersonName } from '@/lib/linkcare-utils';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const roles = [
  { key: 'cuidador', label: 'Cuidador', description: 'Organiza cuidados diarios y medicamentos del paciente.' },
  { key: 'familiar', label: 'Familiar', description: 'Consulta la ficha y sigue la evolución de tu familiar.' },
  { key: 'medico', label: 'Equipo médico', description: 'Supervisa pacientes y gestiona prescripciones clínicas.' },
] as const;

export default function RegisterScreen() {
  const [step, setStep] = useState<'role' | 'form'>('role');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<(typeof roles)[number]['key']>('cuidador');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSuccessVisible, setIsSuccessVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLoading(false), 350);
    return () => clearTimeout(timer);
  }, []);

  const handleRegister = async () => {
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();
    setErrorMessage('');

    if (!isValidPersonName(trimmedName)) {
      setErrorMessage('Ingresa un nombre válido de 2 a 100 letras.');
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setErrorMessage('Ingresa un correo electrónico válido.');
      return;
    }

    if (password.length < 8 || password.length > 128 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setErrorMessage('La contraseña debe tener entre 8 y 128 caracteres, con letras y números.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Las contraseñas no coinciden.');
      return;
    }

    if (!isSupabaseConfigured || !supabase) {
      setErrorMessage('Falta la configuración de Supabase.');
      Alert.alert(
        'Configuración requerida',
        'Agrega EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY antes de crear la cuenta.'
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
            role: selectedRole,
          },
        },
      });

      if (error) {
        const lower = error.message.toLowerCase();

        if (lower.includes('user already registered') || lower.includes('already registered')) {
          setErrorMessage('Ese correo ya está registrado.');
        } else if (lower.includes('password')) {
          setErrorMessage('La contraseña no cumple con los requisitos de seguridad.');
        } else {
          setErrorMessage(error.message);
        }

        setIsSubmitting(false);
        return;
      }

      if (!data.user?.id) {
        setErrorMessage('La cuenta se creó, pero no se pudo crear el perfil asociado.');
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      setIsSuccessVisible(true);
    } catch (e) {
      setErrorMessage(e instanceof Error ? e.message : 'Ocurrió un error inesperado.');
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return <AuthFormSkeleton />;
  }

  if (step === 'role') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.roleScreen}>
          <Text style={styles.brand}>LinkCare</Text>
          <Text style={styles.roleScreenTitle}>¿Qué tipo de usuario vas a crear?</Text>
          <Text style={styles.roleScreenDescription}>Elige el perfil que describa mejor tu función.</Text>
          {roles.map((role) => (
            <Pressable
              key={role.key}
              onPress={() => {
                setSelectedRole(role.key);
                setStep('form');
              }}
              style={[styles.roleCard, { backgroundColor: RoleColors[role.key].primary }]}
              accessibilityRole="button"
              accessibilityLabel={`${role.label}. ${role.description}`}
              focusable
            >
              <Text style={styles.roleCardTitle}>{role.label}</Text>
              <Text style={styles.roleCardDescription}>{role.description}</Text>
            </Pressable>
          ))}
          <Pressable style={styles.linkButton} onPress={() => router.replace('/login' as any)}>
            <Text style={styles.linkText}>Ya tengo cuenta</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.screen}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.card}>
              <Text style={styles.brand}>LinkCare</Text>
              <Text style={styles.subtitle}>Crear cuenta</Text>
              <Pressable onPress={() => setStep('role')} accessibilityRole="button">
                <Text style={[styles.roleHint, { color: RoleColors[selectedRole].primary }]}>
                  ← {roles.find((role) => role.key === selectedRole)?.label} · Cambiar tipo de usuario
                </Text>
              </Pressable>

              {errorMessage ? <Text style={styles.errorBox}>{errorMessage}</Text> : null}

              <TextInput
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="Nombre completo"
                autoCapitalize="words"
                textContentType="name"
                style={styles.input}
                maxLength={100}
                accessibilityLabel="Nombre completo"
                accessibilityHint="Escribe tu nombre y apellidos"
                autoComplete="name"
              />

              <TextInput
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="correo@ejemplo.com"
                autoCapitalize="none"
                keyboardType="email-address"
                textContentType="emailAddress"
                autoCorrect={false}
                style={styles.input}
                accessibilityLabel="Correo electrónico"
                accessibilityHint="Escribe tu dirección de correo"
                autoComplete="email"
                maxLength={254}
              />

              <TextInput
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="Contraseña"
                secureTextEntry
                textContentType="newPassword"
                style={styles.input}
                accessibilityLabel="Contraseña"
                accessibilityHint="Crea una contraseña de 8 a 128 caracteres con letras y números"
                autoComplete="new-password"
                maxLength={128}
              />
              <Text style={styles.passwordHint}>Mínimo 8 caracteres; incluye letras y números.</Text>

              <TextInput
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="Confirmar contraseña"
                secureTextEntry
                textContentType="newPassword"
                style={styles.input}
                accessibilityLabel="Confirmar contraseña"
                accessibilityHint="Repite la contraseña para confirmar"
                autoComplete="new-password"
                maxLength={128}
              />

              <Pressable style={styles.primaryButton} onPress={handleRegister} disabled={isSubmitting} accessibilityRole="button" accessibilityLabel={isSubmitting ? 'Creando cuenta' : 'Registrarse'} focusable>
                <Text style={styles.primaryText}>{isSubmitting ? 'Creando cuenta...' : 'Registrarse'}</Text>
              </Pressable>

              <Pressable style={styles.linkButton} onPress={() => router.replace('/login' as any)} accessibilityRole="button" accessibilityLabel="Ir al inicio de sesión" focusable>
                <Text style={styles.linkText}>Ya tengo cuenta</Text>
              </Pressable>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <Modal
        visible={isSuccessVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setIsSuccessVisible(false);
          router.replace('/login' as any);
        }}
      >
        <View style={styles.successOverlay}>
          <View style={styles.successDialog} accessibilityViewIsModal>
            <Text style={styles.successTitle} accessibilityRole="alert">Usuario creado</Text>
            <Text style={styles.successMessage}>Tu usuario y perfil se registraron correctamente. Revisa tu correo para confirmar la cuenta.</Text>
            <Pressable
              style={[styles.primaryButton, { backgroundColor: RoleColors[selectedRole].primary }]}
              onPress={() => {
                setIsSuccessVisible(false);
                router.replace('/login' as any);
              }}
              accessibilityRole="button"
              accessibilityLabel="Ir a iniciar sesión"
            >
              <Text style={styles.primaryText}>Ir a iniciar sesión</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#edf7fb',
  },
  flex: {
    flex: 1,
  },
  screen: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
  },
  roleScreen: {
    flexGrow: 1,
    justifyContent: 'center',
    backgroundColor: '#edf7fb',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  roleScreenTitle: {
    color: '#023047',
    fontSize: 26,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  roleScreenDescription: {
    color: '#475569',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 24,
  },
  roleCard: {
    borderRadius: 18,
    padding: 20,
    marginBottom: 12,
  },
  roleCardTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 6,
  },
  roleCardDescription: {
    color: '#fff',
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 28,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 24,
    shadowColor: '#023047',
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 6,
  },
  brand: {
    color: '#023047',
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  subtitle: {
    color: '#4a5568',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
  },
  roleHint: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 14,
  },
  errorBox: {
    backgroundColor: '#fef2f2',
    borderColor: '#fecaca',
    borderWidth: 1,
    borderRadius: 12,
    color: '#b91c1c',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#dbeaf2',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
    color: '#023047',
    fontSize: 15,
  },
  passwordHint: {
    color: '#64748b',
    fontSize: 12,
    marginTop: -5,
    marginBottom: 10,
  },
  successOverlay: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: 'rgba(2, 48, 71, 0.55)',
    padding: 24,
  },
  successDialog: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#023047',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 8,
  },
  successTitle: {
    color: '#023047',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 10,
  },
  successMessage: {
    color: '#475569',
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 18,
  },
  primaryButton: {
    backgroundColor: '#028090',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  primaryText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  linkButton: {
    marginTop: 12,
    alignItems: 'center',
    paddingVertical: 10,
  },
  linkText: {
    color: '#0f766e',
    fontWeight: '700',
  },
});
