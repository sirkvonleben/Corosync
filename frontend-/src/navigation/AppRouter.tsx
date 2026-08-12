// frontend-snc/src/navigation/AppRouter.tsx

import React, { useState, createContext, useContext } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, StyleSheet, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { LoginView } from '../screens/Auth/views/LoginView';
import { MyScheduleView } from '../screens/Eventos/views/MyScheduleView';
import { NewEventView } from '../screens/Eventos/views/NewEventView';
import { MembersView } from '../screens/Integrantes/views/MembersView';
import { ProfileView } from '../screens/Perfil/views/ProfileView';
import { RepertoryView } from '../screens/Repertorio/views/RepertoryView';
import { NewSongView } from '../screens/Repertorio/views/NewSongView';
import { SongDetailView } from '../screens/Repertorio/views/SongDetailView';

const AuthContext = createContext<any>(null);
export const useAuth = () => useContext(AuthContext);

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// 👇 ELIMINAMOS EL BOTÓN CENTRAL, QUEDAN SOLO LAS 2 PESTAÑAS 👇
function MainTabs({ route }: any) {
  const { role } = route.params || { role: 'director' };
  
  return (
    <Tab.Navigator initialRouteName="Calendario" screenOptions={{ headerShown: false, tabBarStyle: styles.tabBar, tabBarShowLabel: true, tabBarActiveTintColor: '#2563eb', tabBarInactiveTintColor: '#94a3b8' }}>
      <Tab.Screen name="Repertorio" component={RepertoryView} options={{ tabBarIcon: () => <Text>📖</Text> }} />
      <Tab.Screen name="Calendario" component={MyScheduleView} options={{ tabBarIcon: () => <Text>📅</Text> }} />
    </Tab.Navigator>
  );
}

export const AppRouter = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState('');

  const handleLogin = (name: string, role: string) => {
    setUserRole(role); setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('@integrante_session');
    setIsAuthenticated(false); setUserRole('');
  };

  return (
    <AuthContext.Provider value={{ handleLogout }}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!isAuthenticated ? (
            <Stack.Screen name="Login">{() => <LoginView onLoginSuccess={handleLogin} />}</Stack.Screen>
          ) : (
            <>
              <Stack.Screen name="MainTabs" component={MainTabs} initialParams={{ role: userRole }} />
              <Stack.Screen name="NewEvent" component={NewEventView} />
              <Stack.Screen name="Members" component={MembersView} />
              <Stack.Screen name="Profile" component={ProfileView} />
              <Stack.Screen name="NewSong" component={NewSongView} />
              <Stack.Screen name="SongDetail" component={SongDetailView} />
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
};

const styles = StyleSheet.create({
  tabBar: { height: Platform.OS === 'android' ? 80 : 85, paddingBottom: Platform.OS === 'android' ? 20 : 25, borderTopWidth: 1, borderTopColor: '#e2e8f0', backgroundColor: '#ffffff', elevation: 10, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: -4 } },
});