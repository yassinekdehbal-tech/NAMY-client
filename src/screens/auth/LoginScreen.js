import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';

export default function LoginScreen({ navigation }) {
  const [mode, setMode] = useState('choice'); // choice | magic | password | signup
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleMagicLink() {
    if (!email.trim()) return Alert.alert('Erreur', 'Entrez votre email');
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
      if (error) throw error;
      navigation.navigate('OTPVerify', { email: email.trim() });
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handlePasswordLogin() {
    if (!email.trim() || !password) return Alert.alert('Erreur', 'Remplissez tous les champs');
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      // La navigation se fait automatiquement via le listener auth dans App.js
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup() {
    if (!email.trim() || !password) return Alert.alert('Erreur', 'Remplissez tous les champs');
    if (password.length < 6) return Alert.alert('Erreur', 'Mot de passe : 6 caractères minimum');
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      Alert.alert('Compte créé', 'Vérifiez votre email pour confirmer votre inscription.');
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }

  if (mode === 'choice') {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.logo}>N A M Y</Text>
          <Text style={styles.subtitle}>Livraison derniers kilomètres</Text>
        </View>

        <View style={styles.card}>
          <TouchableOpacity
            style={styles.choiceBtn}
            onPress={() => setMode('magic')}
          >
            <Text style={styles.choiceIcon}>📬</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.choiceTitle}>J'ai reçu une livraison</Text>
              <Text style={styles.choiceDesc}>Connexion par code email</Text>
            </View>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.choiceBtn}
            onPress={() => setMode('password')}
          >
            <Text style={styles.choiceIcon}>🏪</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.choiceTitle}>Vendeur / Magasin</Text>
              <Text style={styles.choiceDesc}>Connexion avec mot de passe</Text>
            </View>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.choiceBtn}
            onPress={() => setMode('signup')}
          >
            <Text style={styles.choiceIcon}>📦</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.choiceTitle}>Commander une livraison</Text>
              <Text style={styles.choiceDesc}>Créer un compte</Text>
            </View>
            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.header}>
        <Text style={styles.logo}>N A M Y</Text>
        <Text style={styles.subtitle}>
          {mode === 'magic' && 'Connexion par code email'}
          {mode === 'password' && 'Connexion vendeur'}
          {mode === 'signup' && 'Créer un compte'}
        </Text>
      </View>

      <View style={styles.card}>
        <View style={styles.inputGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="votre@email.com"
            placeholderTextColor={COLORS.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </View>

        {(mode === 'password' || mode === 'signup') && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••"
              placeholderTextColor={COLORS.textMuted}
              secureTextEntry
            />
          </View>
        )}

        <TouchableOpacity
          style={[styles.btn, loading && styles.btnDisabled]}
          onPress={
            mode === 'magic' ? handleMagicLink :
            mode === 'password' ? handlePasswordLogin :
            handleSignup
          }
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>
              {mode === 'magic' && 'Recevoir le code'}
              {mode === 'password' && 'Se connecter'}
              {mode === 'signup' && 'Créer mon compte'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => { setMode('choice'); setPassword(''); }} style={styles.backLink}>
          <Text style={styles.backLinkText}>← Retour</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  logo: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 6,
    color: COLORS.text,
  },
  subtitle: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  choiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: SIZES.radius,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    gap: 12,
  },
  choiceIcon: { fontSize: 24 },
  choiceTitle: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  choiceDesc: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 2 },
  arrow: { fontSize: 18, color: COLORS.textMuted },
  inputGroup: { marginBottom: 16 },
  label: {
    fontSize: SIZES.sm,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    padding: 14,
    fontSize: SIZES.md,
    color: COLORS.text,
  },
  btn: {
    backgroundColor: COLORS.accent,
    borderRadius: SIZES.radiusSm,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: {
    color: '#fff',
    fontSize: SIZES.md,
    fontWeight: '600',
  },
  backLink: {
    alignItems: 'center',
    marginTop: 16,
  },
  backLinkText: {
    color: COLORS.textSecondary,
    fontSize: SIZES.sm,
  },
});
