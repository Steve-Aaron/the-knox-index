import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { TenantGate } from '@/components/auth/TenantGate';
import { AffiliationScreen } from '@/components/affiliation/AffiliationScreen';
import { DevPanel } from '@/components/primitives/DevPanel';
import { HeaderNav } from '@/components/primitives/HeaderNav';
import { brand } from '@/theme/colors';

function AffiliationPageInner() {
  const { group } = useLocalSearchParams<{ group: string }>();

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={brand.productGradient as unknown as [string, string, string]}
        locations={brand.productGradientLocations as unknown as [number, number, number]}
        style={StyleSheet.absoluteFill}
      />
      <SafeAreaView style={styles.safeArea}>
        <HeaderNav />
        <AffiliationScreen group={group} />
      </SafeAreaView>
      <DevPanel />
    </View>
  );
}

export default function AffiliationPage() {
  return (
    <TenantGate>
      <AffiliationPageInner />
    </TenantGate>
  );
}

const styles = StyleSheet.create({
  root: {
    flex:            1,
    backgroundColor: brand.black,
  },
  safeArea: {
    flex: 1,
  },
});
