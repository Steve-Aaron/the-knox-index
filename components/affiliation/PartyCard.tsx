import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AccountWidget } from '@/components/account/layout/AccountWidget';
import { KnoxFactorScore } from '@/components/account/profile/KnoxFactorScore';
import { useTenant } from '@/hooks/useTenant';
import { colourFor, neutral } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { font, type, weight } from '@/theme/typography';
import type { AffiliationGroup } from '@/data/affiliation/types';
import { PartyLeader } from './PartyLeader';

interface Props {
  group:   AffiliationGroup;
  height?: number;
}

export function PartyCard({ group, height }: Props) {
  const tenant = useTenant();
  const colour = colourFor(group.key);
  const noun   = tenant.grouping.label.toLowerCase();

  return (
    <AccountWidget minHeight={height}>
      <View style={styles.identity}>
        <Text
          style={[styles.name, { color: colour.glow }]}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
        >
          {group.label}
        </Text>
        <Text style={styles.members}>
          {group.memberCount} {group.memberCount === 1 ? 'member' : 'members'}
        </Text>
      </View>

      <KnoxFactorScore
        knoxFactor={group.knoxFactor}
        color={colour.glow}
        infoText={`The average Knox Factor of this ${noun}'s members: our composite 0–100 rating across reach, engagement, activity and audience size.`}
      />

      <View style={styles.spacer} />

      {group.leader ? (
        <PartyLeader leader={group.leader} label={`${tenant.grouping.label} Leader`} />
      ) : null}
    </AccountWidget>
  );
}

const styles = StyleSheet.create({
  identity: {
    alignItems: 'center',
    gap:        spacing.sm,
  },
  name: {
    fontFamily: font.mono,
    fontWeight: weight.bold,
    fontSize:   56,
    lineHeight: 64,
    textAlign:  'center',
  },
  members: {
    ...type.body,
    fontSize:  15,
    color:     neutral.textMid,
    textAlign: 'center',
  },
  spacer: {
    flexGrow: 1,
  },
});
