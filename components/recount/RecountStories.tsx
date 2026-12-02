import React, { useMemo, useRef } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Politician } from '@/data/types';
import { colourFor } from '@/theme/colors';
import { font, weight } from '@/theme/typography';
import { openRecount, recountNameFor, useRecountLookup, useRecountWatched, type RecountItem } from '@/lib/recount';
import { KNOX_GRADIENT } from './RecountRing';

interface Props {
  /** The leaderboard, already in rank order (#1 first). */
  ranked:  Politician[];
  /** Everyone on the dashboard: MPs with a Recount who did not post in the
   *  selected range come after the ranked ones, by lifetime views. */
  all:     Politician[];
  /** Only logged-in users see the row. */
  enabled: boolean;
}

const AVATAR = 62;

/**
 * RecountStories
 * --------------
 * Instagram-style row of profile pictures at the top of the home page, in
 * leaderboard order. Tapping one plays that MP's Recount 2026 full screen;
 * next/previous in the player follow the row. Watched ones turn grey.
 */
export function RecountStories({ ranked, all, enabled }: Props) {
  const lookup = useRecountLookup(enabled);
  const watched = useRecountWatched();
  const { width } = useWindowDimensions();
  const phone = width <= 600;
  const list = useRef<ScrollView>(null);
  const offset = useRef(0);

  const stories = useMemo<Story[]>(() => {
    if (!lookup) return [];
    const out: Story[] = [];
    const seen = new Set<string>();
    const add = (p: Politician) => {
      const key = recountNameFor(lookup, p);
      if (key && !seen.has(key)) { seen.add(key); out.push({ key, p }); }
    };
    ranked.forEach(add);
    [...all].sort((a, b) => (b.totals.views ?? 0) - (a.totals.views ?? 0)).forEach(add);
    return out;
  }, [lookup, ranked, all]);

  if (!enabled || Platform.OS !== 'web' || stories.length === 0) return null;

  const queue: RecountItem[] = stories.map(s => ({ key: s.key, label: s.p.name }));
  const scrollBy = (dx: number) => list.current?.scrollTo({ x: Math.max(0, offset.current + dx), animated: true });

  return (
    <View style={styles.wrap}>
      <View style={styles.head}>
        {/* the Recount 2026 lockup, as on the Recount pages: RECOUNT over 20 · 26 spread to the same width */}
        <View style={styles.logo} accessibilityRole="header" accessibilityLabel="Recount 2026">
          <Text style={styles.logoText}>RECOUNT</Text>
          <View style={styles.logoYear}><Text style={styles.logoText}>20</Text><Text style={styles.logoText}>26</Text></View>
        </View>
        <Text style={styles.sub} numberOfLines={phone ? 2 : 1}>Every MP's year on social media. Tap to watch.</Text>
        {!phone && (
          <View style={styles.arrows}>
            <Pressable accessibilityRole="button" accessibilityLabel="Scroll back" onPress={() => scrollBy(-(width * 0.7))} style={styles.arrow}><Text style={styles.arrowText}>‹</Text></Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Scroll on" onPress={() => scrollBy(width * 0.7)} style={styles.arrow}><Text style={styles.arrowText}>›</Text></Pressable>
          </View>
        )}
      </View>
      {/* every circle stays mounted, so the pictures never reload or flicker while scrolling */}
      <ScrollView
        ref={list}
        horizontal
        showsHorizontalScrollIndicator={false}
        onScroll={e => { offset.current = e.nativeEvent.contentOffset.x; }}
        scrollEventThrottle={64}
        contentContainerStyle={styles.row}
      >
        {stories.map((item, index) => (
          <StoryCircle key={item.key} story={item} rank={index + 1} seen={watched.has(item.key)} onPress={() => openRecount(queue, index)} />
        ))}
      </ScrollView>
    </View>
  );
}

interface Story { key: string; p: Politician }

const StoryCircle = React.memo(function StoryCircle({ story, rank, seen, onPress }: { story: Story; rank: number; seen: boolean; onPress: () => void }) {
  const { p } = story;
  const [err, setErr] = React.useState(false);
  const surname = p.name.split(' ').slice(-1)[0];
  const outer = AVATAR + 8;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Watch ${p.name}'s Recount 2026, number ${rank}`}
      style={({ hovered }: any) => [styles.item, hovered ? { opacity: 0.85 } : null]}>
      <View style={{ width: outer, height: outer, alignItems: 'center', justifyContent: 'center' }}>
        {seen
          ? <View style={[styles.ring, { width: outer, height: outer, borderRadius: outer / 2, backgroundColor: '#4D575C' }]} />
          : <LinearGradient colors={KNOX_GRADIENT as unknown as [string, string, ...string[]]} start={{ x: 0, y: 1 }} end={{ x: 1, y: 0 }} style={[styles.ring, { width: outer, height: outer, borderRadius: outer / 2 }]} />}
        <View style={{ width: AVATAR + 2, height: AVATAR + 2, borderRadius: (AVATAR + 2) / 2, backgroundColor: '#07070B', alignItems: 'center', justifyContent: 'center' }}>
          {p.avatarUrl && !err
            ? <Image source={{ uri: p.avatarUrl }} onError={() => setErr(true)} style={{ width: AVATAR - 4, height: AVATAR - 4, borderRadius: (AVATAR - 4) / 2 }} />
            : <View style={{ width: AVATAR - 4, height: AVATAR - 4, borderRadius: (AVATAR - 4) / 2, backgroundColor: colourFor(p.groupKey).base, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={styles.initials}>{p.avatarInitials}</Text>
              </View>}
        </View>
        <View style={styles.rank}><Text style={styles.rankText}>{rank}</Text></View>
      </View>
      <Text style={[styles.label, seen ? { color: '#A8A8BA' } : null]} numberOfLines={1}>{surname}</Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  wrap:      { paddingTop: 8, paddingBottom: 24, gap: 14 },
  head:      { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  logo:      { alignSelf: 'flex-start' },
  logoYear:  { flexDirection: 'row', justifyContent: 'space-between' },
  logoText:  { color: '#F4F5FF', fontFamily: font.bold, fontSize: 20, lineHeight: 22, fontWeight: weight.bold },
  sub:       { color: '#A8A8BA', fontFamily: font.ui, fontSize: 14, fontWeight: weight.regular, flexShrink: 1 },
  arrows:    { flexDirection: 'row', gap: 6, marginLeft: 'auto' },
  arrow:     { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: '#2A2A38', alignItems: 'center', justifyContent: 'center' },
  arrowText: { color: '#F4F5FF', fontFamily: font.ui, fontSize: 18, lineHeight: 20 },
  row:       { gap: 14, paddingTop: 4, paddingBottom: 2, paddingRight: 16 },
  item:      { width: 76, alignItems: 'center', gap: 6 },
  ring:      { position: 'absolute' },
  initials:  { color: '#fff', fontFamily: font.bold, fontWeight: weight.bold, fontSize: 18 },
  rank:      { position: 'absolute', left: -2, bottom: -2, minWidth: 22, height: 22, paddingHorizontal: 5, borderRadius: 11, backgroundColor: '#07070B', borderWidth: 1, borderColor: '#2A2A38', alignItems: 'center', justifyContent: 'center' },
  rankText:  { color: '#F4F5FF', fontFamily: font.bold, fontSize: 10, fontWeight: weight.bold },
  label:     { color: '#F4F5FF', fontFamily: font.ui, fontSize: 12, fontWeight: weight.medium, maxWidth: 76 },
});
