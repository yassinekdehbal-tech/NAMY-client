import React, { useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Text, Modal } from 'react-native';
import { COLORS } from '../lib/theme';
import TodayScreen from '../screens/vendeur/TodayScreen';
import VendeurHistoryScreen from '../screens/vendeur/VendeurHistoryScreen';
import ExpeditionDetailScreen from '../screens/vendeur/ExpeditionDetailScreen';
import ChatScreen from '../components/ChatScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function TodayStack({ userProfile }) {
  return (
    <Stack.Navigator>
      <Stack.Screen name="TodayList" options={{ headerShown: false }}>
        {({ navigation }) => (
          <TodayScreen userProfile={userProfile} navigation={navigation} />
        )}
      </Stack.Screen>
      <Stack.Screen
        name="ExpeditionDetail"
        component={ExpeditionDetailScreen}
        options={{
          title: 'Détail expédition',
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
        }}
      />
      <Stack.Screen name="Chat" options={{ headerShown: false }}>
        {({ route, navigation }) => (
          <ChatScreen
            expeditionId={route.params?.expeditionId}
            userId={userProfile.userId}
            userRole="vendeur"
            onClose={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

function HistoryStack({ userProfile }) {
  return (
    <Stack.Navigator>
      <Stack.Screen name="HistoryList" options={{ headerShown: false }}>
        {({ navigation }) => (
          <VendeurHistoryScreen userProfile={userProfile} navigation={navigation} />
        )}
      </Stack.Screen>
      <Stack.Screen
        name="ExpeditionDetail"
        component={ExpeditionDetailScreen}
        options={{
          title: 'Détail expédition',
          headerStyle: { backgroundColor: COLORS.surface },
          headerTintColor: COLORS.text,
        }}
      />
      <Stack.Screen name="Chat" options={{ headerShown: false }}>
        {({ route, navigation }) => (
          <ChatScreen
            expeditionId={route.params?.expeditionId}
            userId={userProfile.userId}
            userRole="vendeur"
            onClose={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}

export default function VendeurNavigator({ userProfile, onLogout }) {
  return (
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
        name="Aujourd'hui"
        options={{
          title: `${userProfile.prenom || 'Vendeur'} — Aujourd'hui`,
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📦</Text>,
        }}
      >
        {() => <TodayStack userProfile={userProfile} />}
      </Tab.Screen>
      <Tab.Screen
        name="Historique"
        options={{
          title: 'Historique',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📋</Text>,
        }}
      >
        {() => <HistoryStack userProfile={userProfile} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}
