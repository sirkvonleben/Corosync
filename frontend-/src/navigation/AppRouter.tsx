/**
 * @file AppRouter.tsx
 * @description Enrutador principal de la aplicación.
 * Orquesta la navegación entre pantallas públicas (Login) y privadas (Drawer y Stack anidados).
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React, { useState, useContext } from 'react';
import { Text, View, TouchableOpacity, Alert, StyleSheet } from 'react-native';

// [B] Librerías de terceros (Vendor)
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
  createDrawerNavigator, 
  DrawerContentScrollView, 
  DrawerItemList, 
  DrawerContentComponentProps 
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// [C] Componentes, Hooks, Utils y Estilos internos
import { AuthContext, useAuth } from '../context/AuthContext';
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
import { SettingsView } from '../screens/Perfil/views/SettingsView';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
const Stack = createNativeStackNavigator();
const Drawer = createDrawerNavigator();

// Constantes inmutables
const STORAGE_KEYS = {
  SESSION: '@integrante_session',
} as const;

const ROUTES = {
  LOGIN: 'Login',
  MAIN_DRAWER: 'MainDrawer',
  DASHBOARD: 'Dashboard',
  REPERTORIO: 'Repertorio',
  CALENDARIO: 'Calendario',
  MEMBERS: 'Members',
  TUNER: 'Tuner',
  PROFILE: 'Profile',
  CORO_CONFIG: 'CoroConfig',
  PLANS: 'Plans',
  SETTINGS: 'Settings',
  NEW_EVENT: 'NewEvent',
  NEW_SONG: 'NewSong',
  SONG_DETAIL: 'SongDetail',
} as const;

const COLORS = {
  PRIMARY: '#2563eb',
  PRIMARY_LIGHT: '#eff6ff',
  PRIMARY_BORDER: '#bfdbfe',
  PRIMARY_DARK: '#1d4ed8',
  TEXT_MAIN: '#334155',
  TEXT_MUTED: '#64748b',
  TEXT_SECONDARY: '#475569',
  BG_MAIN: '#ffffff',
  BORDER_LIGHT: '#f1f5f9',
  PREMIUM_BG: '#fef3c7',
  PREMIUM_TEXT: '#b45309',
  PREMIUM_ICON: '#d97706',
} as const;

const UI_TEXTS = {
  LOGOUT_TITLE: 'Cerrar Sesión',
  LOGOUT_MSG: '¿Seguro que deseas salir?',
  CANCEL: 'Cancelar',
  LOGOUT_CONFIRM: 'Salir',
} as const;

// Configuración de pantallas del Drawer para evitar repetir JSX
const DRAWER_SCREENS = [
  { name: ROUTES.DASHBOARD, component: DashboardView, label: 'Próximos eventos', icon: 'home-outline' as const },
  { name: ROUTES.REPERTORIO, component: RepertoryView, label: 'Repertorio', icon: 'book-outline' as const },
  { name: ROUTES.CALENDARIO, component: FullCalendarView, label: 'Calendario', icon: 'calendar-outline' as const },
  { name: ROUTES.MEMBERS, component: MembersView, label: 'Integrantes', icon: 'people-outline' as const },
  { name: ROUTES.TUNER, component: TunerView, label: 'Afinador', icon: 'options-outline' as const },
  { name: ROUTES.PROFILE, component: ProfileView, label: 'Gestión de perfil', icon: 'person-outline' as const },
  { name: ROUTES.CORO_CONFIG, component: CoroView, label: 'Gestión de coros', icon: 'business-outline' as const },
];

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
/**
 * Hook para manejar la autenticación de la app (desacopla AsyncStorage del Router)
 */
function useAppAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRole, setUserRole] = useState('');

  const handleLogin = (name: string, role: string) => {
    setUserRole(role);
    setIsAuthenticated(true);
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem(STORAGE_KEYS.SESSION);
    setIsAuthenticated(false);
    setUserRole('');
  };

  return { isAuthenticated, userRole, handleLogin, handleLogout };
}

/**
 * Subcomponente para renderizar el contenido lateral (Drawer)
 */
function CustomDrawerContent(props: DrawerContentComponentProps) {
  const { handleLogout } = useAuth();

  // Mock de datos del plan
  const planData = {
    diasRestantes: 14,
    planActual: "Free Trial",
  };

  const confirmLogout = () => {
    Alert.alert(UI_TEXTS.LOGOUT_TITLE, UI_TEXTS.LOGOUT_MSG, [
      { text: UI_TEXTS.CANCEL, style: 'cancel' }, 
      { text: UI_TEXTS.LOGOUT_CONFIRM, style: 'destructive', onPress: () => handleLogout() }
    ]);
  };

  return (
    <View style={styles.drawerContainer}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.drawerScroll}>
        
        {/* Cabecera del Drawer */}
        <View style={styles.drawerHeader}>
          <TouchableOpacity onPress={() => props.navigation.closeDrawer()} style={styles.closeBtn}>
            <Ionicons name="close" size={26} color={COLORS.TEXT_MUTED} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.planBadge}
            onPress={() => props.navigation.navigate(ROUTES.PLANS)}
          >
            <Ionicons name="time-outline" size={16} color={COLORS.PRIMARY} style={styles.iconMargin} />
            <Text style={styles.planBadgeText}>
              {planData.diasRestantes} días • {planData.planActual}
            </Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.drawerItemsWrapper}>
          <DrawerItemList {...props} />
        </View>
      </DrawerContentScrollView>

      {/* Zona Inferior del Drawer */}
      <View style={styles.drawerFooter}>
        <TouchableOpacity 
          style={styles.footerBtn} 
          onPress={() => props.navigation.navigate(ROUTES.SETTINGS)}
        >
          <Ionicons name="settings-outline" size={24} color={COLORS.TEXT_SECONDARY} />
          <Text style={styles.footerBtnText}>Configuración</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.footerBtn, styles.premiumBtn]} 
          onPress={() => props.navigation.navigate(ROUTES.PLANS)}
        >
          <Ionicons name="star" size={20} color={COLORS.PREMIUM_ICON} />
          <Text style={[styles.footerBtnText, styles.premiumBtnText]}>Planes Premium</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.footerBtn} 
          onPress={confirmLogout}
        >
          <Ionicons name="log-out-outline" size={24} color={COLORS.TEXT_MAIN} />
          <Text style={styles.logoutBtnText}>Cerrar Sesión</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/**
 * Subcomponente de Navegación del Drawer Principal
 */
function MainDrawer({ route }: any) {
  const { role } = route.params || { role: 'director' };
  
  return (
    <Drawer.Navigator 
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      initialRouteName={ROUTES.DASHBOARD}
      screenOptions={{
        drawerPosition: 'right',
        headerShown: false,
        drawerActiveBackgroundColor: COLORS.PRIMARY_LIGHT,
        drawerActiveTintColor: COLORS.PRIMARY,
        drawerInactiveTintColor: COLORS.TEXT_SECONDARY,
        drawerStyle: { backgroundColor: COLORS.BG_MAIN, width: 280 },
        drawerLabelStyle: { fontSize: 16, fontWeight: '600', marginLeft: -10 },
      }}
    >
      {DRAWER_SCREENS.map((screen) => (
        <Drawer.Screen 
          key={screen.name}
          name={screen.name} 
          component={screen.component} 
          options={{ 
            drawerLabel: screen.label, 
            drawerIcon: ({ color }) => <Ionicons name={screen.icon} size={22} color={color} /> 
          }} 
        />
      ))}
    </Drawer.Navigator>
  );
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function AppRouter() {
  // A. Estado de Interfaz (Local) / B. Orquestación / Hooks de Dominio
  const { isAuthenticated, userRole, handleLogin, handleLogout } = useAppAuth();

  // E. Renderizado Principal (Happy Path)
  return (
    <AuthContext.Provider value={{ handleLogout }}>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          
          {!isAuthenticated ? (
            <Stack.Screen name={ROUTES.LOGIN}>
              {() => <LoginView onLoginSuccess={handleLogin} />}
            </Stack.Screen>
          ) : (
            <Stack.Group>
              <Stack.Screen 
                name={ROUTES.MAIN_DRAWER} 
                component={MainDrawer} 
                initialParams={{ role: userRole }} 
              />
              <Stack.Screen name={ROUTES.NEW_EVENT} component={NewEventView} />
              <Stack.Screen name={ROUTES.NEW_SONG} component={NewSongView} />
              <Stack.Screen name={ROUTES.SONG_DETAIL} component={SongDetailView} />
              <Stack.Screen name={ROUTES.PLANS} component={PlansView} /> 
              <Stack.Screen name={ROUTES.SETTINGS} component={SettingsView} />
            </Stack.Group>
          )}

        </Stack.Navigator>
      </NavigationContainer>
    </AuthContext.Provider>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  drawerContainer: { flex: 1 },
  drawerScroll: { flexGrow: 1 },
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 16, paddingRight: 20, paddingTop: 10, paddingBottom: 20 },
  closeBtn: { padding: 8 },
  planBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.PRIMARY_LIGHT, borderWidth: 1, borderColor: COLORS.PRIMARY_BORDER, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  planBadgeText: { fontSize: 12, fontWeight: '800', color: COLORS.PRIMARY_DARK },
  iconMargin: { marginRight: 6 },
  drawerItemsWrapper: { flex: 1 },
  drawerFooter: { padding: 20, borderTopWidth: 1, borderTopColor: COLORS.BORDER_LIGHT, marginBottom: 20 },
  footerBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 10, marginBottom: 4 },
  footerBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.TEXT_SECONDARY },
  premiumBtn: { backgroundColor: COLORS.PREMIUM_BG, borderRadius: 12, marginBottom: 12 },
  premiumBtnText: { fontWeight: '800', color: COLORS.PREMIUM_TEXT },
  logoutBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.TEXT_MAIN },
});