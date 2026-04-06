import React, { useState, useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
} from 'react-native';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import StatusTimeline from '../../components/StatusTimeline';
import { haversineDistance, estimateETA } from '../../lib/geo';

export default function ExpeditionDetailScreen({ route, navigation }) {
  const [expedition, setExpedition] = useState(route.params?.expedition);
  const [eta, setEta] = useState(null);
  const [stopInfo, setStopInfo] = useState(null);
  const [chatOpen, setChatOpen] = useState(false);

  // Realtime updates
  useEffect(() => {
    if (!expedition?.id) return;
    const channel = supabase
      .channel(`exp-detail:${expedition.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'expeditions',
        filter: `id=eq.${expedition.id}`,
      }, (payload) => {
        setExpedition((prev) => ({ ...prev, ...payload.new }));
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [expedition?.id]);

  // ETA from driver position
  useEffect(() => {
    if (!expedition?.chauffeur_id || !expedition?.lat) return;
    (async () => {
      const { data } = await supabase
        .from('positions_chauffeurs')
        .select('lat, lng')
        .eq('chauffeur_id', expedition.chauffeur_id)
        .order('updated_at', { ascending: false })
        .limit(1);
      if (data?.[0]?.lat) {
        const dist = haversineDistance(
          data[0].lat, data[0].lng,
          expedition.lat, expedition.lng
        );
        setEta(estimateETA(dist));
      }
    })();
  }, [expedition?.chauffeur_id, expedition?.lat]);

  // Stop info
  useEffect(() => {
    if (!expedition?.tournee_id) return;
    (async () => {
      const { data } = await supabase
        .from('expeditions')
        .select('id')
        .eq('tournee_id', expedition.tournee_id)
        .order('ordre_passage', { ascending: true });
      if (data) {
        const idx = data.findIndex((e) => e.id === expedition.id);
        setStopInfo({ position: idx + 1, total: data.length });
      }
    })();
  }, [expedition?.tournee_id]);

  function formatDate(d) {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('fr-FR', {
      weekday: 'long', day: 'numeric', month: 'long',
    });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header card */}
      <View style={styles.headerCard}>
        <Text style={styles.destName}>{expedition.dest_nom || '—'}</Text>
        <Text style={styles.destAddr}>
          {expedition.dest_adresse}
          {expedition.dest_cp ? `, ${expedition.dest_cp}` : ''}
          {expedition.dest_ville ? ` ${expedition.dest_ville}` : ''}
        </Text>
        <View style={styles.headerMeta}>
          <Text style={styles.metaItem}>#{expedition.id}</Text>
          <Text style={styles.metaItem}>{formatDate(expedition.date_livraison)}</Text>
          <Text style={styles.metaItem}>{expedition.creneau || '—'}</Text>
        </View>
      </View>

      {/* Timeline */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Statut</Text>
        <StatusTimeline currentStatus={expedition.statut} />
      </View>

      {/* ETA & Stop */}
      {(eta !== null || stopInfo) && (
        <View style={styles.infoRow}>
          {eta !== null && (
            <View style={styles.infoCard}>
              <Text style={styles.infoVal}>{eta} min</Text>
              <Text style={styles.infoLabel}>ETA estimé</Text>
            </View>
          )}
          {stopInfo && (
            <View style={styles.infoCard}>
              <Text style={styles.infoVal}>{stopInfo.position}/{stopInfo.total}</Text>
              <Text style={styles.infoLabel}>Position tournée</Text>
            </View>
          )}
        </View>
      )}

      {/* Details */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Détails</Text>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Colis</Text>
          <Text style={styles.detailVal}>{expedition.nb_colis || 0}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Poids total</Text>
          <Text style={styles.detailVal}>{expedition.poids_total || 0} kg</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Option</Text>
          <Text style={styles.detailVal}>{expedition.option_livraison || '—'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Distance</Text>
          <Text style={styles.detailVal}>{expedition.distance_km || 0} km</Text>
        </View>
        {expedition.prix_ttc > 0 && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Prix TTC</Text>
            <Text style={[styles.detailVal, { color: COLORS.accent, fontWeight: '700' }]}>
              {expedition.prix_ttc.toFixed(2)} €
            </Text>
          </View>
        )}
        {expedition.description && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Description</Text>
            <Text style={styles.detailVal}>{expedition.description}</Text>
          </View>
        )}
      </View>

      {/* Chauffeur */}
      {expedition.chauffeur_prenom && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Chauffeur</Text>
          <View style={styles.driverRow}>
            <View style={styles.driverAvatar}>
              <Text style={{ fontSize: 20 }}>🚛</Text>
            </View>
            <Text style={styles.driverName}>{expedition.chauffeur_prenom}</Text>
          </View>
        </View>
      )}

      {/* Chat button */}
      <TouchableOpacity
        style={styles.chatBtn}
        onPress={() => navigation.navigate('Chat', {
          expeditionId: expedition.id,
        })}
      >
        <Text style={styles.chatBtnText}>💬 Contacter le dispatcher</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 40 },
  headerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radiusLg,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  destName: { fontSize: SIZES.xl, fontWeight: '700', color: COLORS.text },
  destAddr: { fontSize: SIZES.sm, color: COLORS.textSecondary, marginTop: 4, lineHeight: 20 },
  headerMeta: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  metaItem: { fontSize: SIZES.xs, color: COLORS.textMuted, fontFamily: 'monospace' },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: SIZES.radius,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: SIZES.sm,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  infoRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  infoCard: {
    flex: 1,
    backgroundColor: COLORS.accentLight,
    borderRadius: SIZES.radius,
    padding: 16,
    alignItems: 'center',
  },
  infoVal: { fontSize: SIZES.xxl, fontWeight: '800', color: COLORS.accent },
  infoLabel: { fontSize: SIZES.xs, color: COLORS.accent, marginTop: 4 },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  detailLabel: { fontSize: SIZES.sm, color: COLORS.textMuted },
  detailVal: { fontSize: SIZES.sm, color: COLORS.text, fontWeight: '500' },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  driverAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.bg,
    alignItems: 'center', justifyContent: 'center',
  },
  driverName: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  chatBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: SIZES.radius,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  chatBtnText: { color: '#fff', fontSize: SIZES.md, fontWeight: '600' },
});
