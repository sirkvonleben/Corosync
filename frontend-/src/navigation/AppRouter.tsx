// frontend-snc/src/navigation/AppRouter.tsx

import React, { useState, createContext, useContext } from 'react';
import { NavigationContainer, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { LoginView } from '../screens/Auth/views/LoginView';
import { MyScheduleView } from '../screens/Eventos/views/MyScheduleView';
import { NewEventView } from '../screens/Eventos/views/NewEventView';
import { MembersView } from '../screens/Integrantes/views/MembersView';
import { ProfileView } from '../screens/Perfil/views/ProfileView';

const AuthContext = createContext<any>(null);
export const useAuth = () => useContext(AuthContext);

const PlaceholderScreen = ({ title }: { title: string }) => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><Text style={{ fontSize: 20, fontWeight: 'bold' }}>{title}</Text></View>
);

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs({ route }: any) {
  const { role } = route.params || { role: 'director' };
  const navigation = useNavigation<any>();

  return (
    <Tab.Navigator initialRouteName="Calendario" screenOptions={{ headerShown: false, tabBarStyle: styles.tabBar, tabBarShowLabel: true, tabBarActiveTintColor: '#2563eb', tabBarInactiveTintColor: '#94a3b8' }}>
      <Tab.Screen name="Repertorio" component={() => <PlaceholderScreen title="Pantalla de Repertorio" />} options={{ tabBarIcon: () => <Text>📖</Text> }} />
      {/* 👇 Solo mostramos el botón de CREAR EVENTO al Director 👇 */}
      {role === 'director' && (
        <Tab.Screen name="CrearTab" component={View} options={{ tabBarLabel: '', tabBarButton: () => (
            <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('NewEvent')} style={styles.floatingButtonContainer}>
              <View style={styles.floatingButton}><Text style={styles.floatingButtonText}>+</Text></View>
            </TouchableOpacity>
        )}}/>
      )}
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
    await AsyncStorage.removeItem('@integrante_session'); // Limpiamos la memoria del integrante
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
            </>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
};

const styles = StyleSheet.create({
  tabBar: { height: Platform.OS === 'android' ? 80 : 85, paddingBottom: Platform.OS === 'android' ? 20 : 25, borderTopWidth: 1, borderTopColor: '#e2e8f0', backgroundColor: '#ffffff', elevation: 10, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: -4 } },
  floatingButtonContainer: { top: Platform.OS === 'android' ? -25 : -20, justifyContent: 'center', alignItems: 'center' },
  floatingButton: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', shadowColor: '#2563eb', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
  floatingButtonText: { color: '#ffffff', fontSize: 32, fontWeight: '300', marginTop: -2 }
});