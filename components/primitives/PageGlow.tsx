import React, { useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { accent } from '@/theme/colors';

/**
 * PageGlow
 * ---------
 * The soft indigo radial from the Figma backgrounds: a 1379×852 ellipse,
 * centred at 50% / 55%. Position it with `style` (absolute offsets); it
 * never takes touches.
 *
 * One job: paint one background glow.
 */
export function PageGlow({ style }: { style?: StyleProp<ViewStyle> }) {
  // Per-instance id: a page draws two glows, and a shared id can resolve to a
  // def that has since unmounted (see KnoxLogo).
  const id = `page-glow-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <View style={[styles.wrap, style]} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={id} cx="50%" cy="55%" r="46.45%">
            <Stop offset="0"   stopColor={accent.indigo} stopOpacity={0.22} />
            <Stop offset="0.6" stopColor={accent.indigo} stopOpacity={0.05} />
            <Stop offset="1"   stopColor={accent.indigo} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    width:    1379,
    height:   852,
  },
});
