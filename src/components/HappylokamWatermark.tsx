import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface WatermarkProps {
  size?: 'small' | 'medium';
  showCenterCurated?: boolean;
}

export const HappylokamWatermark: React.FC<WatermarkProps> = ({ size = 'medium', showCenterCurated = false }) => {
  const isSmall = size === 'small';
  return (
    <>
      <View style={[styles.badgeContainer, isSmall ? styles.badgeContainerSmall : styles.badgeContainerMedium]} pointerEvents="none">
        <View style={[styles.glassPill, isSmall ? styles.glassPillSmall : styles.glassPillMedium]}>
          <Text style={[styles.brandText, isSmall ? styles.brandTextSmall : styles.brandTextMedium]}>
            happylokam
          </Text>
        </View>
      </View>
      {showCenterCurated && (
        <View style={styles.centerCuratedBadge} pointerEvents="none">
          <Text style={styles.curatedBrand}>
            happylokam
          </Text>
          <Text style={styles.curatedSub}>CURATED CELEBRATION</Text>
        </View>
      )}
    </>
  );
};

export default HappylokamWatermark;

const styles = StyleSheet.create({
  badgeContainer: {
    position: 'absolute',
    zIndex: 10,
  },
  badgeContainerMedium: {
    bottom: 12,
    left: 12,
  },
  badgeContainerSmall: {
    bottom: 6,
    left: 6,
  },
  glassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(225, 29, 72, 0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 3,
  },
  glassPillMedium: {
    paddingHorizontal: 10,
    paddingVertical: 4.5,
  },
  glassPillSmall: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
  },
  brandText: {
    color: '#e11d48',
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  brandTextMedium: {
    fontSize: 11,
  },
  brandTextSmall: {
    fontSize: 9,
  },
  centerCuratedBadge: {
    position: 'absolute',
    top: '36%',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  curatedBrand: {
    color: '#e11d48',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
    textShadowColor: 'rgba(255,255,255,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  curatedSub: {
    color: 'rgba(255, 255, 255, 0.95)',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
