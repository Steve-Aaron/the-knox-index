import React from 'react';
import { Platform, View, Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

/**
 * RecountScreen  (/recount/[name])
 * --------------------------------
 * Knox Recount 2026 page for one MP, e.g. /recount/rupertlowe.
 * No auth gate — publicly accessible (linked from the Christmas card QR codes).
 *
 * The Recount itself is a static page in public/recount/ (index.html + data/ + media/);
 * this route shows it full screen and passes the account name in the hash.
 */
export default function RecountScreen() {
  const { name } = useLocalSearchParams<{ name: string }>();
  const key = encodeURIComponent(String(name ?? '').toLowerCase());

  if (Platform.OS !== 'web') {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Text>Open this Recount in a web browser.</Text>
      </View>
    );
  }

  return (
    <iframe
      title="Knox Recount 2026"
      src={`/recount/index.html?site=1#${key}`}
      allow="autoplay; fullscreen; clipboard-write"
      style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', border: 0, background: '#07070B' }}
    />
  );
}
