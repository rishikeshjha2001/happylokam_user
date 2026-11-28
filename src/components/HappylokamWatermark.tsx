import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Sparkles } from 'lucide-react-native';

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
            happy<Text style={styles.brandAccent}>lokam</Text>
          </Text>
          <Sparkles size={isSmall ? 8 : 10} color="#f43f5e" style={{ marginLeft: 3 }} />
        </View>
      </View>
      {showCenterCurated && (
        <View style={styles.centerCuratedBadge} pointerEvents="none">
          <Text style={styles.curatedBrand}>
            happy<Text style={{ color: '#fb7185' }}>lokam</Text> ✨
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
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.35)',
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
    color: '#ffffff',
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  brandTextMedium: {
    fontSize: 11,
  },
  brandTextSmall: {
    fontSize: 9,
  },
  brandAccent: {
    color: '#fb7185',
    fontWeight: '900',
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
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  curatedSub: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 2,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
});
