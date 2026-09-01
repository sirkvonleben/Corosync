// frontend-snc/src/navigation/AppRouter.tsx 

// ==========================================
// 1. IMPORTACIONES PRINCIPALES
// ==========================================
import React, { useState, createContext, useContext } from 'react';
import { Text, StyleSheet, Platform, View, TouchableOpacity } from 'react-native';

// Navegación
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
// 👉 CRÍTICO: Importamos BottomTabBar para poder envolver la barra nativa
import { createBottomTabNavigator, BottomTabBar } from '@react-navigation/bottom-tabs'; 

// Utilidades
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Importación de Vistas (Pantallas)
import { LoginView } from '../screens/Auth/views/LoginView';
import { MyScheduleView } from '../screens/Eventos/views/MyScheduleView';
import { NewEventView } from '../screens/Eventos/views/NewEventView';
import { MembersView } from '../screens/Integrantes/views/MembersView';
import { ProfileView } from '../screens/Perfil/views/ProfileView';
import { RepertoryView } from '../screens/Repertorio/views/RepertoryView';
import { NewSongView } from '../screens/Repertorio/views/NewSongView';
import { SongDetailView } from '../screens/Repertorio/views/SongDetailView';

// ==========================================
// 2. CONTEXTO DE AUTENTICACIÓN GLOBAL
// ==========================================
// Esto permite que cualquier pantalla sepa si hay un usuario logueado o pueda cerrar sesión
const AuthContext = createContext<any>(null);
export const useAuth = () => useContext(AuthContext);

// ==========================================
// 3. INICIALIZACIÓN DE NAVEGADORES
// ==========================================
const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// ==========================================
// 4. MENÚ DE PESTAÑAS (BARRA INFERIOR + BOTÓN FLOTANTE)
// ==========================================
function MainTabs({ route }: any) {
  const insets = useSafeAreaInsets();
  const { role } = route.params || { role: 'director' };

  return (
    <Tab.Navigator 
      initialRouteName="Calendario" 
      
      // 👇 CUSTOM TAB BAR: Envuelve la barra nativa y el botón para sincronizarlos en la misma capa 👇
      tabBar={(props) => {
        // Extrae el nombre exacto de la pestaña activa en tiempo real ('Calendario' o 'Repertorio')
        const currentTab = props.state.routeNames[props.state.index];

        return (
          // Este View "transparente" es el contenedor maestro que envuelve la barra y el botón
          <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'transparent' }}>
            
            {/* 1. Renderiza la barra inferior nativa original */}
            <BottomTabBar {...props} />

            {/* 2. Renderiza el botón (+) superpuesto a la barra */}
            {role === 'director' && (
              <TouchableOpacity 
                style={[styles.globalFabContainer, { bottom: insets.bottom +60 }]} 
                activeOpacity={0.9} 
                onPress={() => {
                  // Lógica dinámica: Decide qué pantalla abrir basándose en la pestaña actual
                  if (currentTab === 'Calendario') {
                    props.navigation.navigate('NewEvent');
                  } else {
                    props.navigation.navigate('NewSong');
                  }
                }}
              >
                <View style={styles.globalFab}><Text style={styles.globalFabText}>+</Text></View>
              </TouchableOpacity>
            )}
          </View>
        );
      }}
      
      // 👉 ESTILOS GENERALES DE LA BARRA INFERIOR
      screenOptions={{ 
        headerShown: false, 
        tabBarStyle: {
          borderTopWidth: 1,
          borderTopColor: '#e2e8f0',
          backgroundColor: '#ffffff',
          height: 65 + insets.bottom,
          paddingBottom: Platform.OS === 'android' ? insets.bottom + 5 : insets.bottom,
          elevation: 0, // CRÍTICO: Debe ser 0 para que no tape al botón en Android
          shadowOpacity: 0
        }, 
        tabBarShowLabel: true, 
        tabBarActiveTintColor: '#2563eb', 
        tabBarInactiveTintColor: '#94a3b8',
        tabBarItemStyle: {
          justifyContent: 'center',
          paddingTop: 8,
          paddingBottom: 8,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4
        }
      }}
    >
      <Tab.Screen name="Repertorio" component={RepertoryView} options={{ tabBarIcon: () => <Text style={{fontSize: 20}}>📖</Text> }} />
      <Tab.Screen name="Calendario" component={MyScheduleView} options={{ tabBarIcon: () => <Text style={{fontSize: 20}}>📅</Text> }} />
    </Tab.Navigator>
  );
}

// ==========================================
// 5. ENRUTADOR PRINCIPAL (EL CEREBRO DE LA APP)
// ==========================================
export const AppRouter = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState('');

  // 👉 Función para iniciar sesión y guardar el rol
  const handleLogin = (name: string, role: string) => {
    setUserRole(role); 
    setIsAuthenticated(true);
  };

  // 👉 Función para cerrar sesión, limpia el almacenamiento y devuelve al Login
  const handleLogout = async () => {
    await AsyncStorage.removeItem('@integrante_session');
    setIsAuthenticated(false); 
    setUserRole('');
  };

  return (
    <AuthContext.Provider value={{ handleLogout }}>
      <NavigationContainer>
        {/* Stack Principal: Gestiona qué se muestra en toda la pantalla */}
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          
          {/* Si NO está autenticado, atrapa al usuario en el Login */}
          {!isAuthenticated ? (
            <Stack.Screen name="Login">
              {() => <LoginView onLoginSuccess={handleLogin} />}
            </Stack.Screen>
          ) : (
            
            /* Si SÍ está autenticado, le da acceso a todas las rutas */
            <>
              {/* Ruta Principal: Carga la barra de pestañas que hicimos arriba */}
              <Stack.Screen name="MainTabs" component={MainTabs} initialParams={{ role: userRole }} />
              
              {/* Rutas Secundarias: Pantallas completas que se abren por encima de las pestañas */}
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

// ==========================================
// 6. ESTILOS LOCALES (Solo para el botón flotante en este caso)
// ==========================================
const styles = StyleSheet.create({
  
  // 👉 Posicionamiento del Botón (+) Global
  globalFabContainer: { 
    position: 'absolute', 
    right: 24, 
    zIndex: 9999, // Fuerza al contenedor a estar en la capa más alta
    elevation: 9999 // Fuerza a Android a renderizarlo arriba de la barra
  },
  
  // 👉 Diseño visual del Botón (+) Circular
  globalFab: { 
    width: 60, 
    height: 60, 
    borderRadius: 30, 
    backgroundColor: '#2563eb', 
    justifyContent: 'center', 
    alignItems: 'center', 
    shadowColor: '#2563eb', 
    shadowOffset: { width: 0, height: 6 }, 
    shadowOpacity: 0.4, 
    shadowRadius: 8, 
    elevation: 8, 
    borderWidth: 2, 
    borderColor: '#ffffff' 
  },
  
  // 👉 Texto (+) del botón
  globalFabText: { 
    color: '#ffffff', 
    fontSize: 32, 
    fontWeight: '300', 
    marginTop: -2 
  },
});