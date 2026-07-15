// frontend-snc/src/screens/Eventos/views/NewEventView.tsx

import React, { useState } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  ScrollView, 
  StyleSheet,
  SafeAreaView
} from 'react-native';
import { TiempoLiturgico } from '../../../models/types';

export const NewEventView = () => {
  // Estados locales temporales (En la Sub-tarea 3 los cambiaremos por react-hook-form)
  const [titulo, setTitulo] = useState('');
  const [fecha, setFecha] = useState('');
  const [hora, setHora] = useState('');
  const [lugar, setLugar] = useState('Parroquia Principal');
  const [tiempoLiturgico, setTiempoLiturgico] = useState<TiempoLiturgico | ''>('');

  // Arreglo auxiliar para renderizar los "Chips" del tiempo litúrgico de forma elegante en móvil
  const tiemposLiturgicos: { label: string, value: TiempoLiturgico }[] = [
    { label: 'Ordinario', value: 'ordinario' },
    { label: 'Cuaresma', value: 'cuaresma' },
    { label: 'Sem. Santa', value: 'semana_santa' },
    { label: 'Pascua', value: 'pascua' },
    { label: 'Adviento', value: 'adviento' },
    { label: 'Navidad', value: 'navidad' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* HEADER FIJO */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn}>
            <Text style={styles.backBtnIcon}>←</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Nuevo Evento</Text>
            <Text style={styles.headerSubtitle}>Planificación de Calendario</Text>
          </View>
        </View>
      </View>

      {/* ÁREA DE SCROLL PRINCIPAL */}
      <ScrollView 
        style={styles.mainScroll} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        
        {/* TARJETA 1: Datos Generales */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIcon}>ℹ️</Text>
            <Text style={styles.cardTitle}>Datos Generales</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Título del Evento</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Misa Dominical, Retiro..."
              placeholderTextColor="#94a3b8"
              value={titulo}
              onChangeText={setTitulo}
            />
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
              <Text style={styles.label}>Fecha</Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#94a3b8"
                value={fecha}
                onChangeText={setFecha}
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Hora</Text>
              <TextInput
                style={styles.input}
                placeholder="HH:MM"
                placeholderTextColor="#94a3b8"
                value={hora}
                onChangeText={setHora}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Lugar</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Parroquia Principal"
              placeholderTextColor="#94a3b8"
              value={lugar}
              onChangeText={setLugar}
            />
          </View>
        </View>

        {/* TARJETA 2: Contexto Litúrgico */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIcon}>⛪</Text>
            <Text style={styles.cardTitle}>Contexto Litúrgico</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Tiempo (Temporada)</Text>
            
            {/* Scroll Horizontal de Chips para mejor UX en móviles */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
              {tiemposLiturgicos.map((item) => {
                const isSelected = tiempoLiturgico === item.value;
                return (
                  <TouchableOpacity
                    key={item.value}
                    onPress={() => setTiempoLiturgico(item.value)}
                    style={[styles.chip, isSelected && styles.chipSelected]}
                  >
                    <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
          
          {/* Aquí irá la lógica de "Misa" vs "Ensayo" en la HU-02 */}

        </View>

      </ScrollView>

      {/* BOTTOM ACTION BAR (Fija en la parte inferior) */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.btnCancel}>
          <Text style={styles.btnCancelText}>Cancelar</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnSave}>
          <Text style={styles.btnSaveText}>✓ Agendar Evento</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 16,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    zIndex: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backBtnIcon: {
    fontSize: 20,
    color: '#475569',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  mainScroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 100, // Espacio extra para que el scroll pase la bottomBar
    gap: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingBottom: 12,
    marginBottom: 16,
    gap: 8,
  },
  cardIcon: {
    fontSize: 16,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1e293b',
    fontWeight: '600',
  },
  chipsScroll: {
    flexDirection: 'row',
    marginTop: 4,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  chipSelected: {
    backgroundColor: '#eff6ff',
    borderColor: '#bfdbfe',
  },
  chipText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748b',
  },
  chipTextSelected: {
    color: '#2563eb',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 10,
  },
  btnCancel: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnCancelText: {
    color: '#475569',
    fontWeight: '700',
    fontSize: 15,
  },
  btnSave: {
    flex: 2,
    backgroundColor: '#2563eb',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  btnSaveText: {
    color: '#ffffff',
    fontWeight: '800',
    fontSize: 15,
  },
});