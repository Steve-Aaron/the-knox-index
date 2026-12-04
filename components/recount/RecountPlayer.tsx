import React, { useEffect } from 'react';
import { Platform, Pressable, Text, View, StyleSheet, useWindowDimensions } from 'react-native';
import { closeRecount, useOpenRecount } from '@/lib/recount';

/**
 * RecountPlayer
 * -------------
 * Full-screen player for a Recount 2026, opened from the account page and the
 * leaderboard. Shows the static Recount page (public/recount/) over the site;
 * closing returns to the same place. Mounted once in app/_layout. Web only.
 */
export function RecountPlayer() {
  const name = useOpenRecount();
  const { width } = useWindowDimensions();
  const phone = width <= 600;

  useEffect(() => {
    if (!name || Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRecount(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [name]);

  if (!name || Platform.OS !== 'web') return null;

  const close = (
    <Pressable onPress={closeRecount} accessibilityRole="button" accessibilityLabel="Close Recount"
      style={({ hovered }: any) => [styles.close, hovered ? styles.closeHover : null]}>
      <Text style={styles.closeText}>✕</Text>
    </Pressable>
  );

  return (
    <View style={styles.overlay as any}>
      {/* phones: a slim bar holds the close button so it never sits on the story's own buttons */}
      {phone && <View style={styles.bar}><Text style={styles.barTitle}>Recount 2026</Text>{close}</View>}
      <View style={{ flex: 1 }}>
        <iframe
          key={name}
          title="Knox Recount 2026"
          src={`/recount/index.html?site=1#${encodeURIComponent(name)}`}
          allow="autoplay; fullscreen; clipboard-write"
          style={{ width: '100%', height: '100%', border: 0, display: 'block', background: '#07070B' }}
        />
      </View>
      {!phone && <View style={styles.closeDesk}>{close}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay:    { position: 'fixed' as any, top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: '#07070B' },
  bar:        { height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 12, backgroundColor: '#07070B' },
  barTitle:   { color: '#F4F5FF', fontSize: 14, fontWeight: '600', letterSpacing: 0.4 },
  closeDesk:  { position: 'absolute', top: 16, right: 16 },
  close:      { width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(244,245,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  closeHover: { backgroundColor: 'rgba(244,245,255,0.24)' },
  closeText:  { color: '#F4F5FF', fontSize: 16, fontWeight: '600' },
});
