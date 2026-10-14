/**
 * @file AppRouter.tsx
 * @description Enrutador principal de la aplicación.
 * Orquesta la navegación, hidrata la sesión global y conecta el flujo MFA.
 */

// ============================================================================
// 1. IMPORTACIONES
// ============================================================================
// [A] Core / Framework
import React from 'react';
import { View, Text, TouchableOpacity, Alert, StyleSheet } from 'react-native';

// [B] Librerías de terceros (Vendor)
import { NavigationContainer, RouteProp } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { 
  createDrawerNavigator, 
  DrawerContentScrollView, 
  DrawerItemList, 
  DrawerContentComponentProps 
} from '@react-navigation/drawer';
import { Ionicons } from '@expo/vector-icons';

// [C] Componentes, Hooks, Utils y Estilos internos
import { AuthProvider, useAuth } from '../context/AuthContext';
import { useCoroContext } from '../context/CoroContext';

import { LoginView } from '../screens/Auth/views/LoginView';
import { MfaVerificationView } from '../screens/Auth/views/MfaVerificationView';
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
import { MfaEnrollmentView } from '../screens/Perfil/views/MfaEnrollmentView';

// ============================================================================
// 2. CONTRATOS LOCALES Y CONSTANTES
// ============================================================================
export type RootStackParamList = {
  Login: undefined;
  MfaVerification: { verificationId?: string; emailDestino?: string };
  MainDrawer: { role: string };
  NewEvent: undefined;
  NewSong: undefined;
  SongDetail: undefined;
  Plans: undefined;
  Settings: undefined;
  MfaEnrollment: undefined;
};

export interface DrawerScreenConfig {
  name: string;
  component: React.ComponentType<any>;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export type MainDrawerRouteProp = RouteProp<RootStackParamList, 'MainDrawer'>;
export interface MainDrawerProps {
  route: MainDrawerRouteProp;
}

const ROUTES = {
  LOGIN: 'Login',
  MFA_VERIFICATION: 'MfaVerification',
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
  PRIMARY: '#2563eb', PRIMARY_LIGHT: '#eff6ff', PRIMARY_BORDER: '#bfdbfe', PRIMARY_DARK: '#1d4ed8',
  TEXT_MAIN: '#334155', TEXT_MUTED: '#64748b', TEXT_SECONDARY: '#475569',
  BG_MAIN: '#ffffff', BORDER_LIGHT: '#f1f5f9',
  PREMIUM_BG: '#fef3c7', PREMIUM_TEXT: '#b45309', PREMIUM_ICON: '#d97706',
} as const;

const UI_TEXTS = {
  LOGOUT_TITLE: 'Cerrar Sesión',
  LOGOUT_MSG: '¿Seguro que deseas salir?',
  CANCEL: 'Cancelar',
  LOGOUT_CONFIRM: 'Salir',
  PLAN_LABEL: 'días',
  FREE_TRIAL: 'Free Trial',
  SETTINGS_LBL: 'Configuración',
  PREMIUM_LBL: 'Planes Premium',
} as const;

const DRAWER_SCREENS: DrawerScreenConfig[] = [
  { name: ROUTES.DASHBOARD, component: DashboardView, label: 'Próximos eventos', icon: 'home-outline' },
  { name: ROUTES.REPERTORIO, component: RepertoryView, label: 'Repertorio', icon: 'book-outline' },
  { name: ROUTES.CALENDARIO, component: FullCalendarView, label: 'Calendario', icon: 'calendar-outline' },
  { name: ROUTES.MEMBERS, component: MembersView, label: 'Integrantes', icon: 'people-outline' },
  { name: ROUTES.TUNER, component: TunerView, label: 'Afinador', icon: 'options-outline' },
  { name: ROUTES.PROFILE, component: ProfileView, label: 'Gestión de perfil', icon: 'person-outline' },
  { name: ROUTES.CORO_CONFIG, component: CoroView, label: 'Gestión de coros', icon: 'business-outline' },
];

const UI_CONFIG = {
  DRAWER_WIDTH: 280,
  DRAWER_LBL_MARGIN_LEFT: 12,
  DRAWER_LBL_SIZE: 16,
  ICON_CLOSE_SIZE: 26,
  ICON_DEFAULT_SIZE: 24,
  ICON_NAV_SIZE: 24,
  ICON_PREMIUM_SIZE: 20,
  ICON_TIME_SIZE: 16,
} as const;

// ============================================================================
// 3. SUBRUTINAS, CUSTOM HOOKS Y SERVICIOS LOCALES 
// ============================================================================
const Stack = createNativeStackNavigator<RootStackParamList>();
const Drawer = createDrawerNavigator();

/**
 * Subcomponente para renderizar el contenido lateral (Drawer)
 */
function CustomDrawerContent(props: DrawerContentComponentProps): React.ReactElement {
  const { handleLogout } = useAuth();
  
  // TODO: Obtener del estado global en futuras fases
  const planData = { diasRestantes: 14, planActual: UI_TEXTS.FREE_TRIAL };

  function confirmLogout() {
    Alert.alert(UI_TEXTS.LOGOUT_TITLE, UI_TEXTS.LOGOUT_MSG, [
      { text: UI_TEXTS.CANCEL, style: 'cancel' }, 
      { text: UI_TEXTS.LOGOUT_CONFIRM, style: 'destructive', onPress: () => handleLogout() }
    ]);
  }

  function navigateToPlans() {
    props.navigation.navigate(ROUTES.PLANS as never);
  }

  function navigateToSettings() {
    props.navigation.navigate(ROUTES.SETTINGS as never);
  }

  return (
    <View style={styles.drawerContainer}>
      <DrawerContentScrollView {...props} contentContainerStyle={styles.drawerScroll}>
        
        <View style={styles.drawerHeader}>
          <TouchableOpacity onPress={() => props.navigation.closeDrawer()} style={styles.closeBtn}>
            <Ionicons name="close" size={UI_CONFIG.ICON_CLOSE_SIZE} color={COLORS.TEXT_MUTED} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.planBadge} onPress={navigateToPlans}>
            <Ionicons name="time-outline" size={UI_CONFIG.ICON_TIME_SIZE} color={COLORS.PRIMARY} style={styles.iconMargin} />
            <Text style={styles.planBadgeText}>
              {planData.diasRestantes} {UI_TEXTS.PLAN_LABEL} • {planData.planActual}
            </Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.drawerItemsWrapper}>
          <DrawerItemList {...props} />
        </View>
        
      </DrawerContentScrollView>

      <View style={styles.drawerFooter}>
        <TouchableOpacity style={styles.footerBtn} onPress={navigateToSettings}>
          <Ionicons name="settings-outline" size={UI_CONFIG.ICON_DEFAULT_SIZE} color={COLORS.TEXT_SECONDARY} />
          <Text style={styles.footerBtnText}>{UI_TEXTS.SETTINGS_LBL}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.footerBtn, styles.premiumBtn]} onPress={navigateToPlans}>
          <Ionicons name="star" size={UI_CONFIG.ICON_PREMIUM_SIZE} color={COLORS.PREMIUM_ICON} />
          <Text style={[styles.footerBtnText, styles.premiumBtnText]}>{UI_TEXTS.PREMIUM_LBL}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.footerBtn} onPress={confirmLogout}>
          <Ionicons name="log-out-outline" size={UI_CONFIG.ICON_DEFAULT_SIZE} color={COLORS.TEXT_MAIN} />
          <Text style={styles.logoutBtnText}>{UI_TEXTS.LOGOUT_TITLE}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/**
 * Subcomponente de Navegación del Drawer Principal
 */
function MainDrawer({ route }: MainDrawerProps): React.ReactElement {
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
        drawerStyle: { backgroundColor: COLORS.BG_MAIN, width: UI_CONFIG.DRAWER_WIDTH },
        drawerLabelStyle: { fontSize: UI_CONFIG.DRAWER_LBL_SIZE, fontWeight: '600', marginLeft: UI_CONFIG.DRAWER_LBL_MARGIN_LEFT },
      }}
    >
      {DRAWER_SCREENS.map((screen) => (
        <Drawer.Screen 
          key={screen.name}
          name={screen.name} 
          component={screen.component} 
          options={{ 
            drawerLabel: screen.label, 
            drawerIcon: ({ color }) => <Ionicons name={screen.icon} size={UI_CONFIG.ICON_NAV_SIZE} color={color} /> 
          }} 
        />
      ))}
    </Drawer.Navigator>
  );
}

// ============================================================================
// 4. NÚCLEO / COMPONENTE PRINCIPAL
// ============================================================================
export function AppRouter(): React.ReactElement {
  // A. Estado de Interfaz (Local)
  // B. Orquestación / Hooks de Dominio
  const { role, reloadSession } = useCoroContext();
  
  const isAuthenticated = role !== null;
  const userRole = role || 'director';

  // C. Orquestación de Eventos (Handlers)
  function handleLoginSuccess() {
    reloadSession();
  }

  // D. Cláusulas de Guarda (Early Returns)
  // (La vista depende de condicionales de renderizado interno)

  // E. Renderizado Principal (Happy Path)
  return (
    <AuthProvider>
      <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          
          {!isAuthenticated ? (
            <Stack.Group>
              <Stack.Screen name={ROUTES.LOGIN}>
                {() => <LoginView onLoginSuccess={handleLoginSuccess} />}
              </Stack.Screen>
              
              <Stack.Screen 
                name={ROUTES.MFA_VERIFICATION} 
                component={MfaVerificationView} 
              />
            </Stack.Group>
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
              <Stack.Screen name="MfaEnrollment" component={MfaEnrollmentView} />
            </Stack.Group>
          )}

        </Stack.Navigator>
      </NavigationContainer>
    </AuthProvider>
  );
}

// ============================================================================
// 5. ESTILOS
// ============================================================================
const styles = StyleSheet.create({
  drawerContainer: { flex: 1 },
  centered: { justifyContent: 'center', alignItems: 'center' },
  drawerScroll: { flexGrow: 1 },
  
  drawerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingLeft: 16, paddingRight: 20, paddingTop: 10, paddingBottom: 20 },
  closeBtn: { padding: 8 },
  planBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.PRIMARY_LIGHT, borderWidth: 1, borderColor: COLORS.PRIMARY_BORDER, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  planBadgeText: { fontSize: 12, fontWeight: '800', color: COLORS.PRIMARY_DARK },
  iconMargin: { marginRight: 15 },
  
  drawerItemsWrapper: { flex: 1 },
  
  drawerFooter: { padding: 20, borderTopWidth: 1, borderTopColor: COLORS.BORDER_LIGHT, marginBottom: 20 },
  footerBtn: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 10, marginBottom: 4 },
  footerBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.TEXT_SECONDARY },
  
  premiumBtn: { backgroundColor: COLORS.PREMIUM_BG, borderRadius: 12, marginBottom: 12 },
  premiumBtnText: { fontWeight: '800', color: COLORS.PREMIUM_TEXT },
  logoutBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.TEXT_MAIN },
});