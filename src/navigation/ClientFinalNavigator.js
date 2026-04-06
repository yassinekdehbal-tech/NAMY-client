import React, { useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, Modal } from 'react-native';
import { COLORS } from '../lib/theme';
import TrackingScreen from '../screens/clientFinal/TrackingScreen';
import HistoryScreen from '../screens/clientFinal/HistoryScreen';
import ChatScreen from '../components/ChatScreen';

const Tab = createBottomTabNavigator();

export default function ClientFinalNavigator({ userProfile, onLogout }) {
  const [chatExpId, setChatExpId] = useState(null);

  return (
    <>
      <Tab.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: COLORS.surface },
          headerTitleStyle: { fontWeight: '600', fontSize: 16, color: COLORS.text },
          tabBarActiveTintColor: COLORS.accent,
          tabBarInactiveTintColor: COLORS.textMuted,
          tabBarStyle: { backgroundColor: COLORS.surface, borderTopColor: COLORS.border },
          headerRight: () => (
            <Text
              onPress={onLogout}
              style={{ color: COLORS.textMuted, fontSize: 12, marginRight: 16 }}
            >
              Déconnexion
            </Text>
          ),
        }}
      >
        <Tab.Screen
          name="Suivi"
          options={{
            title: 'Suivi en direct',
            tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📍</Text>,
          }}
        >
          {() => (
            <TrackingScreen
              userProfile={userProfile}
              onOpenChat={(expId) => setChatExpId(expId)}
            />
          )}
        </Tab.Screen>
        <Tab.Screen
          name="Historique"
          options={{
            title: 'Historique',
            tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📋</Text>,
          }}
        >
          {() => <HistoryScreen userProfile={userProfile} />}
        </Tab.Screen>
      </Tab.Navigator>

      {/* Chat modal */}
      <Modal visible={!!chatExpId} animationType="slide">
        <ChatScreen
          expeditionId={chatExpId}
          userId={userProfile.userId || userProfile.email}
          userRole="client"
          onClose={() => setChatExpId(null)}
        />
      </Modal>
    </>
  );
}
