import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { neutral } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { type } from '@/theme/typography';

/**
 * WidgetEmpty
 * ------------
 * Centred 'nothing here yet' message inside an account widget, for an
 * account with no tracked posts in the period. Fills the space it is given.
 *
 * One job: say why a widget has nothing to show.
 */
interface Props {
  title: string;
  body:  string;
}

export function WidgetEmpty({ title, body }: Props) {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow:        1,
    alignItems:      'center',
    justifyContent:  'center',
    gap:             spacing.sm,
    minHeight:       240,
    paddingVertical: spacing.xl,
  },
  title: {
    ...type.body,
    fontSize:  16,
    color:     neutral.text,
    textAlign: 'center',
  },
  body: {
    ...type.body,
    fontSize:  12,
    color:     neutral.textMid,
    textAlign: 'center',
    maxWidth:  240,
  },
});
