// frontend-snc/src/navigation/AppRouter.tsx

import React, { useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';

import { LoginView } from '../screens/Auth/views/LoginView';
import { MyScheduleView } from '../screens/Eventos/views/MyScheduleView';
import { NewEventView } from '../screens/Eventos/views/NewEventView';

const PlaceholderScreen = ({ title }: { title: string }) => (
  <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
    <Text style={{ fontSize: 20, fontWeight: 'bold' }}>{title}</Text>
  </View>
);

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs({ route }: any) {
  // Extraemos el nombre del usuario logueado que viene desde la ruta
  const { userName } = route.params || { userName: 'Usuario' };

  return (
    <Tab.Navigator
      initialRouteName="Calendario" 
      screenOptions={{
        headerShown: false,
        tabBarStyle: styles.tabBar,
        tabBarShowLabel: true,
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: '#94a3b8',
      }}
    >
      <Tab.Screen 
        name="Repertorio" 
        component={() => <PlaceholderScreen title="Pantalla de Repertorio" />} 
        options={{ tabBarIcon: () => <Text>📖</Text> }}
      />
      
      <Tab.Screen 
        name="Crear" 
        component={NewEventView} 
        options={{
          tabBarLabel: '',
          tabBarIcon: () => (
            <View style={styles.floatingButton}>
              <Text style={styles.floatingButtonText}>+</Text>
            </View>
          ),
        }}
      />
      
      <Tab.Screen 
        name="Calendario" 
        // Le pasamos el nombre del usuario a tu vista del Calendario
        children={() => <MyScheduleView userName={userName} />} 
        options={{ tabBarIcon: () => <Text>📅</Text> }}
      />
    </Tab.Navigator>
  );
}

export const AppRouter = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userName, setUserName] = useState('');

  const handleLogin = (name: string) => {
    setUserName(name);
    setIsAuthenticated(true);
  };

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <Stack.Screen name="Login">
            {() => <LoginView onLoginSuccess={handleLogin} />}
          </Stack.Screen>
        ) : (
          <Stack.Screen 
            name="MainTabs" 
            component={MainTabs} 
            initialParams={{ userName }} 
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabBar: {
    height: 65,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: -4 },
  },
  floatingButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2563eb',
    justifyContent: 'center',
    alignItems: 'center',
    top: -20, 
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  floatingButtonText: {
    color: '#ffffff',
    fontSize: 32,
    fontWeight: '300',
    marginTop: -2,
  }
});