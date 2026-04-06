import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';

const STATUS_CONFIG = {
  en_attente: { label: 'En attente', color: COLORS.textMuted, bg: COLORS.bg },
  planifie: { label: 'Planifié', color: COLORS.info, bg: COLORS.infoLight },
  accepte: { label: 'Accepté', color: COLORS.info, bg: COLORS.infoLight },
  en_cours: { label: 'En route', color: COLORS.warning, bg: COLORS.warningLight },
  livre: { label: 'Livré', color: COLORS.success, bg: COLORS.successLight },
  echec: { label: 'Échec', color: COLORS.danger, bg: COLORS.dangerLight },
  litige: { label: 'Litige', color: COLORS.danger, bg: COLORS.dangerLight },
};

const FILTER_OPTIONS = ['Tous', 'en_attente', 'en_cours', 'livre', 'echec'];

export default function VendeurHistoryScreen({ userProfile, navigation }) {
  const [expeditions, setExpeditions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('Tous');

  const loadHistory = useCallback(async () => {
    try {
      let query = supabase
        .from('expeditions')
        .select('*')
        .eq('entreprise_id', userProfile.entrepriseId)
        .order('date_livraison', { ascending: false })
        .limit(100);

      if (filterStatus !== 'Tous') {
        query = query.eq('statut', filterStatus);
      }

      const { data } = await query;
      setExpeditions(data || []);
    } catch (e) {
      console.warn('History load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userProfile.entrepriseId, filterStatus]);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  const filtered = expeditions.filter((e) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (e.dest_nom || '').toLowerCase().includes(q) ||
      (e.id?.toString() || '').includes(q)
    );
  });

  function formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'short',
    });
  }

  const renderItem = ({ item }) => {
    const s = STATUS_CONFIG[item.statut] || STATUS_CONFIG.en_attente;
    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('ExpeditionDetail', { expedition: item })}
        activeOpacity={0.7}
      >
        <View style={styles.cardRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{item.dest_nom || '—'}</Text>
            <Text style={styles.sub}>
              {formatDate(item.date_livraison)} · {item.dest_cp} {item.dest_ville}
            </Text>
          </View>
          <View style={[styles.badge, { backgroundColor: s.bg }]}>
            <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
          </View>
        </View>
        <View style={styles.cardMeta}>
          <Text style={styles.metaText}>#{item.id}</Text>
          {item.prix_ttc > 0 && (
            <Text style={styles.metaPrice}>{item.prix_ttc.toFixed(2)} €</Text>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* Search */}
      <View style={styles.searchRow}>
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Rechercher client ou n° expédition..."
          placeholderTextColor={COLORS.textMuted}
        />
      </View>

      {/* Filters */}
      <View style={styles.filterRow}>
        {FILTER_OPTIONS.map((opt) => {
          const label = opt === 'Tous' ? 'Tous' : (STATUS_CONFIG[opt]?.label || opt);
          const active = filterStatus === opt;
          return (
            <TouchableOpacity
              key={opt}
              style={[styles.filterBtn, active && styles.filterBtnActive]}
              onPress={() => setFilterStatus(opt)}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.accent} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id?.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={{ fontSize: 40, marginBottom: 12 }}>🔍</Text>
              <Text style={styles.emptyText}>Aucun résultat</Text>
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  searchRow: { paddingHorizontal: 16, paddingTop: 12 },
  searchInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: SIZES.radiusSm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: SIZES.md,
    color: COLORS.text,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 6,
  },
  filterBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterBtnActive: {
    backgroundColor: COLORS.accent,
    borderColor: COLORS.accent,
  },
  filterText: { fontSize: SIZES.xs, fontWeight: '600', color: COLORS.textSecondary },
  filterTextActive: { color: '#fff' },
  list: { paddingHorizontal: 16, paddingBottom: 20 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  name: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  sub: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: SIZES.xs, fontWeight: '700' },
  cardMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 8,
  },
  metaText: { fontSize: SIZES.xs, color: COLORS.textMuted, fontFamily: 'monospace' },
  metaPrice: { fontSize: SIZES.sm, fontWeight: '700', color: COLORS.accent },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: SIZES.md, color: COLORS.textMuted },
});
