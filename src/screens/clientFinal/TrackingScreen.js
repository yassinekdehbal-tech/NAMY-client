import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, Dimensions, TouchableOpacity,
  Animated, PanResponder, ActivityIndicator,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { COLORS, SIZES } from '../../lib/theme';
import { supabase } from '../../lib/supabase';
import { haversineDistance, estimateETA } from '../../lib/geo';
import StatusTimeline from '../../components/StatusTimeline';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_MIN = 180;
const CARD_MAX = SCREEN_HEIGHT * 0.55;

export default function TrackingScreen({ userProfile, onOpenChat }) {
  const [expedition, setExpedition] = useState(null);
  const [driverPos, setDriverPos] = useState(null);
  const [loading, setLoading] = useState(true);
  const [eta, setEta] = useState(null);
  const [stopInfo, setStopInfo] = useState(null);
  const mapRef = useRef();

  // Bottom card animation
  const cardHeight = useRef(new Animated.Value(CARD_MIN)).current;
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 10,
      onPanResponderMove: (_, g) => {
        const newH = CARD_MIN - g.dy;
        if (newH >= CARD_MIN && newH <= CARD_MAX) {
          cardHeight.setValue(newH);
        }
      },
      onPanResponderRelease: (_, g) => {
        const target = g.dy < -50 ? CARD_MAX : CARD_MIN;
        Animated.spring(cardHeight, {
          toValue: target,
          useNativeDriver: false,
          bounciness: 4,
        }).start();
      },
    })
  ).current;

  // Charger l'expédition active du client
  useEffect(() => {
    (async () => {
      try {
        const { data } = await supabase
          .from('expeditions')
          .select('*')
          .eq('email_client', userProfile.email)
          .in('statut', ['en_attente', 'planifie', 'en_cours'])
          .order('date_livraison', { ascending: false })
          .limit(1);

        if (data && data.length > 0) {
          setExpedition(data[0]);
        }
      } catch (e) {
        console.warn('Load expedition error:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, [userProfile.email]);

  // Supabase Realtime — position chauffeur
  useEffect(() => {
    if (!expedition?.chauffeur_id) return;

    const channel = supabase
      .channel(`driver:${expedition.chauffeur_id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'positions_chauffeurs',
        filter: `chauffeur_id=eq.${expedition.chauffeur_id}`,
      }, (payload) => {
        const pos = payload.new;
        if (pos?.lat && pos?.lng) {
          setDriverPos({ latitude: pos.lat, longitude: pos.lng });
        }
      })
      .subscribe();

    // Charger la position initiale
    supabase
      .from('positions_chauffeurs')
      .select('lat, lng')
      .eq('chauffeur_id', expedition.chauffeur_id)
      .order('updated_at', { ascending: false })
      .limit(1)
      .then(({ data }) => {
        if (data?.[0]?.lat) {
          setDriverPos({ latitude: data[0].lat, longitude: data[0].lng });
        }
      });

    return () => supabase.removeChannel(channel);
  }, [expedition?.chauffeur_id]);

  // Realtime — statut expédition
  useEffect(() => {
    if (!expedition?.id) return;

    const channel = supabase
      .channel(`exp:${expedition.id}`)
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

  // Calculer ETA
  useEffect(() => {
    if (!driverPos || !expedition?.lat || !expedition?.lng) return;
    const dist = haversineDistance(
      driverPos.latitude, driverPos.longitude,
      expedition.lat, expedition.lng
    );
    setEta(estimateETA(dist));
  }, [driverPos, expedition?.lat, expedition?.lng]);

  // Charger info stop (position dans tournée)
  useEffect(() => {
    if (!expedition?.tournee_id || !expedition?.id) return;
    (async () => {
      try {
        const { data } = await supabase
          .from('expeditions')
          .select('id')
          .eq('tournee_id', expedition.tournee_id)
          .order('ordre_passage', { ascending: true });
        if (data) {
          const idx = data.findIndex((e) => e.id === expedition.id);
          setStopInfo({ position: idx + 1, total: data.length });
        }
      } catch (e) {}
    })();
  }, [expedition?.tournee_id, expedition?.id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  if (!expedition) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyIcon}>📦</Text>
        <Text style={styles.emptyTitle}>Aucune livraison en cours</Text>
        <Text style={styles.emptyDesc}>
          Vous serez notifié dès qu'une livraison est programmée pour vous.
        </Text>
      </View>
    );
  }

  const destCoord = expedition.lat && expedition.lng
    ? { latitude: expedition.lat, longitude: expedition.lng }
    : null;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{
          latitude: destCoord?.latitude || 48.856614,
          longitude: destCoord?.longitude || 2.3522219,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation
      >
        {destCoord && (
          <Marker coordinate={destCoord} title="Livraison" pinColor={COLORS.accent} />
        )}
        {driverPos && (
          <Marker coordinate={driverPos} title="Chauffeur">
            <View style={styles.driverMarker}>
              <Text style={{ fontSize: 20 }}>🚛</Text>
            </View>
          </Marker>
        )}
        {driverPos && destCoord && (
          <Polyline
            coordinates={[driverPos, destCoord]}
            strokeColor={COLORS.accent}
            strokeWidth={3}
            lineDashPattern={[6, 4]}
          />
        )}
      </MapView>

      {/* ETA Badge */}
      {eta !== null && expedition.statut === 'en_cours' && (
        <View style={styles.etaBadge}>
          <Text style={styles.etaText}>
            {eta <= 0 ? 'Arrivée imminente' : `~${eta} min`}
          </Text>
        </View>
      )}

      {/* Bottom card */}
      <Animated.View style={[styles.card, { height: cardHeight }]} {...panResponder.panHandlers}>
        <View style={styles.cardHandle} />

        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>
              {expedition.statut === 'en_cours' ? 'En route vers vous' :
               expedition.statut === 'planifie' ? 'Livraison planifiée' :
               'En attente de prise en charge'}
            </Text>
            {stopInfo && (
              <Text style={styles.stopText}>
                Stop n°{stopInfo.position} sur {stopInfo.total}
              </Text>
            )}
          </View>
          {eta !== null && expedition.statut === 'en_cours' && (
            <View style={styles.etaCard}>
              <Text style={styles.etaCardValue}>{eta}</Text>
              <Text style={styles.etaCardUnit}>min</Text>
            </View>
          )}
        </View>

        <StatusTimeline currentStatus={expedition.statut} />

        {expedition.chauffeur_prenom && (
          <View style={styles.driverInfo}>
            <View style={styles.driverAvatar}>
              <Text style={{ fontSize: 16 }}>🚛</Text>
            </View>
            <Text style={styles.driverName}>{expedition.chauffeur_prenom}</Text>
          </View>
        )}
      </Animated.View>

      {/* Chat FAB */}
      <TouchableOpacity
        style={styles.chatFab}
        onPress={() => onOpenChat?.(expedition.id)}
      >
        <Text style={styles.chatFabText}>💬</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  map: { flex: 1 },
  driverMarker: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  etaBadge: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    backgroundColor: COLORS.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
  },
  etaText: { color: '#fff', fontWeight: '700', fontSize: SIZES.md },
  card: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 10,
  },
  cardHandle: {
    width: 36,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitle: { fontSize: SIZES.lg, fontWeight: '700', color: COLORS.text },
  stopText: { fontSize: SIZES.sm, color: COLORS.textMuted, marginTop: 2 },
  etaCard: {
    backgroundColor: COLORS.accentLight,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  etaCardValue: { fontSize: 22, fontWeight: '800', color: COLORS.accent },
  etaCardUnit: { fontSize: 10, color: COLORS.accent, fontWeight: '600' },
  driverInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  driverAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  driverName: { fontSize: SIZES.md, fontWeight: '600', color: COLORS.text },
  chatFab: {
    position: 'absolute',
    bottom: 200,
    right: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 6,
  },
  chatFabText: { fontSize: 24 },
  emptyIcon: { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: SIZES.xl, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  emptyDesc: {
    fontSize: SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
});
