import React from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/** Knox brand gradient, as on the Recount pages. */
export const KNOX_GRADIENT = ['#FF9363', '#F67374', '#E83C91', '#933A89', '#553984'] as const;

interface Props {
  /** Size of the avatar inside the ring. */
  size:     number;
  /** Accessible label, e.g. "Watch Rupert Lowe's Recount 2026". */
  label:    string;
  onPress:  () => void;
  children: React.ReactNode;
}

/**
 * RecountRing
 * -----------
 * Story-style gradient ring around an avatar with a small play badge.
 * Tapping it plays that politician's Recount 2026. One job.
 */
export function RecountRing({ size, label, onPress, children }: Props) {
  const pad   = Math.max(3, Math.round(size * 0.07));
  const outer = size + pad * 2;
  const gap   = size + 2;
  const badge = Math.max(14, Math.round(size * 0.36));

  return (
    <Pressable
      onPress={(e: any) => { e?.stopPropagation?.(); onPress(); }}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      style={({ hovered }: any) => [
        { width: outer, height: outer, alignItems: 'center', justifyContent: 'center' },
        hovered ? { transform: [{ scale: 1.06 }] } : null,
      ]}
    >
      <LinearGradient
        colors={KNOX_GRADIENT as unknown as [string, string, ...string[]]}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={{ position: 'absolute', width: outer, height: outer, borderRadius: outer / 2 }}
      />
      <View style={{ width: gap, height: gap, borderRadius: gap / 2, backgroundColor: '#07070B', alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </View>
      <View style={[styles.badge, { width: badge, height: badge, borderRadius: badge / 2 }]}>
        <Text style={[styles.play, { fontSize: Math.round(badge * 0.45) }]}>▶</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  badge: {
    position:        'absolute',
    right:           -2,
    bottom:          -2,
    backgroundColor: '#E83C91',
    borderWidth:     2,
    borderColor:     '#07070B',
    alignItems:      'center',
    justifyContent:  'center',
  },
  play: { color: '#fff', marginLeft: 1 },
});
