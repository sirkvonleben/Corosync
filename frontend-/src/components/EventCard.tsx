// frontend-snc/src/components/EventCard.tsx

import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { CoroEvent } from '../models/types';

// Definimos los 'Props' (parámetros) que este componente necesita recibir
interface EventCardProps {
  evento: CoroEvent;
  onDelete: (id: string, titulo: string) => void;
}

export const EventCard = ({ evento, onDelete }: EventCardProps) => {
  // Helpers encapsulados en el componente
  const getSemanticStyle = (tipo: string) => {
    switch (tipo) {
      case 'Misa': return { border: '#3b82f6', bgBadge: '#eff6ff', textBadge: '#2563eb', icon: '⛪' };
      case 'Ensayo': return { border: '#a855f7', bgBadge: '#faf5ff', textBadge: '#9333ea', icon: '🎤' };
      default: return { border: '#f59e0b', bgBadge: '#fffbeb', textBadge: '#d97706', icon: '🎸' };
    }
  };

  const semantica = getSemanticStyle(evento.tipo);

  return (
    <View style={styles.eventCard}>
      <View style={[styles.cardLeftBorder, { backgroundColor: semantica.border }]} />
      
      <TouchableOpacity 
        style={styles.deleteBtn} 
        onPress={() => onDelete(evento.id, evento.titulo)}
      >
        <Text style={styles.deleteBtnIcon}>🗑️</Text>
      </TouchableOpacity>

      <View style={styles.cardHeader}>
        <View style={[styles.typeBadge, { backgroundColor: semantica.bgBadge }]}>
          <Text style={[styles.typeBadgeText, { color: semantica.textBadge }]}>
            {evento.tipo.toUpperCase()}
          </Text>
        </View>
        <Text style={styles.timeText}>🕒 {evento.hora}</Text>
      </View>

      <Text style={styles.eventTitle}>{evento.titulo}</Text>
      
      <View style={styles.locationContainer}>
        <Text style={styles.locationIcon}>📍</Text>
        <Text style={styles.locationText}>{evento.lugar}</Text>
      </View>
    </View>
  );
};

// Estilos extraídos de la vista principal
const styles = StyleSheet.create({
  eventCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    marginHorizontal: 20, 
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    position: 'relative',
    overflow: 'hidden',
  },
  cardLeftBorder: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
  },
  deleteBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    padding: 8,
    zIndex: 2,
    backgroundColor: '#fef2f2',
    borderRadius: 8,
  },
  deleteBtnIcon: {
    fontSize: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingRight: 40,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  timeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
    paddingRight: 30,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationIcon: {
    fontSize: 12,
  },
  locationText: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  }
});