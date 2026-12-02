import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated, Easing, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LOCKED_RANGES, TIME_RANGES, rangeLabel } from '@/components/dashboard/TimeRangePicker';
import { LeaderboardSortChips } from '@/components/dashboard/LeaderboardSortChips';
import { sortLabel } from '@/components/dashboard/FilterControls';
import { PlatformLogoFilter } from '@/components/primitives/PlatformLogoFilter';
import { MenuCloseIcon } from '@/components/primitives/MenuIcons';
import { CheckIcon, ChevronRightIcon, ChevronUpIcon, LockIcon } from '@/components/primitives/FilterIcons';
import { PLATFORM_FILTER_LABELS, type SocialPlatform } from '@/lib/platforms';
import { changedFilterCount, type DashboardFilters, type FilterSection } from '@/lib/stickyFilters';
import { accent, glass, knox, neutral } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { font, type, weight } from '@/theme/typography';

/**
 * FilterSheet
 * ------------
 * The mobile 'Filters' bottom sheet (Figma 'Filter sheet'): Period, Platform
 * and Sort by as an accordion, the pressed select's section open and the rest
 * showing their value. Choices are a draft until Show results; Reset returns
 * the draft to the defaults. ×, the dimmed page, a swipe down, Escape (web)
 * or back (Android) close it without applying.
 *
 * Guests see the locked periods greyed with a lock, and the register (or
 * waitlist) prompt under the list.
 *
 * One job: edit the dashboard filters as a draft and hand back the result.
 */
interface Props {
  visible:      boolean;
  /** The section open when the sheet opens. */
  section:      FilterSection;
  filters:      DashboardFilters;
  defaults:     DashboardFilters;
  /** The index's platforms; one platform drops the Platform section. */
  platforms:    readonly SocialPlatform[];
  isRegistered: boolean;
  isWaitlist:   boolean;
  /** Already asked to join: nothing to sign up for. */
  onWaitlist:   boolean;
  onRegister:   () => void;
  onApply:      (next: DashboardFilters) => void;
  onClose:      () => void;
}

const OPEN_MS  = 260;
const CLOSE_MS = 200;
/** Drag past this, or flick down, and the sheet closes. */
const SWIPE_CLOSE_PX = 80;

const LOCKED_LIST = TIME_RANGES.filter(r => LOCKED_RANGES.has(r.key)).map(r => r.label);
const LOCKED_TEXT = `${LOCKED_LIST.slice(0, -1).join(', ')} and ${LOCKED_LIST[LOCKED_LIST.length - 1]}`;

export function FilterSheet({
  visible, section, filters, defaults, platforms, isRegistered, isWaitlist, onWaitlist,
  onRegister, onApply, onClose,
}: Props) {
  const { height: windowH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const drag     = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  const [draft, setDraft]     = useState(filters);
  const [open, setOpen]       = useState<FilterSection | null>(section);

  // Each opening starts from the live filters, at the pressed section.
  useEffect(() => {
    if (!visible) return;
    setDraft(filters);
    setOpen(section);
    drag.setValue(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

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

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const swipe = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_e, g) => g.dy > 4 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove:          (_e, g) => drag.setValue(Math.max(0, g.dy)),
    onPanResponderRelease:       (_e, g) => {
      if (g.dy > SWIPE_CLOSE_PX || g.vy > 0.5) onCloseRef.current();
      else Animated.spring(drag, { toValue: 0, useNativeDriver: Platform.OS !== 'web' }).start();
    },
    onPanResponderTerminate: () => drag.setValue(0),
  }), [drag]);

  if (!mounted) return null;

  const translateY = Animated.add(
    progress.interpolate({ inputRange: [0, 1], outputRange: [windowH, 0] }),
    drag,
  );
  const changed = changedFilterCount(draft, defaults);
  const toggle  = (s: FilterSection) => setOpen(o => (o === s ? null : s));

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, { opacity: progress }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close filters" />
      </Animated.View>

      <Animated.View
        style={[styles.sheet, { maxHeight: windowH * 0.9, transform: [{ translateY }] }]}
        accessibilityViewIsModal
        accessibilityLabel="Filters"
      >
        <View {...swipe.panHandlers}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>Filters</Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              style={({ pressed }) => [styles.close, pressed && styles.pressed]}
            >
              <MenuCloseIcon color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.sections} bounces={false}>
          <Section
            title="Period"
            value={rangeLabel(draft.range)}
            open={open === 'period'}
            onToggle={() => toggle('period')}
          >
            <View style={styles.options}>
              {TIME_RANGES.map(r => {
                const locked   = !isRegistered && LOCKED_RANGES.has(r.key);
                const selected = r.key === draft.range;
                return (
                  <Pressable
                    key={r.key}
                    disabled={locked}
                    onPress={() => setDraft(d => ({ ...d, range: r.key }))}
                    accessibilityRole="radio"
                    accessibilityState={{ selected, disabled: locked }}
                    style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                  >
                    <Text style={[styles.optionText, selected && styles.optionSelected, locked && styles.optionLocked]}>
                      {r.label}
                    </Text>
                    {selected ? <CheckIcon /> : locked ? <LockIcon /> : null}
                  </Pressable>
                );
              })}
            </View>
            {!isRegistered && (
              <LockedPrompt isWaitlist={isWaitlist} onWaitlist={onWaitlist} onRegister={onRegister} />
            )}
          </Section>

          {platforms.length > 1 && (
            <Section
              title="Platform"
              value={PLATFORM_FILTER_LABELS[draft.platform]}
              open={open === 'platform'}
              onToggle={() => toggle('platform')}
            >
              <View style={styles.sectionBody}>
                <PlatformLogoFilter
                  label=""
                  platforms={platforms}
                  value={draft.platform}
                  onChange={p => setDraft(d => ({ ...d, platform: p }))}
                />
              </View>
            </Section>
          )}

          <Section
            title="Sort by"
            value={sortLabel(draft.sortKey)}
            open={open === 'sort'}
            onToggle={() => toggle('sort')}
          >
            <View style={styles.sectionBody}>
              <LeaderboardSortChips
                wrap
                label={null}
                value={draft.sortKey}
                onChange={k => setDraft(d => ({ ...d, sortKey: k }))}
              />
            </View>
          </Section>
        </ScrollView>

        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 22) + spacing.md }]}>
          <Pressable
            onPress={() => setDraft(defaults)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.buttonSecondary, pressed && styles.pressed]}
          >
            <Text style={styles.buttonText}>{changed > 0 ? `Reset (${changed})` : 'Reset'}</Text>
          </Pressable>
          <Pressable
            onPress={() => onApply(draft)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, styles.buttonMain, pressed && styles.pressed]}
          >
            <Text style={styles.buttonText}>Show results</Text>
          </Pressable>
        </View>
      </Animated.View>
    </Modal>
  );
}

function Section({ title, value, open, onToggle, children }: {
  title:    string;
  value:    string;
  open:     boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}: ${value}`}
        style={styles.sectionHeader}
      >
        <Text style={styles.sectionTitle}>{title}</Text>
        {!open && <Text style={styles.sectionValue} numberOfLines={1}>{value}</Text>}
        {open ? <ChevronUpIcon /> : <ChevronRightIcon />}
      </Pressable>
      {open && children}
    </View>
  );
}

/** Figma 'Register prompt' under the period list, for guests. */
function LockedPrompt({ isWaitlist, onWaitlist, onRegister }: {
  isWaitlist: boolean;
  onWaitlist: boolean;
  onRegister: () => void;
}) {
  const title = onWaitlist ? "You're on the waitlist" : isWaitlist ? 'Join the waitlist to see all data' : 'Register to see all data';
  const body  = onWaitlist
    ? "We'll email you as soon as your access is approved."
    : `Unlock ${LOCKED_TEXT} periods and get access to every post.`;
  return (
    <View style={styles.promptWrap}>
      <View style={styles.prompt}>
        <View style={styles.promptText}>
          <View style={styles.promptTitle}>
            <Text style={styles.promptKicker}>LOCKED</Text>
            <Text style={styles.promptHeadline}>{title}</Text>
          </View>
          <Text style={styles.promptBody}>{body}</Text>
        </View>
        {!onWaitlist && (
          <Pressable
            onPress={onRegister}
            accessibilityRole="button"
            style={({ pressed }) => [styles.promptButton, pressed && styles.pressed]}
          >
            <Text style={styles.promptButtonText}>{isWaitlist ? 'Join the waitlist' : 'Register free'}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: neutral.felt + '99',  // 60%, as the side sheet
  },
  sheet: {
    position:             'absolute',
    left:                 0,
    right:                0,
    bottom:               0,
    alignSelf:            'center',
    paddingTop:           spacing.sm,
    backgroundColor:      neutral.felt,
    borderWidth:          1,
    borderBottomWidth:    0,
    borderColor:          glass.border,
    borderTopLeftRadius:  24,
    borderTopRightRadius: 24,
    ...Platform.select({
      web:     { boxShadow: '0 -8px 16px rgba(0,0,0,0.5)' } as any,
      default: { shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: -8 } },
    }),
  },
  handle: {
    alignSelf:       'center',
    width:           36,
    height:          4,
    borderRadius:    2,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  header: {
    height:            52,
    justifyContent:    'center',
    paddingHorizontal: spacing.base,
  },
  title: {
    fontFamily:    font.bold,
    fontWeight:    weight.bold,
    fontSize:      16,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    textAlign:     'center',
    color:         neutral.text,
  },
  close: {
    position:       'absolute',
    right:          spacing.base,
    top:            6,
    width:          40,
    height:         40,
    alignItems:     'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  scroll: {
    flexGrow: 0,
  },
  sections: {
    gap:               spacing.md,
    paddingTop:        spacing.xs,
    paddingBottom:     spacing.base,
    paddingHorizontal: spacing.base,
  },
  section: {
    borderRadius:    16,
    borderWidth:     1,
    borderColor:     glass.border,
    backgroundColor: glass.fill,
    overflow:        'hidden',
  },
  sectionHeader: {
    height:            52,
    flexDirection:     'row',
    alignItems:        'center',
    gap:               spacing.sm,
    paddingHorizontal: spacing.base,
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  sectionTitle: {
    ...type.caption,
    flex:  1,
    color: neutral.textDim,
  },
  sectionValue: {
    fontFamily: font.ui,
    fontWeight: weight.medium,
    fontSize:   13,
    color:      neutral.textMid,
  },
  sectionBody: {
    paddingTop:        spacing.xs,
    paddingBottom:     spacing.base,
    paddingHorizontal: spacing.base,
  },
  options: {
    paddingBottom:     spacing.xs,
    paddingHorizontal: spacing.base,
  },
  option: {
    height:         48,
    flexDirection:  'row',
    alignItems:     'center',
    gap:            spacing.sm,
    paddingLeft:    spacing.sm,
    borderTopWidth: 1,
    borderTopColor: glass.border,
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  optionText: {
    flex:       1,
    fontFamily: font.ui,
    fontWeight: weight.medium,
    fontSize:   14,
    color:      neutral.text,
  },
  optionSelected: { color: accent.indigo },
  optionLocked:   { color: 'rgba(124,145,154,0.5)' },
  promptWrap: {
    paddingTop:        spacing.xs,
    paddingBottom:     spacing.md,
    paddingHorizontal: spacing.md,
  },
  prompt: {
    alignItems:      'center',
    gap:             spacing.base,
    padding:         spacing.lg,
    borderWidth:     1,
    borderColor:     knox.primaryPink,
    backgroundColor: 'rgba(31,29,29,0.92)',
    ...Platform.select({
      web:     { boxShadow: '0 16px 24px rgba(232,60,145,0.28)', backdropFilter: 'blur(8px)' } as any,
      default: {},
    }),
  },
  promptText:  { alignItems: 'center', gap: 10 },
  promptTitle: { alignItems: 'center', gap: 6 },
  promptKicker: {
    fontFamily:    font.ui,
    fontSize:      11,
    letterSpacing: 2,
    color:         knox.primaryPink,
  },
  promptHeadline: {
    fontFamily: font.ui,
    fontSize:   18,
    lineHeight: 22,
    color:      neutral.text,
    textAlign:  'center',
  },
  promptBody: {
    maxWidth:   298,
    fontFamily: font.ui,
    fontWeight: weight.medium,
    fontSize:   12,
    color:      neutral.textMid,
    textAlign:  'center',
  },
  promptButton: {
    paddingHorizontal: spacing.md,
    paddingVertical:   spacing.sm,
    borderWidth:       1,
    borderColor:       knox.primaryPink,
    backgroundColor:   knox.primaryPink + '1F',  // 12%
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  promptButtonText: {
    fontFamily:    font.ui,
    fontSize:      11,
    letterSpacing: 0.3,
    textTransform: 'uppercase',
    color:         knox.primaryPink,
  },
  footer: {
    flexDirection:     'row',
    gap:               spacing.md,
    paddingTop:        spacing.md,
    paddingHorizontal: spacing.base,
    borderTopWidth:    1,
    borderTopColor:    glass.border,
  },
  button: {
    flex:              1,
    height:            44,
    alignItems:        'center',
    justifyContent:    'center',
    paddingHorizontal: spacing.xl,
    borderRadius:      radius.pill,
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  buttonMain: {
    backgroundColor: accent.indigo,
  },
  buttonSecondary: {
    borderWidth:     1.5,
    borderColor:     accent.indigo,
    backgroundColor: 'rgba(95,100,189,0.15)',
  },
  buttonText: {
    fontFamily:    font.bold,
    fontWeight:    weight.bold,
    fontSize:      12,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    color:         '#FFFFFF',
  },
  pressed: { opacity: 0.75 },
});
