import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { IndexSwitcher } from './IndexSwitcher';
import { MenuCloseIcon } from './MenuIcons';
import { neutral, glass } from '@/theme/colors';
import { font, weight } from '@/theme/typography';
import { spacing } from '@/theme/spacing';

/**
 * SideSheet
 * ----------
 * The mobile burger menu: a 262px panel that slides in from the right over
 * a dimmed page. Close (×) top-right, the index switcher, then a list of
 * menu items separated by hairlines (Figma 'Side Sheet').
 *
 * Stays mounted while it slides out, so closing animates too. Tapping the
 * dimmed page, the ×, Escape (web) or back (Android) closes it.
 *
 * One job: show the menu items and report which one was picked.
 */

export type SideSheetItem = {
  label:   string;
  onPress: () => void;
};

interface Props {
  visible: boolean;
  onClose: () => void;
  items:   SideSheetItem[];
}

const SHEET_WIDTH = 262;
const OPEN_MS     = 250;
const CLOSE_MS    = 200;

export function SideSheet({ visible, onClose, items }: Props) {
  const progress = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) setMounted(true);
    const anim = Animated.timing(progress, {
      toValue:         visible ? 1 : 0,
      duration:        visible ? OPEN_MS : CLOSE_MS,
      easing:          visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: Platform.OS !== 'web',
    });
    anim.start(({ finished }) => { if (finished && !visible) setMounted(false); });
    return () => anim.stop();
  }, [visible, progress]);

  if (!mounted) return null;

  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [SHEET_WIDTH, 0] });

  // Close first so the sheet slides out while the item's action runs.
  const pick = (item: SideSheetItem) => {
    onClose();
    item.onPress();
  };

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close menu" />
      </Animated.View>

      <Animated.View
        style={[styles.sheet, { transform: [{ translateX }] }]}
        accessibilityViewIsModal
        accessibilityLabel="Menu"
      >
        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close menu"
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
        >
          <MenuCloseIcon color={neutral.textMid} />
        </Pressable>

        <View style={styles.content}>
          <IndexSwitcher compact />
          <View style={styles.list}>
            {items.map(item => (
              <Pressable
                key={item.label}
                onPress={() => pick(item)}
                accessibilityRole="link"
                style={({ pressed }) => [styles.item, pressed && styles.pressed]}
              >
                {({ hovered }: any) => (
                  <>
                    <View style={styles.itemBtn}>
                      <Text style={[styles.itemLabel, hovered && styles.itemLabelHovered]}>{item.label}</Text>
                    </View>
                    <View style={styles.hairline} />
                  </>
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    // Lighter than the search's 80% dim so the sheet's edge stays visible.
    backgroundColor: neutral.felt + '99',  // 60%
  },
  sheet: {
    position:        'absolute',
    top:             0,
    right:           0,
    bottom:          0,
    width:           SHEET_WIDTH,
    backgroundColor: neutral.felt,
    shadowColor:     '#000',
    shadowOffset:    { width: -34, height: 0 },
    shadowOpacity:   0.08,
    shadowRadius:    60,
  },
  close: {
    position: 'absolute',
    top:      13,
    right:    spacing.base,
    width:    24,
    height:   24,
    zIndex:   1,
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  content: {
    alignItems: 'center',
    paddingTop: 73,   // 13 sheet inset + 60 to the switcher (Figma)
    gap:        80,
  },
  list: {
    alignSelf:         'stretch',
    paddingHorizontal: spacing.base,
    gap:               spacing.base,
  },
  item: {
    gap: spacing.md,
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  itemBtn: {
    height:            22,
    alignItems:        'center',
    justifyContent:    'center',
    paddingHorizontal: spacing.sm,
  },
  itemLabel: {
    fontFamily:    font.bold,
    fontWeight:    weight.bold,
    fontSize:      12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color:         neutral.textMid,
  },
  itemLabelHovered: { color: neutral.text },
  hairline: {
    height:          1,
    backgroundColor: glass.border,
  },
  pressed: { opacity: 0.7 },
});
