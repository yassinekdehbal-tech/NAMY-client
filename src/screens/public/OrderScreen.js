import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';

export default function OrderScreen({ userProfile }) {
  const [form, setForm] = useState({
    adresse_depart: '',
    adresse_arrivee: '',
    description: '',
    date_souhaitee: '',
    telephone: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit() {
    if (!form.adresse_depart.trim() || !form.adresse_arrivee.trim()) {
      return Alert.alert('Champs requis', 'Les adresses de départ et d\'arrivée sont obligatoires.');
    }
    if (!form.telephone.trim()) {
      return Alert.alert('Champs requis', 'Le numéro de téléphone est obligatoire.');
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('demandes_public').insert({
        nom: userProfile.prenom
          ? `${userProfile.prenom} ${userProfile.nom || ''}`
          : userProfile.email,
        email: userProfile.email,
        telephone: form.telephone.trim(),
        adresse_depart: form.adresse_depart.trim(),
        adresse_arrivee: form.adresse_arrivee.trim(),
        description: form.description.trim(),
        date_souhaitee: form.date_souhaitee.trim() || null,
        statut: 'en_attente',
      });

      if (error) throw error;
      setSuccess(true);
      setForm({
        adresse_depart: '',
        adresse_arrivee: '',
        description: '',
        date_souhaitee: '',
        telephone: '',
      });
    } catch (e) {
      Alert.alert('Erreur', e.message);
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <View style={styles.successContainer}>
        <Text style={styles.successIcon}>✅</Text>
        <Text style={styles.successTitle}>Demande envoyée</Text>
        <Text style={styles.successDesc}>
          Votre demande a été envoyée, nous vous contactons sous 24h.
        </Text>
        <TouchableOpacity
          style={styles.btn}
          onPress={() => setSuccess(false)}
        >
          <Text style={styles.btnText}>Nouvelle demande</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>Commander une livraison</Text>
          <Text style={styles.subtitle}>
            Remplissez le formulaire ci-dessous et nous vous recontactons rapidement.
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Adresse de prise en charge *</Text>
            <TextInput
              style={styles.input}
              value={form.adresse_depart}
              onChangeText={(v) => updateField('adresse_depart', v)}
              placeholder="Ex: 12 rue de Rivoli, Paris"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Adresse de livraison *</Text>
            <TextInput
              style={styles.input}
              value={form.adresse_arrivee}
              onChangeText={(v) => updateField('adresse_arrivee', v)}
              placeholder="Ex: 45 avenue des Champs-Élysées, Paris"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description de l'objet</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={form.description}
              onChangeText={(v) => updateField('description', v)}
              placeholder="Canapé 3 places, carton fragile..."
              placeholderTextColor={COLORS.textMuted}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Date souhaitée</Text>
            <TextInput
              style={styles.input}
              value={form.date_souhaitee}
              onChangeText={(v) => updateField('date_souhaitee', v)}
              placeholder="Ex: 15/04/2026"
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Téléphone *</Text>
            <TextInput
              style={styles.input}
              value={form.telephone}
              onChangeText={(v) => updateField('telephone', v)}
              placeholder="06 12 34 56 78"
              placeholderTextColor={COLORS.textMuted}
              keyboardType="phone-pad"
            />
          </View>

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>Envoyer ma demande</Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  header: { marginBottom: 16 },
  title: { fontSize: SIZES.xxl, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: SIZES.sm, color: COLORS.textSecondary, marginTop: 4, lineHeight: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: SIZES.sm, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    padding: 14,
    fontSize: SIZES.md,
    color: COLORS.text,
  },
  textArea: { height: 80, textAlignVertical: 'top' },
  btn: {
    backgroundColor: COLORS.accent,
    borderRadius: SIZES.radiusSm,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: SIZES.md, fontWeight: '600' },
  successContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  successIcon: { fontSize: 56, marginBottom: 16 },
  successTitle: { fontSize: SIZES.xxl, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  successDesc: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
});
