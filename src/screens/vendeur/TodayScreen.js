import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  ActivityIndicator, RefreshControl,
} from 'react-native';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { haversineDistance, estimateETA } from '../../lib/geo';

const STATUS_CONFIG = {
  en_attente: { label: 'En attente', color: COLORS.textMuted, bg: COLORS.bg, icon: '⏳' },
  planifie: { label: 'Planifié', color: COLORS.info, bg: COLORS.infoLight, icon: '📋' },
  accepte: { label: 'Accepté', color: COLORS.info, bg: COLORS.infoLight, icon: '✔' },
  en_cours: { label: 'En route', color: COLORS.warning, bg: COLORS.warningLight, icon: '🚛' },
  livre: { label: 'Livré', color: COLORS.success, bg: COLORS.successLight, icon: '✅' },
  echec: { label: 'Échec', color: COLORS.danger, bg: COLORS.dangerLight, icon: '❌' },
  litige: { label: 'Litige', color: COLORS.danger, bg: COLORS.dangerLight, icon: '⚠️' },
};

export default function TodayScreen({ userProfile, navigation }) {
  const [expeditions, setExpeditions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const today = new Date().toISOString().split('T')[0];

  const loadToday = useCallback(async () => {
    try {
      const { data } = await supabase
        .from('expeditions')
        .select('*')
        .eq('entreprise_id', userProfile.entrepriseId)
        .eq('date_livraison', today)
        .order('created_at', { ascending: false });

      setExpeditions(data || []);
    } catch (e) {
      console.warn('Today load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userProfile.entrepriseId, today]);

  useEffect(() => { loadToday(); }, [loadToday]);

  // Realtime updates
  useEffect(() => {
    if (!userProfile.entrepriseId) return;
    const channel = supabase
      .channel('vendeur-today')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'expeditions',
        filter: `entreprise_id=eq.${userProfile.entrepriseId}`,
      }, () => { loadToday(); })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [userProfile.entrepriseId, loadToday]);

  const renderItem = ({ item }) => {
    const s = STATUS_CONFIG[item.statut] || STATUS_CONFIG.en_attente;
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ExpeditionDetail', { expedition: item })}
        activeOpacity={0.7}
      >
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.destName}>{item.dest_nom || '—'}</Text>
            <Text style={styles.destAddr}>
              {item.dest_cp} {item.dest_ville}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: s.bg }]}>
            <Text style={{ fontSize: 12 }}>{s.icon}</Text>
            <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
          </View>
        </View>
        <View style={styles.cardBottom}>
          <Text style={styles.meta}>
            {item.creneau || '—'} · {item.nb_colis || 0} colis · {item.poids_total || 0} kg
          </Text>
          {item.prix_ttc > 0 && (
            <Text style={styles.price}>{item.prix_ttc.toFixed(2)} €</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  const count = expeditions.length;
  const livrees = expeditions.filter((e) => e.statut === 'livre').length;

  return (
    <View style={styles.container}>
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statVal}>{count}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: COLORS.success }]}>{livrees}</Text>
          <Text style={styles.statLabel}>Livrées</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statVal, { color: COLORS.warning }]}>{count - livrees}</Text>
          <Text style={styles.statLabel}>En cours</Text>
        </View>
      </View>

      <FlatList
        data={expeditions}
        keyExtractor={(item) => item.id?.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 40, marginBottom: 12 }}>📭</Text>
            <Text style={styles.emptyText}>Aucune expédition aujourd'hui</Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadToday(); }}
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
  statsRow: {
    flexDirection: 'row',
    padding: 16,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statVal: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  statLabel: { fontSize: SIZES.xs, color: COLORS.textMuted, marginTop: 2 },
  list: { paddingHorizontal: 16, paddingBottom: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  destName: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  destAddr: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 2 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: { fontSize: SIZES.xs, fontWeight: '700' },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  meta: { fontSize: SIZES.sm, color: COLORS.textMuted },
  price: { fontSize: SIZES.md, fontWeight: '700', color: COLORS.accent, fontFamily: 'monospace' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: SIZES.md, color: COLORS.textMuted },
});
