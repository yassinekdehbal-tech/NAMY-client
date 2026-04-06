import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { COLORS } from '../lib/theme';
import OrderScreen from '../screens/public/OrderScreen';
import MyOrdersScreen from '../screens/public/MyOrdersScreen';

const Tab = createBottomTabNavigator();

export default function PublicNavigator({ userProfile, onLogout }) {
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
        name="Commander"
        options={{
          title: 'Commander',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📦</Text>,
        }}
      >
        {() => <OrderScreen userProfile={userProfile} />}
      </Tab.Screen>
      <Tab.Screen
        name="MesCommandes"
        options={{
          title: 'Mes commandes',
          tabBarIcon: ({ color }) => <Text style={{ fontSize: 20, color }}>📋</Text>,
        }}
      >
        {() => <MyOrdersScreen userProfile={userProfile} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}
