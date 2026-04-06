import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  Alert, ActivityIndicator,
} from 'react-native';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';

export default function OTPVerifyScreen({ route }) {
  const email = route?.params?.email || '';
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const inputs = useRef([]);

  function handleChange(text, index) {
    const newCode = [...code];
    newCode[index] = text;
    setCode(newCode);
    if (text && index < 5) {
      inputs.current[index + 1]?.focus();
    }
  }

  function handleKeyPress(e, index) {
    if (e.nativeEvent.key === 'Backspace' && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }
  }

  async function verifyOTP() {
    const otp = code.join('');
    if (otp.length !== 6) return Alert.alert('Erreur', 'Entrez le code à 6 chiffres');
    setLoading(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email,
        token: otp,
        type: 'email',
      });
      if (error) throw error;
      // Auth state listener in App.js handles navigation
    } catch (e) {
      Alert.alert('Code invalide', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function resendCode() {
    try {
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (error) throw error;
      Alert.alert('Code renvoyé', 'Vérifiez votre boîte mail.');
    } catch (e) {
      Alert.alert('Erreur', e.message);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.logo}>N A M Y</Text>
        <Text style={styles.title}>Entrez le code reçu par email</Text>
        <Text style={styles.subtitle}>{email}</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.codeRow}>
          {code.map((digit, i) => (
            <TextInput
              key={i}
              ref={(ref) => (inputs.current[i] = ref)}
              style={[styles.codeInput, digit && styles.codeInputFilled]}
              value={digit}
              onChangeText={(t) => handleChange(t, i)}
              onKeyPress={(e) => handleKeyPress(e, i)}
              keyboardType="number-pad"
              maxLength={1}
              selectTextOnFocus
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={verifyOTP}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>Vérifier</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={resendCode} style={styles.resend}>
          <Text style={styles.resendText}>Renvoyer le code</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  header: { alignItems: 'center', marginBottom: 32 },
  logo: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 6,
    color: COLORS.text,
    marginBottom: 16,
  },
  title: {
    fontSize: SIZES.lg,
    fontWeight: '600',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: SIZES.sm,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLg,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  codeInput: {
    width: 48,
    height: 56,
    borderWidth: 2,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.text,
    backgroundColor: COLORS.bg,
  },
  codeInputFilled: {
    borderColor: COLORS.accent,
    backgroundColor: COLORS.accentLight,
  },
  btn: {
    backgroundColor: COLORS.accent,
    borderRadius: SIZES.radiusSm,
    padding: 16,
    alignItems: 'center',
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: SIZES.md, fontWeight: '600' },
  resend: { alignItems: 'center', marginTop: 16 },
  resendText: { color: COLORS.accent, fontSize: SIZES.sm, fontWeight: '500' },
});
