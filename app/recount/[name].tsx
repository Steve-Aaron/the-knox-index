import React, { useEffect, useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { clearRecountQueue, markWatched, readRecountQueue, recountHref } from '@/lib/recount';

/**
 * RecountScreen  (/recount/[name])
 * --------------------------------
 * The one Knox Recount 2026 page for an MP, e.g. /recount/rupertlowe.
 * No auth gate — publicly accessible (the Christmas card QR codes link here).
 *
 * The Recount itself is a static page in public/recount/ (index.html + data/ + media/);
 * this route shows it full screen and passes the account name in the hash.
 *
 * Opened from the leaderboard's avatar rings (the leaderboard order is in this tab's
 * sessionStorage and includes this MP), a slim bar adds previous /
 * next along the row and a close button back to the site. Opened any other way
 * (a QR code, a shared link) there is no bar, so nobody is taken out by accident.
 */
export default function RecountScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const key = String(name ?? '').toLowerCase();
  const queue = useMemo(() => (Platform.OS === 'web' ? readRecountQueue() : []), []);
  const index = queue.indexOf(key);
  const fromSite = index >= 0;

  useEffect(() => { if (fromSite && key) markWatched(key); }, [fromSite, key]);

  if (Platform.OS !== 'web') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Open this Recount in a web browser.</Text>
      </View>
    );
  }

  const go = (i: number) => { if (i >= 0 && i < queue.length) router.replace(recountHref(queue[i]) as any); };
  const close = () => { clearRecountQueue(); if (router.canGoBack()) router.back(); else router.replace('/uk' as any); };

  const btn = (label: string, onPress: () => void, text: string, disabled = false) => (
    <Pressable onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
      style={({ hovered }: any) => [styles.btn, hovered && !disabled ? styles.btnHover : null, disabled ? { opacity: 0.3 } : null]}>
      <Text style={styles.btnText}>{text}</Text>
    </Pressable>
  );

  return (
    <View style={styles.root as any}>
      {fromSite && (
        <View style={styles.bar}>
          {queue.length > 1 && btn('Previous MP', () => go(index - 1), '‹', index === 0)}
          {queue.length > 1 && btn('Next MP', () => go(index + 1), '›', index === queue.length - 1)}
          {btn('Back to the Knox Index', close, '✕')}
        </View>
      )}
      <View style={{ flex: 1, width: '100%', overflow: 'hidden' }}>
        <iframe
          key={key}
          title="Knox Recount 2026"
          src={`/recount/index.html?site=1#${encodeURIComponent(key)}`}
          allow="autoplay; fullscreen; clipboard-write"
          style={{ width: '100%', height: '100%', border: 0, display: 'block', background: '#07070B' }}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root:     { position: 'fixed' as any, top: 0, left: 0, right: 0, bottom: 0, width: '100vw' as any, overflow: 'hidden', backgroundColor: '#07070B', display: 'flex', flexDirection: 'column' },
  bar:      { height: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingHorizontal: 12 },
  btn:      { width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(244,245,255,0.12)', alignItems: 'center', justifyContent: 'center' },
  btnHover: { backgroundColor: 'rgba(244,245,255,0.24)' },
  btnText:  { color: '#F4F5FF', fontSize: 18, fontWeight: '600', lineHeight: 20 },
});
