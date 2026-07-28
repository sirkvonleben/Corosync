// frontend-snc/src/components/CustomButton.tsx

import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';

interface CustomButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
  style?: ViewStyle;
}

export const CustomButton = ({ 
  title, 
  onPress, 
  variant = 'primary', 
  disabled = false,
  style 
}: CustomButtonProps) => {
  
  const isPrimary = variant === 'primary';

  return (
    <TouchableOpacity 
      style={[
        styles.buttonBase, 
        isPrimary ? styles.primaryBg : styles.secondaryBg,
        disabled && styles.disabledBg,
        style
      ]} 
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={[
        styles.textBase, 
        isPrimary ? styles.primaryText : styles.secondaryText,
        disabled && styles.disabledText
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  buttonBase: {
    borderRadius: 14, 
    paddingVertical: 16, 
    alignItems: 'center', 
    justifyContent: 'center',
  },
  primaryBg: {
    backgroundColor: '#2563eb',
    shadowColor: '#2563eb', 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 8, 
    elevation: 4,
  },
  secondaryBg: {
    backgroundColor: '#ffffff', 
    borderWidth: 1, 
    borderColor: '#e2e8f0',
  },
  disabledBg: {
    backgroundColor: '#94a3b8', 
    shadowOpacity: 0,
    borderColor: 'transparent',
  },
  textBase: {
    fontWeight: '800', 
    fontSize: 15,
  },
  primaryText: { color: '#ffffff' },
  secondaryText: { color: '#475569' },
  disabledText: { color: '#ffffff' }
});