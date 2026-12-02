import React, { useEffect } from 'react';
import { Platform, Pressable, Text, View, StyleSheet, useWindowDimensions } from 'react-native';
import { closeRecount, stepRecount, useRecountPlayer } from '@/lib/recount';

/**
 * RecountPlayer
 * -------------
 * Full-screen player for Recount 2026, opened from the home page's stories row
 * and the account page. Shows the static Recount page (public/recount/) over
 * the site; previous/next move along the stories queue; closing returns to the
 * same place. Mounted once in app/_layout. Web only.
 */
export function RecountPlayer() {
  const state = useRecountPlayer();
  const { width } = useWindowDimensions();
  const phone = width <= 600;

  useEffect(() => {
    if (!state || Platform.OS !== 'web') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRecount();
      else if (e.key === 'ArrowRight' && e.shiftKey) stepRecount(1);
      else if (e.key === 'ArrowLeft' && e.shiftKey) stepRecount(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [!!state]);

  if (!state || Platform.OS !== 'web') return null;
  const { queue, index } = state;
  const item = queue[index];
  const many = queue.length > 1;

  const btn = (label: string, onPress: () => void, text: string, disabled = false) => (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
      style={({ hovered }: any) => [styles.btn, hovered && !disabled ? styles.btnHover : null, disabled ? { opacity: 0.3 } : null]}>
      <Text style={styles.btnText}>{text}</Text>
    </Pressable>
  );

  return (
    <View style={styles.overlay as any}>
      <View style={[styles.bar, phone ? null : styles.barDesk]}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.kicker}>RECOUNT 2026{many ? `  ·  ${index + 1} of ${queue.length}` : ''}</Text>
          {!!item.label && <Text style={styles.name} numberOfLines={1}>{item.label}</Text>}
        </View>
        {many && btn('Previous MP', () => stepRecount(-1), '‹', index === 0)}
        {many && btn('Next MP', () => stepRecount(1), '›')}
        {btn('Close Recount', closeRecount, '✕')}
      </View>
      <View style={{ flex: 1 }}>
        <iframe
          key={item.key}
          title={`Knox Recount 2026${item.label ? `: ${item.label}` : ''}`}
          src={`/recount/index.html?site=1#${encodeURIComponent(item.key)}`}
          allow="autoplay; fullscreen; clipboard-write"
          style={{ width: '100%', height: '100%', border: 0, display: 'block', background: '#07070B' }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay:  { position: 'fixed' as any, top: 0, left: 0, right: 0, bottom: 0, zIndex: 1000, backgroundColor: '#07070B' },
  bar:      { height: 52, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, backgroundColor: '#07070B' },
  barDesk:  { paddingHorizontal: 24, height: 60 },
  kicker:   { color: '#A8A8BA', fontSize: 11, fontWeight: '600', letterSpacing: 1.2 },
  name:     { color: '#F4F5FF', fontSize: 15, fontWeight: '700', marginTop: 2 },
  btn:      { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(244,245,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  btnHover: { backgroundColor: 'rgba(244,245,255,0.24)' },
  btnText:  { color: '#F4F5FF', fontSize: 18, fontWeight: '600', lineHeight: 20 },
});
