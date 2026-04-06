import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl,
} from 'react-native';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';

const STATUS_MAP = {
  en_attente: { label: 'En attente', color: COLORS.textMuted, bg: COLORS.bg },
  contacte: { label: 'Contacté', color: COLORS.info, bg: COLORS.infoLight },
  accepte: { label: 'Accepté', color: COLORS.success, bg: COLORS.successLight },
  refuse: { label: 'Refusé', color: COLORS.danger, bg: COLORS.dangerLight },
  en_expedition: { label: 'En expédition', color: COLORS.warning, bg: COLORS.warningLight },
};

export default function MyOrdersScreen({ userProfile }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function loadOrders() {
    try {
      const { data } = await supabase
        .from('demandes_public')
        .select('*')
        .eq('email', userProfile.email)
        .order('created_at', { ascending: false })
        .limit(50);

      setOrders(data || []);
    } catch (e) {
      console.warn('Load orders error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => { loadOrders(); }, []);

  function formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'short', year: 'numeric',
    });
  }

  const renderItem = ({ item }) => {
    const s = STATUS_MAP[item.statut] || STATUS_MAP.en_attente;
    return (
      <View style={styles.card}>
        <View style={styles.cardRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Départ</Text>
            <Text style={styles.addr}>{item.adresse_depart}</Text>
            <Text style={[styles.label, { marginTop: 8 }]}>Arrivée</Text>
            <Text style={styles.addr}>{item.adresse_arrivee}</Text>
          </View>
          <View style={[styles.badge, { backgroundColor: s.bg }]}>
            <Text style={[styles.badgeText, { color: s.color }]}>{s.label}</Text>
          </View>
        </View>
        {item.description ? (
          <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>
        ) : null}
        <View style={styles.footer}>
          <Text style={styles.footerText}>{formatDate(item.created_at)}</Text>
          {item.date_souhaitee && (
            <Text style={styles.footerText}>Souhaitée : {item.date_souhaitee}</Text>
          )}
        </View>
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
        data={orders}
        keyExtractor={(item) => item.id?.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 40, marginBottom: 12 }}>📋</Text>
            <Text style={styles.emptyTitle}>Aucune demande</Text>
            <Text style={styles.emptyDesc}>
              Vos demandes de livraison apparaîtront ici.
            </Text>
          </View>
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadOrders(); }}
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
  cardRow: { flexDirection: 'row', alignItems: 'flex-start' },
  label: { fontSize: SIZES.xs, color: COLORS.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  addr: { fontSize: SIZES.md, color: COLORS.text, marginTop: 2 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: SIZES.xs, fontWeight: '700' },
  desc: {
    fontSize: SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  footerText: { fontSize: SIZES.xs, color: COLORS.textMuted },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTitle: { fontSize: SIZES.lg, fontWeight: '600', color: COLORS.text },
  emptyDesc: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 4, textAlign: 'center' },
});
