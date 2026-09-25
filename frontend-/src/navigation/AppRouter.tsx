// frontend-snc/src/navigation/AppRouter.tsx

import React, { useState, useContext } from 'react';
import { Text, View, TouchableOpacity, Alert } from 'react-native';

// Navegación
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator, DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';

// Íconos Vectoriales de Expo
import { Ionicons } from '@expo/vector-icons';

// Utilidades
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../context/AuthContext';

// Importación de Vistas
import { LoginView } from '../screens/Auth/views/LoginView';
import { DashboardView } from '../screens/Dashboard/views/DashboardView'; 
import { NewEventView } from '../screens/Eventos/views/NewEventView';
import { MembersView } from '../screens/Integrantes/views/MembersView';
import { ProfileView } from '../screens/Perfil/views/ProfileView';
import { CoroView } from '../screens/Perfil/views/CoroView';
import { RepertoryView } from '../screens/Repertorio/views/RepertoryView';
import { NewSongView } from '../screens/Repertorio/views/NewSongView';
import { SongDetailView } from '../screens/Repertorio/views/SongDetailView';
import { FullCalendarView } from '../screens/Eventos/views/FullCalendarView';
import { TunerView } from '../screens/Afinador/views/TunerView'; 
import { PlansView } from '../screens/Perfil/views/PlansView'; 
import { SettingsView } from '../screens/Perfil/views/SettingsView'; // 👇 NUEVA IMPORTACIÓN

const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

function CustomDrawerContent(props: any) {
  const { handleLogout } = useContext(AuthContext);

  // Variables de estado del plan (Mock para integrar con Firebase luego)
  const diasRestantes = 14;
  const planActual = "Free Trial";

  const confirmLogout = () => {
    Alert.alert('Cerrar Sesión', '¿Seguro que deseas salir?', [
      { text: 'Cancelar', style: 'cancel' }, 
      { text: 'Salir', style: 'destructive', onPress: () => handleLogout() }
    ]);
  };

  return (
    <View style={{ flex: 1 }}>
      <DrawerContentScrollView {...props} contentContainerStyle={{ flexGrow: 1 }}>
        
        {/* 👇 CABECERA CON BOTÓN CERRAR Y CONTADOR DE PLAN 👇 */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 16, paddingRight: 20, paddingTop: 10, paddingBottom: 20 }}>
          <TouchableOpacity onPress={() => props.navigation.closeDrawer()} style={{ padding: 8 }}>
            <Ionicons name="close" size={26} color="#64748b" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#eff6ff', borderWidth: 1, borderColor: '#bfdbfe', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 }}
            onPress={() => props.navigation.navigate('Plans')}
          >
            <Ionicons name="time-outline" size={16} color="#2563eb" style={{ marginRight: 6 }} />
            <Text style={{ fontSize: 12, fontWeight: '800', color: '#1d4ed8' }}>
              {diasRestantes} días • {planActual}
            </Text>
          </TouchableOpacity>
        </View>
        
        <View style={{ flex: 1 }}>
          <DrawerItemList {...props} />
        </View>
      </DrawerContentScrollView>

      {/* 👇 ZONA INFERIOR DEL MENÚ 👇 */}
      <View style={{ padding: 20, borderTopWidth: 1, borderTopColor: '#f1f5f9', marginBottom: 20 }}>
        
        {/* BOTÓN CONFIGURACIÓN */}
        <TouchableOpacity 
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 10, marginBottom: 4 }} 
          onPress={() => props.navigation.navigate('Settings')}
        >
          <Ionicons name="settings-outline" size={24} color="#475569" />
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#475569' }}>Configuración</Text>
        </TouchableOpacity>

        {/* BOTÓN PLANES PREMIUM */}
        <TouchableOpacity 
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 10, backgroundColor: '#fef3c7', borderRadius: 12, marginBottom: 12 }} 
          onPress={() => props.navigation.navigate('Plans')}
        >
          <Ionicons name="star" size={20} color="#d97706" />
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#b45309' }}>Planes Premium</Text>
        </TouchableOpacity>

        {/* BOTÓN CERRAR SESIÓN */}
        <TouchableOpacity 
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 10 }} 
          onPress={confirmLogout}
        >
          <Ionicons name="log-out-outline" size={24} color="#334155" />
          <Text style={{ fontSize: 16, fontWeight: '700', color: '#334155' }}>Cerrar Sesión</Text>
        </TouchableOpacity>

      </View>
    </View>
  );
}

function MainDrawer({ route }: any) {
  const { role } = route.params || { role: 'director' };
  
  return (
    <Drawer.Navigator 
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      initialRouteName="Dashboard"
      screenOptions={{
        drawerPosition: 'right',
        headerShown: false,
        drawerActiveBackgroundColor: '#eff6ff',
        drawerActiveTintColor: '#2563eb',
        drawerInactiveTintColor: '#475569',
        drawerStyle: { backgroundColor: '#ffffff', width: 280 },
        drawerLabelStyle: { fontSize: 16, fontWeight: '600', marginLeft: -10 },
      }}
    >
      <Drawer.Screen 
        name="Dashboard" 
        component={DashboardView} 
        options={{ 
          drawerLabel: 'Próximos eventos', 
          drawerIcon: ({ color }) => <Ionicons name="home-outline" size={22} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="Repertorio" 
        component={RepertoryView} 
        options={{ 
          drawerLabel: 'Repertorio', 
          drawerIcon: ({ color }) => <Ionicons name="book-outline" size={22} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="Calendario" 
        component={FullCalendarView} 
        options={{ 
          drawerLabel: 'Calendario', 
          drawerIcon: ({ color }) => <Ionicons name="calendar-outline" size={22} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="Members" 
        component={MembersView} 
        options={{ 
          drawerLabel: 'Integrantes', 
          drawerIcon: ({ color }) => <Ionicons name="people-outline" size={22} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="Tuner" 
        component={TunerView} 
        options={{ 
          drawerLabel: 'Afinador', 
          drawerIcon: ({ color }) => <Ionicons name="options-outline" size={22} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="Profile" 
        component={ProfileView} 
        options={{ 
          drawerLabel: 'Gestión de perfil', 
          drawerIcon: ({ color }) => <Ionicons name="person-outline" size={22} color={color} /> 
        }} 
      />
      <Drawer.Screen 
        name="CoroConfig" 
        component={CoroView}
        options={{ 
          drawerLabel: 'Gestión de coros', 
          drawerIcon: ({ color }) => <Ionicons name="business-outline" size={22} color={color} /> 
        }} 
      />
    </Drawer.Navigator>
  );
}

export const AppRouter = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState('');

  const handleLogin = (name: string, role: string) => {
    setUserRole(role);
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('@integrante_session');
    setIsAuthenticated(false);
    setUserRole('');
  };

  return (
    <AuthContext.Provider value={{ handleLogout }}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          {!isAuthenticated ? (
            <Stack.Screen name="Login">
              {() => <LoginView onLoginSuccess={handleLogin} />}
            </Stack.Screen>
          ) : (
            <Stack.Group>
              <Stack.Screen name="MainDrawer" component={MainDrawer} initialParams={{ role: userRole }} />
              <Stack.Screen name="NewEvent" component={NewEventView} />
              <Stack.Screen name="NewSong" component={NewSongView} />
              <Stack.Screen name="SongDetail" component={SongDetailView} />
              <Stack.Screen name="Plans" component={PlansView} /> 
              {/* 👇 NUEVA PANTALLA DE CONFIGURACIÓN 👇 */}
              <Stack.Screen name="Settings" component={SettingsView} />
            </Stack.Group>
          )}
        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
};