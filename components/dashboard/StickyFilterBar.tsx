import React from 'react';
import { StyleSheet } from 'react-native';
import { MotiView } from 'moti';
import { glass, neutral } from '@/theme/colors';
import { spacing } from '@/theme/spacing';

/**
 * StickyFilterBar
 * ----------------
 * The strip that holds the dashboard filters under the header once the page's
 * own filter controls have scrolled away (Figma 'Sticky filter bar'). It
 * overlays the top of the scroll area, so the page does not jump when it
 * shows. The caller decides when it is visible.
 *
 * One job: slide the filter strip in and out under the header.
 */
interface Props {
  visible:  boolean;
  /** Desktop: 64px tall, 24px sides. Compact (mobile, tablet): 52px, 16px sides. */
  compact:  boolean;
  children: React.ReactNode;
}

const HIDDEN_OFFSET = -16;

export function StickyFilterBar({ visible, compact, children }: Props) {
  return (
    <MotiView
      pointerEvents={visible ? 'auto' : 'none'}
      aria-hidden={!visible}
      animate={{ opacity: visible ? 1 : 0, translateY: visible ? 0 : HIDDEN_OFFSET }}
      transition={{ type: 'timing', duration: 200 }}
      style={[styles.bar, compact ? styles.barCompact : styles.barDesktop]}
    >
      {children}
    </MotiView>
  );
}

const styles = StyleSheet.create({
  bar: {
    position:          'absolute',
    top:               0,
    left:              0,
    right:             0,
    zIndex:            10,
    justifyContent:    'center',
    backgroundColor:   neutral.felt,
    borderBottomWidth: 1,
    borderBottomColor: glass.border,
  },
  barDesktop: {
    height:            64,
    paddingHorizontal: spacing.xl,
  },
  barCompact: {
    height:            52,
    paddingHorizontal: spacing.base,
  },
});
