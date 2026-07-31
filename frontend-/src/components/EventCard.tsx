// frontend-snc/src/components/EventCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { CoroEvent } from '../models/types';
import { useCoroContext } from '../context/CoroContext'; // <-- IMPORTAMOS EL CONTEXTO

interface EventCardProps {
  evento: CoroEvent;
  onDelete: (id: string, titulo: string) => void;
  onEdit: (evento: CoroEvent) => void;
  isDirector?: boolean;
}

export const EventCard = ({ evento, onDelete, onEdit, isDirector }: EventCardProps) => {
  // 👇 TRAEMOS A TODOS LOS USUARIOS 👇
  const { state } = useCoroContext();
  const allUsers = state.users || [];

  const isMisa = evento.tipo === 'Misa';
  const isEnsayo = evento.tipo === 'Ensayo';

  const typeColor = isMisa ? '#2563eb' : isEnsayo ? '#9333ea' : '#d97706';
  const typeBg = isMisa ? '#eff6ff' : isEnsayo ? '#faf5ff' : '#fffbeb';

  // 👇 FILTRO ANTI-FANTASMAS 👇
  // Solo contamos a los convocados que realmente existen en la base de datos 
  // Y que además pertenecen al coro asignado a este evento
  const validConvocados = (evento.convocados || []).filter(id => {
    const user = allUsers.find(u => u.id === id);
    return user && user.coro === evento.coro;
  });

  const countIntegrantes = validConvocados.length;
  
  const dateObj = new Date(evento.fecha + 'T12:00:00');
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const mesFormat = dateObj.getDate().toString().padStart(2, '0');
  const diaLetra = dias[dateObj.getDay()];

  const formatSeason = (season?: string | null) => {
    if (!season) return null;
    const labels: Record<string, string> = {
      ordinario: 'Tiempo Ordinario', cuaresma: 'Cuaresma', semana_santa: 'Semana Santa', 
      pascua: 'Pascua', pentecostes: 'Pentecostés', adviento: 'Adviento', navidad: 'Navidad', epifania: 'Epifanía'
    };
    return labels[season] || season;
  };
  const seasonLabel = formatSeason(evento.tiempo_liturgico);

  const handleLongPress = () => {
    if (!isDirector) return; 

    Alert.alert(evento.titulo, '¿Deseas eliminar este evento?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Eliminar', onPress: () => onDelete(evento.id, evento.titulo), style: 'destructive' }
    ]);
  };

  return (
    <TouchableOpacity 
      style={styles.cardContainer} 
      activeOpacity={0.8}
      onPress={() => onEdit(evento)} 
      onLongPress={handleLongPress} 
      delayLongPress={500} 
    >
      <View style={[styles.sideIndicator, { backgroundColor: typeColor }]} />
      <View style={styles.cardContent}>
        <View style={styles.cardHeader}>
          <View style={[styles.typePill, { backgroundColor: typeBg }]}>
            <Text style={[styles.typeText, { color: typeColor }]}>{evento.tipo.toUpperCase()}</Text>
          </View>
          <View style={styles.dateBlock}>
            <Text style={styles.dateText}>{diaLetra} {mesFormat}</Text>
            <Text style={styles.timeText}>{evento.hora}</Text>
          </View>
        </View>

        <View style={styles.cardMiddle}>
          <View style={styles.cardMiddleLeft}>
            <Text style={styles.title} numberOfLines={1}>{evento.titulo}</Text>
            {evento.descripcion ? <Text style={styles.descriptionText} numberOfLines={2}>{evento.descripcion}</Text> : null}
          </View>
          <View style={styles.cardMiddleRight}>
            {seasonLabel && <View style={styles.infoBox}><Text style={styles.infoBoxText}>⛪ {seasonLabel}</Text></View>}
          </View>
        </View>

        <View style={styles.cardFooter}>
          <View style={styles.footerLeft}>
            <View style={styles.statPill}>
              <Text style={styles.statText}>👥 {countIntegrantes > 0 ? `${countIntegrantes} Voces` : 'Sin asignar'}</Text>
            </View>
          </View>
          <View style={styles.footerRight}>
            {evento.coro && <View style={styles.infoBox}><Text style={styles.infoBoxText}>🏛️ {evento.coro}</Text></View>}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  cardContainer: { backgroundColor: '#ffffff', borderRadius: 16, marginBottom: 16, marginHorizontal: 24, flexDirection: 'row', overflow: 'hidden', borderWidth: 1, borderColor: '#e2e8f0', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3 },
  sideIndicator: { width: 6 },
  cardContent: { flex: 1, padding: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  typePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  typeText: { fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  dateBlock: { alignItems: 'flex-end' },
  dateText: { fontSize: 15, fontWeight: 'bold', color: '#1e293b' },
  timeText: { fontSize: 12, color: '#64748b', marginTop: 2 },
  cardMiddle: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  cardMiddleLeft: { flex: 1, paddingRight: 10 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1e293b', marginBottom: 4 },
  descriptionText: { fontSize: 13, color: '#94a3b8', fontStyle: 'italic' }, 
  cardMiddleRight: { alignItems: 'flex-end', justifyContent: 'flex-start' },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  footerLeft: { flexDirection: 'row' },
  footerRight: { alignItems: 'flex-end' },
  statPill: { backgroundColor: '#f8fafc', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1, borderColor: '#e2e8f0' },
  statText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  infoBox: { borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: '#ffffff', flexDirection: 'row', alignItems: 'center' },
  infoBoxText: { fontSize: 11, fontWeight: '600', color: '#475569' }
});