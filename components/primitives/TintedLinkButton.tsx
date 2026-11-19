import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text } from 'react-native';
import { Link, type Href } from 'expo-router';
import { knox, neutral } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { font, weight } from '@/theme/typography';

/**
 * TintedLinkButton
 * -----------------
 * Sharp-cornered outline button with a 12% tint of its colour, for page-level
 * actions that navigate (404, no access). A real link on web (<a href>), so
 * it can be opened in a new tab.
 *
 *   accent — Knox pink, the main action
 *   muted  — secondary grey
 *
 * One job: a navigating outline button.
 */
type Tone = 'accent' | 'muted';

interface Props {
  label:    string;
  href:     Href;
  tone?:    Tone;
  onPress?: () => void;
}

const TONES: Record<Tone, { color: string; fill: string; fillHover: string }> = {
  accent: { color: knox.primaryPink, fill: knox.primaryPink + '1F', fillHover: knox.primaryPink + '33' },  // 12% / 20%
  muted:  { color: neutral.textMid,  fill: neutral.textMid + '1F',  fillHover: neutral.textMid + '33' },
};

export function TintedLinkButton({ label, href, tone = 'accent', onPress }: Props) {
  const t = TONES[tone];
  // Hover lives in state and the style is flattened: Link's asChild slot
  // passes neither a style function nor a style array to the DOM correctly.
  const [hovered, setHovered] = useState(false);
  return (
    <Link href={href} asChild>
      <Pressable
        onPress={onPress}
        onHoverIn={() => setHovered(true)}
        onHoverOut={() => setHovered(false)}
        accessibilityRole="link"
        style={StyleSheet.flatten([styles.btn, { borderColor: t.color, backgroundColor: hovered ? t.fillHover : t.fill }])}
      >
        <Text style={[styles.label, { color: t.color }]}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  btn: {
    borderWidth:       1,
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.sm,
    ...Platform.select({
      web: {
        cursor:             'pointer',
        transitionProperty: 'background-color',
        transitionDuration: '180ms',
      } as any,
      default: {},
    }),
  },
  label: {
    fontFamily:    font.ui,
    fontWeight:    weight.regular,
    fontSize:      11,
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
});
