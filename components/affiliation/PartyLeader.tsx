import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CardAvatar } from '@/components/card/CardAvatar';
import { accountHref } from '@/lib/indexPaths';
import { glass, neutral } from '@/theme/colors';
import { radius, spacing } from '@/theme/spacing';
import { type } from '@/theme/typography';
import type { AffiliationLeader } from '@/data/affiliation/types';

interface Props {
  leader: AffiliationLeader;
  label:  string;
}

export function PartyLeader({ leader, label }: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.heading}>{label}</Text>
      <Pressable
        onPress={() => router.push(accountHref(leader.slug))}
        accessibilityRole="link"
        accessibilityLabel={`${leader.name}, ${leader.displayJobTitle}, open account`}
        style={({ hovered, pressed }: any) => [styles.row, hovered && styles.rowHover, pressed && styles.rowPressed]}
      >
        <CardAvatar
          groupKey={leader.groupKey}
          initials={leader.initials}
          avatarUrl={leader.avatarUrl}
          size={56}
        />
        <View style={styles.text}>
          <Text style={styles.name} numberOfLines={1}>{leader.name}</Text>
          <Text style={styles.role} numberOfLines={1}>{leader.displayJobTitle}</Text>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignSelf: 'stretch',
    gap:       spacing.md,
  },
  heading: {
    ...type.body,
    fontSize: 16,
    color:    neutral.textMid,
  },
  row: {
    flexDirection:     'row',
    alignItems:        'center',
    gap:               spacing.md,
    paddingVertical:   spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius:      radius.md,
    borderWidth:       1,
    borderColor:       glass.border,
    backgroundColor:   glass.card,
    ...Platform.select({
      web: { cursor: 'pointer', transitionProperty: 'border-color', transitionDuration: '160ms' } as any,
      default: {},
    }),
  },
  rowHover: {
    borderColor: glass.borderHi,
  },
  rowPressed: {
    opacity: 0.8,
  },
  text: {
    flex: 1,
    gap:  2,
  },
  name: {
    ...type.title,
    fontSize: 20,
    color:    neutral.text,
  },
  role: {
    ...type.body,
    fontSize: 14,
    color:    neutral.textMid,
  },
});
