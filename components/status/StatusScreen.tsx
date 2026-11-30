import React from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { PageGlow } from '@/components/primitives/PageGlow';
import { DevLabel } from '@/components/primitives/DevLabel';
import { knox, neutral } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { font, weight } from '@/theme/typography';
import { breakpoints } from '@/theme/breakpoints';

/**
 * StatusScreen
 * -------------
 * The body of a full-page status message (404, no access): an optional
 * figure, a pink kicker, a heading, a line of help and the actions, centred
 * over two indigo glows. Fills the space under HeaderNav; the route supplies
 * the header.
 *
 * One job: lay out a status message.
 */
interface Props {
  kicker:   string;
  title:    string;
  body:     string;
  /** Large element above the text, e.g. the 404 figure. */
  figure?:  React.ReactNode;
  /** Buttons, left to right. */
  actions:  React.ReactNode;
}

export function StatusScreen({ kicker, title, body, figure, actions }: Props) {
  const isMobile = useWindowDimensions().width < breakpoints.tablet;

  return (
    <View style={styles.root}>
      <DevLabel name="StatusScreen" />
      {/* Offsets from the Figma frame, measured from under the header */}
      <PageGlow style={styles.glowTop} />
      <PageGlow style={styles.glowBottom} />

      <View style={styles.content}>
        {figure}
        <View style={styles.text}>
          <Text style={styles.kicker}>{kicker}</Text>
          <Text role="heading" aria-level={1} style={[styles.title, isMobile && styles.titleMobile]}>
            {title}
          </Text>
          <Text style={styles.body}>{body}</Text>
        </View>
        <View style={styles.actions}>{actions}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex:              1,
    overflow:          'hidden',
    alignItems:        'center',
    justifyContent:    'center',
    paddingHorizontal: spacing.base,
    paddingVertical:   spacing.xxxl,
  },
  glowTop:    { left: -333,  top: -157 },
  glowBottom: { right: -356, bottom: -211 },

  content: {
    alignItems: 'center',
    gap:        spacing.lg,
    maxWidth:   '100%',
  },
  text: {
    alignItems: 'center',
    gap:        spacing.md,
  },
  kicker: {
    fontFamily:    font.ui,
    fontWeight:    weight.regular,
    fontSize:      13,
    letterSpacing: 2,
    textTransform: 'uppercase',
    color:         knox.primaryPink,
    textAlign:     'center',
  },
  title: {
    fontFamily: font.ui,
    fontWeight: weight.regular,
    fontSize:   32,
    color:      neutral.text,
    textAlign:  'center',
  },
  titleMobile: { fontSize: 24 },
  body: {
    fontFamily: font.ui,
    fontWeight: weight.regular,
    fontSize:   14,
    lineHeight: 20,
    color:      neutral.textMid,
    textAlign:  'center',
    maxWidth:   460,
  },
  actions: {
    flexDirection:  'row',
    flexWrap:       'wrap',
    justifyContent: 'center',
    gap:            spacing.lg,
    paddingTop:     spacing.md,
  },
});
