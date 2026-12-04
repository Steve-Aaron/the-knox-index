import React from 'react';
import { View, Text, StyleSheet, Platform, Pressable, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MotiView } from 'moti';
import { CardAvatar } from '@/components/card/CardAvatar';
import { LinkPill } from '@/components/primitives/LinkPill';
import { RankBadge } from '@/components/primitives/RankBadge';
import { ScoreBar } from '@/components/primitives/ScoreBar';
import { RadialScoreChart } from '@/components/card/RadialScoreChart';
import type { RawScoreValues } from '@/components/card/RadialScoreChart';
import { DashCard } from '@/components/primitives/DashCard';
import { DevLabel } from '@/components/primitives/DevLabel';
import { neutral, glass, accent, colourFor } from '@/theme/colors';
import { spacing, radius } from '@/theme/spacing';
import { layout } from '@/theme/layoutTokens';
import { type, font } from '@/theme/typography';
import { breakpoints } from '@/theme/breakpoints';
import { fmtLabel } from '@/lib/format';
import type { Politician, AccountType } from '@/data/types';
import { fmtCount } from '@/lib/format';
import { useAuth } from '@/hooks/useAuth';
import { useRecountLookup, recountNameFor, openRecount } from '@/lib/recount';
import { RecountRing, KNOX_GRADIENT } from '@/components/recount/RecountRing';

/**
 * AccountHero
 * -----------
 * TWO separate DashCards side by side on desktop (2em gap),
 * stacked on mobile (1em gap).
 *
 * Card A — persona: identity, rank, score bars, stats, summary
 * Card B — radar:   RadialScoreChart with axis labels
 *
 * One job: surface who this person is and how they perform.
 */

interface Props {
  politician:  Politician;
  overallRank: number;
  totalCount:  number;
  rangeLabel:  string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtDelta(delta: number | null): { text: string; color: string } {
  if (delta === null || delta === 0) return { text: '—', color: neutral.textDim };
  const sign  = delta > 0 ? '+' : '';
  const color = delta > 0 ? accent.mint : '#FF6B6B';
  const abs   = Math.abs(delta);
  const text  = sign + fmtCount(abs);
  return { text, color };
}

/** Compact counts come from the one implementation in lib/format.ts. */
const fmtFollowers = fmtCount;

/** Only show the role string if it looks like a proper title (not a single word like 'left'). */
function isValidRole(role: string): boolean {
  return /[\s,]/.test(role.trim());
}

// ── Sub-components ────────────────────────────────────────────────────────────

const TYPE_LABELS: Partial<Record<AccountType, string>> = {
  member_of_parliament:    'MP',
  political_party:         'Party',
  party_leader:            'Party Leader',
  prime_minister:          'Prime Minister',
  cabinet_minister:        'Cabinet Minister',
  shadow_cabinet_minister: 'Shadow Minister',
  council:                 'Council',
  other:                   'Other',
};

function TypeChip({ accountType }: { accountType: AccountType }) {
  const label = TYPE_LABELS[accountType] ?? fmtLabel(accountType);
  return (
    <View style={chipStyles.chip}>
      <Text style={chipStyles.text}>{label}</Text>
    </View>
  );
}

const chipStyles = StyleSheet.create({
  chip: {
    borderWidth:       1,
    borderColor:       glass.borderHi,
    borderRadius:      radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical:   4,
    backgroundColor:   'rgba(255,255,255,0.06)',
  },
  text: { fontFamily: font.bold, fontSize: 11, color: neutral.textMid, letterSpacing: 0.4 },
});

// RankBadge and ScoreBar have been extracted to shared primitives — see imports above.

// ── Main component ────────────────────────────────────────────────────────────

export function AccountHero({ politician, overallRank, totalCount, rangeLabel }: Props) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= breakpoints.desktop;
  const colour    = colourFor(politician.groupKey);
  // Recount 2026: logged-in users can watch this politician's Recount from the header
  const { isRegistered } = useAuth();
  const recountLookup = useRecountLookup(isRegistered);
  const recountName = isRegistered ? recountNameFor(recountLookup, politician) : undefined;
  const delta     = fmtDelta(politician.totals.followerChange);

  const recentPosts = politician.recentPosts ?? [];
  const avgViews = recentPosts.length > 0
    ? Math.round(recentPosts.reduce((s, p) => s + p.views, 0) / recentPosts.length)
    : 0;

  const engViews = politician.totals.viewsInRange > 0
    ? politician.totals.viewsInRange : politician.totals.views24h;

  const engNumerator = politician.totals.viewsInRange > 0
    ? politician.totals.likesInRange + politician.totals.commentsInRange +
      politician.totals.savesInRange  + politician.totals.sharesInRange
    : politician.totals.likesToday + politician.totals.commentsToday + politician.totals.savesToday;

  const rawValues: RawScoreValues = {
    virality:   politician.totals.followers > 0 ? avgViews / politician.totals.followers : 0,
    frequency:  politician.totals.postsThisWeek,   // activity is always last 7 days
    engagement: engViews > 0 ? (engNumerator / engViews) * 100 : 0,
    followers:  politician.totals.followers,
    knoxFactor: politician.scores.knoxFactor,
  };

  const validRole = politician.role && isValidRole(politician.role);

  return (
    <MotiView
      from={{ opacity: 0, translateY: 10 }}
      animate={{ opacity: 1, translateY: 0 }}
      transition={{ type: 'timing', duration: 320 }}
      style={[styles.container, isDesktop ? styles.containerDesktop : styles.containerMobile]}
    >
      <DevLabel name="AccountHero" />

      {/* ── Card A: Persona ─────────────────────────────────────────────── */}
      <DashCard style={styles.heroCard} topAccent={undefined}>
        {/* Party gradient — strong diagonal wash from top-left */}
        <LinearGradient
          colors={[colour.base + 'CC', colour.base + '44', 'transparent']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.8, y: 0.55 }}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />

        <View style={styles.personaBody}>

          {/* Identity row */}
          <View style={styles.identity}>
            {recountName ? (
              <RecountRing
                size={84}
                label={`Watch ${politician.name}'s Recount 2026`}
                onPress={() => openRecount(recountName)}
              >
                <CardAvatar
                  groupKey={politician.groupKey}
                  initials={politician.avatarInitials}
                  avatarUrl={politician.avatarUrl}
                  size={84}
                />
              </RecountRing>
            ) : (
              <CardAvatar
                groupKey={politician.groupKey}
                initials={politician.avatarInitials}
                avatarUrl={politician.avatarUrl}
                size={84}
              />
            )}
            <View style={styles.idText}>
              <Text style={styles.name}>{politician.name}</Text>
              <Text style={styles.partyLine}>
                {politician.groupLabel}
                {validRole ? ` · ${politician.role}` : ''}
              </Text>
              <View style={styles.handleRow}>
                <LinkPill
                  label={politician.handle}
                  url={`https://www.tiktok.com/${politician.handle}`}
                  accentColour={colour.base}
                />
              </View>
              {recountName && (
                <Pressable
                  onPress={() => openRecount(recountName)}
                  accessibilityRole="button"
                  style={({ hovered }: any) => [styles.recountBtn, hovered ? { opacity: 0.88 } : null]}
                >
                  <LinearGradient
                    colors={KNOX_GRADIENT as unknown as [string, string, ...string[]]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={[StyleSheet.absoluteFill, { borderRadius: 999 }]}
                  />
                  <Text style={styles.recountBtnText}>▶  Watch {politician.name.split(' ')[0]}'s Recount 2026</Text>
                </Pressable>
              )}
            </View>
          </View>

          {/* Account type chips */}
          {(politician.accountTypes ?? []).filter(t => t !== 'other').length > 0 && (
            <View style={styles.chipRow}>
              {(politician.accountTypes ?? [])
                .filter(t => t !== 'other')
                .map(t => <TypeChip key={t} accountType={t} />)}
            </View>
          )}

          {/* Rank + Knox score */}
          <View style={styles.rankRow}>
            <RankBadge rank={overallRank} total={totalCount} color={colour.base} />
            <View style={styles.knoxBlock}>
              <Text style={styles.knoxLabel}>KNOX SCORE</Text>
              <View style={styles.knoxValueRow}>
                <Text style={[styles.knoxValue, { color: colour.base }]}>
                  {politician.scores.knoxFactor}
                </Text>
                <Text style={styles.knoxSuffix}>/ 100</Text>
              </View>
            </View>
          </View>

          {/* Axis score bars */}
          <View style={styles.barsSection}>
            <Text style={styles.barsKicker}>PERFORMANCE AXES</Text>
            <View style={styles.bars}>
              <ScoreBar label="VIRALITY"   score={politician.scores.virality}   color={colour.base} />
              <ScoreBar label="FREQUENCY"  score={politician.scores.frequency}  color={colour.base} />
              <ScoreBar label="ENGAGEMENT" score={politician.scores.engagement} color={colour.base} />
              <ScoreBar label="FOLLOWERS"  score={politician.scores.followers}  color={colour.base} />
            </View>
          </View>

          {/* Stats strip */}
          <View style={styles.statsStrip}>
            <View style={styles.statBlock}>
              <Text style={styles.statLabel}>FOLLOWERS</Text>
              <Text style={styles.statValue}>{fmtFollowers(politician.totals.followers)}</Text>
              {delta.text !== '—' && (
                <View style={[styles.deltaChip, { backgroundColor: delta.color + '20', borderColor: delta.color + '50' }]}>
                  <Text style={[styles.deltaText, { color: delta.color }]}>{delta.text} today</Text>
                </View>
              )}
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBlock}>
              <Text style={styles.statLabel}>POSTS</Text>
              <Text style={styles.statValue}>{politician.totals.posts}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBlock}>
              <Text style={styles.statLabel}>THIS WEEK</Text>
              <Text style={styles.statValue}>{politician.totals.postsThisWeek}</Text>
            </View>
          </View>

          {/* AI summary placeholder */}
          <View style={styles.summaryBox}>
            <Text style={styles.summaryKicker}>AI SUMMARY · COMING SOON</Text>
            <Text style={styles.summaryText}>
              An AI-generated summary of {politician.name.split(' ')[0]}'s content
              strategy, top themes, and social performance will appear here.
            </Text>
          </View>

        </View>
      </DashCard>

      {/* ── Card B: Radar ───────────────────────────────────────────────── */}
      <DashCard style={styles.heroCard} topAccent={undefined}>
        <View style={styles.radarBody}>
          <View style={styles.radarHeader}>
            <Text style={styles.radarKicker}>PERFORMANCE RADAR</Text>
            <Text style={styles.radarSub}>{rangeLabel}</Text>
          </View>
          <View style={styles.radarChartWrap}>
            <RadialScoreChart
              scores={politician.scores}
              groupKey={politician.groupKey}
              rawValues={rawValues}
              size={isDesktop ? 360 : 300}
            />
          </View>
        </View>
      </DashCard>

    </MotiView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({

  // Outer container — this IS the layout, not a card
  container: {
    gap: spacing.base,   // 1em mobile default
  },
  containerDesktop: {
    flexDirection: 'row',
    gap:           spacing.xxl,   // 2em desktop
    alignItems:    'stretch',
  },
  containerMobile: {
    flexDirection: 'column',
  },

  // Both cards share flex: 1 so they're equal width on desktop
  heroCard: {
    flex:     1,
    overflow: 'hidden',
  },

  // ── Persona card body ──────────────────────────────────────────────────────
  personaBody: {
    padding: spacing.xl,
    gap:     spacing.lg,
    flex:    1,
  },

  identity: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    gap:           spacing.lg,
  },
  idText: {
    flex: 1,
    gap:  4,
    paddingTop: 4,
  },
  name: {
    fontFamily: font.bold,
    fontSize:   24,
    color:      neutral.text,
    lineHeight: 28,
    ...Platform.select({ web: { textShadow: '0 1px 8px rgba(0,0,0,0.7)' } as any, default: {} }),
  },
  partyLine: {
    ...type.body,
    color:    neutral.textMid,
    fontSize: 13,
  },
  handleRow: { flexDirection: 'row', marginTop: 4 },
  recountBtn: { alignSelf: 'flex-start', marginTop: 10, paddingVertical: 7, paddingHorizontal: 14, borderRadius: 999, overflow: 'hidden' },
  recountBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', letterSpacing: 0.2 },

  chipRow: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           spacing.xs,
  },

  rankRow: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.xl,
  },
  knoxBlock: { gap: 2 },
  knoxLabel: {
    fontFamily:    font.bold,
    fontSize:      9,
    color:         neutral.textDim,
    letterSpacing: 1.4,
  },
  knoxValueRow: {
    flexDirection: 'row',
    alignItems:    'baseline',
    gap:           4,
  },
  knoxValue: {
    fontFamily: font.bold,
    fontSize:   40,
    lineHeight: 44,
  },
  knoxSuffix: {
    fontFamily: font.bold,
    fontSize:   14,
    color:      neutral.textDim,
  },

  barsSection: { gap: spacing.sm },
  barsKicker: {
    fontFamily:    font.bold,
    fontSize:      9,
    color:         neutral.textDim,
    letterSpacing: 1.4,
  },
  bars: { gap: 9 },

  statsStrip: {
    flexDirection: 'row',
    alignItems:    'flex-start',
    gap:           spacing.lg,
  },
  statBlock: { gap: 3 },
  statLabel: {
    fontFamily:    font.bold,
    fontSize:      9,
    color:         neutral.textDim,
    letterSpacing: 1.4,
  },
  statValue: {
    fontFamily: font.bold,
    fontSize:   20,
    color:      neutral.text,
    lineHeight: 24,
  },
  statDivider: {
    width:           1,
    height:          36,
    backgroundColor: glass.border,
    alignSelf:       'center',
  },
  deltaChip: {
    borderWidth:       1,
    borderRadius:      radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical:   2,
    alignSelf:         'flex-start',
    marginTop:         2,
  },
  deltaText: {
    fontFamily:    font.bold,
    fontSize:      10,
    letterSpacing: 0.3,
  },

  summaryBox: {
    borderWidth:     1,
    borderColor:     glass.border,
    borderRadius:    radius.md,
    borderStyle:     'dashed' as any,
    padding:         spacing.md,
    gap:             spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.02)',
  },
  summaryKicker: {
    fontFamily:    font.bold,
    fontSize:      9,
    color:         neutral.textDim,
    letterSpacing: 1.4,
  },
  summaryText: {
    ...type.body,
    color:      neutral.textMid,
    fontSize:   12,
    lineHeight: 18,
  },

  // ── Radar card body ────────────────────────────────────────────────────────
  radarBody: {
    flex:           1,
    padding:        spacing.xl,
    alignItems:     'center',
    justifyContent: 'center',
    gap:            spacing.md,
  },
  radarHeader: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           spacing.sm,
    alignSelf:     'flex-start',
  },
  radarKicker: {
    fontFamily:    font.bold,
    fontSize:      10,
    color:         neutral.textDim,
    letterSpacing: 1.6,
  },
  radarSub: {
    ...type.caption,
    color:    neutral.textDim,
    fontSize: 10,
  } as any,
  radarChartWrap: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    width:          '100%',
  },
});
