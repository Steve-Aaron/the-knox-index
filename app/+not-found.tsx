import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeaderNav } from '@/components/primitives/HeaderNav';
import { NotFoundScreen } from '@/components/status/NotFoundScreen';
import { neutral } from '@/theme/colors';

/**
 * Unmatched route — any address no other route serves. Route shell only:
 * header and page; the message is components/status/NotFoundScreen.
 */
export default function NotFoundRoute() {
  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        <HeaderNav />
        <NotFoundScreen />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root:     { flex: 1, backgroundColor: neutral.felt },
  safeArea: { flex: 1 },
});
