import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CountUp } from '@/components/primitives/CountUp';
import { InfoTip } from '@/components/primitives/InfoTip';
import { TrendIcon } from '@/components/primitives/TrendIcon';
import { Kicker } from '@/components/ui/Kicker';
import { neutral, trend } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { font, type, weight } from '@/theme/typography';
import type { KnoxFactorSnapshot } from '@/data/account/types';

/**
 * KnoxFactorScore
 * ----------------
 * '84 /100' headline with the 'KNOX FACTOR NOW' label and a week-on-week
 * trend line underneath (hidden while there is no score history).
 *
 * One job: present the current Knox Factor and its direction.
 */
interface Props {
  knoxFactor: KnoxFactorSnapshot;
  /** Score colour — the account's group glow. */
  color:      string;
  infoText?:  string;
}

const ACCOUNT_INFO = 'Our composite 0–100 rating of how well this account is performing across reach, engagement, activity and audience size.';

function trendCopy(delta: number): string {
  if (delta === 0) return 'No change vs prev. week';
  const points = Math.abs(delta) === 1 ? 'point' : 'points';
  return `${Math.abs(delta)} ${points} ${delta > 0 ? 'higher' : 'lower'} vs prev. week`;
}

export function KnoxFactorScore({ knoxFactor, color, infoText = ACCOUNT_INFO }: Props) {
  const { score, deltaVsPrev } = knoxFactor;

  return (
    <View style={styles.wrap}>
      <View style={styles.scoreRow}>
        <CountUp value={score} style={[styles.score, { color }]} />
        <Text style={styles.outOf}>/100</Text>
      </View>

      <View style={styles.labelRow}>
        <Kicker tone="dim">Knox Factor now</Kicker>
        <InfoTip text={infoText} />
      </View>

      {deltaVsPrev != null ? <Trend delta={deltaVsPrev} /> : null}
    </View>
  );
}

function Trend({ delta }: { delta: number }) {
  return (
    <View style={styles.trendRow}>
      {delta > 0 ? (
        <TrendIcon direction="up" color={trend.up} />
      ) : delta < 0 ? (
        <TrendIcon direction="down" color={trend.down} />
      ) : (
        <Text style={[styles.trend, styles.flat]}>→</Text>
      )}
      <Text style={styles.trend}>{trendCopy(delta)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    gap:        spacing.sm,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems:    'baseline',
    gap:           spacing.xs,
  },
  score: {
    fontFamily: font.ui,
    fontWeight: weight.bold,
    fontSize:   64,
    lineHeight: 68,
  },
  outOf: {
    ...type.body,
    fontSize: 24,
    color:    neutral.textMid,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.xs,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.xs,
  },
  trend: {
    ...type.body,
    fontSize: 13,
    color:    neutral.textDim,
  },
  flat: {
    color: neutral.textMid,
  },
});
