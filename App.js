import React, { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { supabase } from './src/lib/supabase';
import { detectRole } from './src/lib/roles';
import { COLORS } from './src/lib/theme';
import AuthNavigator from './src/navigation/AuthNavigator';
import ClientFinalNavigator from './src/navigation/ClientFinalNavigator';
import VendeurNavigator from './src/navigation/VendeurNavigator';
import PublicNavigator from './src/navigation/PublicNavigator';
import SetPasswordScreen from './src/screens/auth/SetPasswordScreen';

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userProfile, setUserProfile] = useState(null);
  const [showSetPassword, setShowSetPassword] = useState(false);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s);
      if (s?.user?.email) {
        resolveRole(s.user.email, s);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, s) => {
        setSession(s);
        if (s?.user?.email) {
          await resolveRole(s.user.email, s);
          // If user logged in via OTP (magic link), propose password creation
          if (_event === 'SIGNED_IN' && !s.user.user_metadata?.has_password) {
            const profile = await detectRole(s.user.email);
            if (profile.role === 'client_final') {
              setShowSetPassword(true);
            }
          }
        } else {
          setUserProfile(null);
          setLoading(false);
        }
      }
    );

    return () => subscription?.unsubscribe();
  }, []);

  async function resolveRole(email, currentSession) {
    try {
      const profile = await detectRole(email);
      setUserProfile(profile);
    } catch (e) {
      console.warn('Role detection error:', e);
      setUserProfile({ role: 'public', email });
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setUserProfile(null);
    setShowSetPassword(false);
  }

  if (loading) {
    return (
      <View style={styles.splash}>
        <Text style={styles.splashLogo}>N A M Y</Text>
        <ActivityIndicator size="large" color={COLORS.accent} style={{ marginTop: 20 }} />
      </View>
    );
  }

  // Not authenticated
  if (!session) {
    return (
      <NavigationContainer>
        <AuthNavigator />
      </NavigationContainer>
    );
  }

  // Client final: propose password creation after first OTP login
  if (showSetPassword && userProfile?.role === 'client_final') {
    return (
      <SetPasswordScreen onSkip={() => setShowSetPassword(false)} />
    );
  }

  // Authenticated — route by role
  return (
    <NavigationContainer>
      {userProfile?.role === 'client_final' && (
        <ClientFinalNavigator userProfile={userProfile} onLogout={handleLogout} />
      )}
      {userProfile?.role === 'vendeur' && (
        <VendeurNavigator userProfile={userProfile} onLogout={handleLogout} />
      )}
      {(userProfile?.role === 'public' || !userProfile?.role) && (
        <PublicNavigator userProfile={userProfile} onLogout={handleLogout} />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLogo: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 8,
    color: COLORS.text,
  },
});
