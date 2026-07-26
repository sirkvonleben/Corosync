// frontend-snc/src/screens/Repertorio/views/NewSongView.tsx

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

export const NewSongView = () => {
  // Estados locales temporales (Se reemplazarán en la Sub-tarea de Integración)
  const [titulo, setTitulo] = useState('');
  const [autor, setAutor] = useState('');
  const [tono, setTono] = useState('');
  const [bpm, setBpm] = useState('');
  const [enlace, setEnlace] = useState('');

  return (
    <SafeAreaView style={styles.safeArea}>
      
      {/* HEADER FIJO */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity style={styles.backBtn}>
            <Text style={styles.backBtnIcon}>←</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Nueva Canción</Text>
            <Text style={styles.headerSubtitle}>Agregar al repertorio</Text>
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
            <Text style={styles.cardIcon}>🎵</Text>
            <Text style={styles.cardTitle}>Datos Generales</Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Título de la canción *</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Pescador de Hombres"
              placeholderTextColor="#94a3b8"
              value={titulo}
              onChangeText={setTitulo}
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Autor / Compositor</Text>
            <TextInput
              style={styles.input}
              placeholder="Ej. Cesáreo Gabaráin"
              placeholderTextColor="#94a3b8"
              value={autor}
              onChangeText={setAutor}
            />
          </View>
        </View>

        {/* TARJETA 2: Detalles Técnicos */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardIcon}>🎛️</Text>
            <Text style={styles.cardTitle}>Ficha Técnica</Text>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 12 }]}>
              <Text style={styles.label}>Tono Original *</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Do Mayor, C"
                placeholderTextColor="#94a3b8"
                value={tono}
                onChangeText={setTono}
              />
            </View>
            <View style={[styles.inputGroup, { flex: 1 }]}>
              <Text style={styles.label}>Tempo (BPM)</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. 80"
                placeholderTextColor="#94a3b8"
                keyboardType="numeric"
                value={bpm}
                onChangeText={setBpm}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Enlace de Referencia (Audio)</Text>
            <TextInput
              style={styles.input}
              placeholder="YouTube, Spotify, etc."
              placeholderTextColor="#94a3b8"
              keyboardType="url"
              autoCapitalize="none"
              value={enlace}
              onChangeText={setEnlace}
            />
          </View>
        </View>

        {/* ESPACIO RESERVADO PARA LA LETRA (SCRUM-54) */}

      </ScrollView>

      {/* BOTTOM ACTION BAR */}
      <View style={styles.bottomBar}>
        <TouchableOpacity style={styles.btnCancel}>
          <Text style={styles.btnCancelText}>Cancelar</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnSave}>
          <Text style={styles.btnSaveText}>✓ Guardar Canción</Text>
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
    paddingBottom: 100, // Espacio extra para el Bottom Bar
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