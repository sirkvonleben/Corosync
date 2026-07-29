// frontend-snc/src/components/EventCard.tsx

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { CoroEvent } from '../models/types';

interface EventCardProps {
  evento: CoroEvent;
  onDelete?: (id: string, titulo: string) => void;
}

export const EventCard = ({ evento, onDelete }: EventCardProps) => {
  // Configuramos colores y textos dinámicos según el tipo de evento
  let borderColor = '#3b82f6'; // Azul por defecto (Misa)
  let tagBgColor = '#eff6ff';
  let tagTextColor = '#2563eb';
  let tagText = 'MISA DOMINICAL';
  let icon = '🎤';
  let groupText = 'Coro completo';

  if (evento.tipo === 'Ensayo') {
    borderColor = '#a855f7'; // Morado
    tagBgColor = '#faf5ff';
    tagTextColor = '#9333ea';
    tagText = 'ENSAYO GENERAL';
    icon = '👥';
    groupText = 'Voces';
  } else if (evento.tipo === 'Retiro') {
    borderColor = '#d97706'; // Naranja
    tagBgColor = '#fffbeb';
    tagTextColor = '#d97706';
    tagText = 'RETIRO';
  }

  // Formatear la fecha (ej. "Dom 28")
  const dateObj = new Date(evento.fecha + 'T12:00:00'); 
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const diaSemana = dias[dateObj.getDay()];
  const diaNumero = dateObj.getDate().toString().padStart(2, '0');
  const fechaCorta = `${diaSemana} ${diaNumero}`;

  return (
    <TouchableOpacity 
      style={styles.card} 
      activeOpacity={0.8}
      onLongPress={() => onDelete && onDelete(evento.id, evento.titulo)}
    >
      {/* Franja lateral de color */}
      <View style={[styles.leftBorder, { backgroundColor: borderColor }]} />

      <View style={styles.content}>
        {/* Fila Superior: Etiqueta y Fecha */}
        <View style={styles.headerRow}>
          <View style={[styles.tag, { backgroundColor: tagBgColor }]}>
            <Text style={[styles.tagText, { color: tagTextColor }]}>{tagText}</Text>
          </View>
          <View style={styles.dateContainer}>
            <Text style={styles.dateText}>{fechaCorta}</Text>
            <Text style={styles.timeText}>{evento.hora || '08:00 AM'}</Text>
          </View>
        </View>

        {/* Fila Central: Título y Descripción */}
        <Text style={styles.title}>{evento.titulo}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {evento.descripcion || 'Revisar partitura. Llegar 30 mins antes para afinar instrumentos.'}
        </Text>

        {/* Fila Inferior: Píldora de Asistentes */}
        <View style={styles.footerRow}>
          <View style={styles.footerPill}>
            <Text style={styles.footerIcon}>{icon}</Text>
            <Text style={styles.footerText}>{groupText}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    marginHorizontal: 24,
    marginBottom: 16,
    flexDirection: 'row',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  leftBorder: {
    width: 6,
    height: '100%',
    borderTopLeftRadius: 16,
    borderBottomLeftRadius: 16,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tagText: {
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  dateContainer: {
    alignItems: 'flex-end',
  },
  dateText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  timeText: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 2,
    fontWeight: '600',
  },
  title: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
    marginBottom: 16,
  },
  footerRow: {
    flexDirection: 'row',
  },
  footerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  footerIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  footerText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
});