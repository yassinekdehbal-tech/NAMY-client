import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';

const STATUS_LABELS = {
  en_attente: { label: 'En attente', color: COLORS.textMuted, bg: COLORS.bg },
  planifie: { label: 'Planifié', color: COLORS.info, bg: COLORS.infoLight },
  en_cours: { label: 'En route', color: COLORS.warning, bg: COLORS.warningLight },
  livre: { label: 'Livré', color: COLORS.success, bg: COLORS.successLight },
  echec: { label: 'Échec', color: COLORS.danger, bg: COLORS.dangerLight },
  litige: { label: 'Litige', color: COLORS.danger, bg: COLORS.dangerLight },
};

export default function HistoryScreen({ userProfile }) {
  const [expeditions, setExpeditions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadHistory() {
    try {
      const { data } = await supabase
        .from('expeditions')
        .select('id, date_livraison, statut, exp_nom, created_at')
        .eq('email_client', userProfile.email)
        .order('date_livraison', { ascending: false })
        .limit(50);

      setExpeditions(data || []);
    } catch (e) {
      console.warn('History load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { loadHistory(); }, []);

  function formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  const renderItem = ({ item }) => {
    const s = STATUS_LABELS[item.statut] || STATUS_LABELS.en_attente;
    return (
      <View style={styles.card}>
        <View style={styles.cardRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.enseigne}>{item.exp_nom || 'Expédition'}</Text>
            <Text style={styles.date}>{formatDate(item.date_livraison)}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: s.bg }]}>
            <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
          </View>
        </View>
        <Text style={styles.orderId}>#{item.id}</Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={expeditions}
        keyExtractor={(item) => item.id?.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📋</Text>
            <Text style={styles.emptyText}>Aucun historique</Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadHistory(); }}
            tintColor={COLORS.accent}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: 16 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  enseigne: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  date: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 2 },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { fontSize: SIZES.xs, fontWeight: '700' },
  orderId: { fontSize: SIZES.xs, color: COLORS.textMuted, fontFamily: 'monospace' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: SIZES.md, color: COLORS.textMuted },
});
