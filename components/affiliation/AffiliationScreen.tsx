import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAffiliationPage } from '@/data/affiliation/useAffiliationPage';
import type { AccountPlatform, AccountPost, TimeRange } from '@/data/account/types';
import type { LeaderboardSortKey } from '@/data/types';
import { engagementRate } from '@/data/leaderboard';
import { AccountPageHeader } from '@/components/account/AccountPageHeader';
import { ACCOUNT_LAYOUT, useAccountLayout } from '@/components/account/layout/accountLayout';
import { HeroGlow } from '@/components/account/layout/HeroGlow';
import { StandingsCard } from '@/components/account/keyStats/StandingsCard';
import { OverviewPanel } from '@/components/account/overview/OverviewPanel';
import { PerformanceCard } from '@/components/account/performance/PerformanceCard';
import { ContentCard } from '@/components/account/content/ContentCard';
import { BestPostsCard } from '@/components/account/posts/BestPostsCard';
import { AppFooter } from '@/components/dashboard/AppFooter';
import { LeaderboardSortChips } from '@/components/dashboard/LeaderboardSortChips';
import { RankBoard } from '@/components/dashboard/RankBoard';
import { rangeLabel } from '@/components/dashboard/TimeRangePicker';
import { DevLabel } from '@/components/primitives/DevLabel';
import { PageContainer } from '@/components/primitives/PageContainer';
import { StickyUnlock } from '@/components/auth/StickyUnlock';
import { LockedRangeInterstitial } from '@/components/auth/LockedRangeInterstitial';
import { useAuth } from '@/hooks/useAuth';
import { useFullAccess } from '@/hooks/useFullAccess';
import { useTenant } from '@/hooks/useTenant';
import { track } from '@/lib/analytics';
import { accountHref, currentIndex, rememberIndex } from '@/lib/indexPaths';
import { TENANTS } from '@/lib/tenants';
import { neutral } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { type } from '@/theme/typography';
import { PartyCard } from './PartyCard';

interface Props {
  group: string | undefined;
}

export function AffiliationScreen({ group }: Props) {
  const [range, setRange] = useState<TimeRange>('week');
  const [platform, setPlatform] = useState<AccountPlatform>('all');
  const [sortKey, setSortKey] = useState<LeaderboardSortKey>('knoxFactor');
  const { data, loading, error, notFound } = useAffiliationPage(group, range, platform);
  const { isDesktop, isTablet, isMobile, widgetHeight } = useAccountLayout(ACCOUNT_LAYOUT.groupWidgetHeight);

  const tenant = useTenant();
  const fullAccess = useFullAccess();
  const hasFullAccess = fullAccess.allowed;
  const { isRegistered, email } = useAuth();
  // Guests: a locked range opens the same interstitial and sign-up modal as on the account page
  const [lockedRange, setLockedRange] = useState<TimeRange | null>(null);
  const [unlockSignal, setUnlockSignal] = useState(0);

  const members = data?.members;
  const membersById = useMemo(() => new Map((members ?? []).map(m => [m.id, m])), [members]);
  const authorOf = useCallback((post: AccountPost) => membersById.get(post.authorId ?? ''), [membersById]);

  const engReference = useMemo(() => {
    let m = 0;
    for (const p of members ?? []) { const r = engagementRate(p); if (r > m) m = r; }
    return Math.min(m, 15);
  }, [members]);

  const handleSort = useCallback((next: LeaderboardSortKey) => {
    try { track('sort_changed', { sort_key: next, old_sort_key: sortKey, page: 'affiliation' }); } catch {}
    setSortKey(next);
  }, [sortKey]);

  const openMember = useCallback((id: string) => {
    const member = membersById.get(id);
    if (member) router.push(accountHref(member.slug ?? member.handle));
  }, [membersById]);

  if (notFound) return <NotFound group={group ?? ''} />;
  if (!data) {
    return (
      <Message
        title={loading ? `Loading ${tenant.grouping.label.toLowerCase()}…` : `Could not load this ${tenant.grouping.label.toLowerCase()}`}
        sub={loading ? undefined : error ?? undefined}
      />
    );
  }

  const { period } = data;
  const noun = tenant.grouping.label.toLowerCase();

  const leaderboard = (
    <View style={isMobile ? undefined : styles.boardBox}>
      <RankBoard
        politicians={data.members}
        headlineKey={sortKey}
        timeRangeLabel={rangeLabel(range)}
        onSelect={openMember}
        panelHeight={isMobile ? undefined : ACCOUNT_LAYOUT.groupWidgetHeight}
        isRegistered={hasFullAccess}
        isLifetime={range === 'lifetime'}
        engReference={engReference}
        showSearch={false}
        infoText={`This ${noun}'s accounts ranked from highest to lowest by the selected score. Tap a row to open that account's page.`}
      />
    </View>
  );

  const performance = (
    <PerformanceCard
      radar={period.radar}
      posts={period.posts}
      height={widgetHeight}
      infoText={`How this ${noun} performs on each platform: the average of its members' scores, 0–100 on each axis.`}
    />
  );

  return (
    <>
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[styles.scroll, isMobile && styles.scrollMobile]}
    >
      <PageContainer style={styles.page}>
        <DevLabel name="AffiliationScreen" />
        <AccountPageHeader title="Affiliation" />

        <View style={[styles.stack, isDesktop && styles.row]}>
          <View style={[styles.stack, isDesktop && styles.side, isTablet && styles.row]}>
            <View style={isTablet ? styles.half : undefined}>
              <PartyCard group={data.group} height={widgetHeight} />
            </View>
            <View style={isTablet ? styles.half : undefined}>
              <StandingsCard
                stats={data.standings}
                range={range}
                variant="groups"
                infoText={`Where this ${noun} ranks against the others on the members' average Knox Factor. Tap a row to open it.`}
              />
            </View>
          </View>

          <View style={[styles.stack, isDesktop && styles.main]}>
            <HeroGlow />
            <OverviewPanel
              range={range}
              onRangeChange={setRange}
              platform={platform}
              onPlatformChange={setPlatform}
              platforms={data.platforms}
              kpis={period.kpis}
              followerGrowth={period.followerGrowth}
              compact={isMobile}
              updating={loading}
              fullAccess={hasFullAccess}
              onLockedTap={r => {
                track('locked_range_tapped', { range: r, page: 'affiliation' });
                setLockedRange(r);
              }}
              controls={<LeaderboardSortChips value={sortKey} onChange={handleSort} />}
            />

            <View style={[styles.stack, loading && styles.updating]}>
              {isDesktop ? (
                <View style={[styles.stack, styles.row]}>
                  <View style={[styles.stack, styles.half]}>
                    {leaderboard}
                    {performance}
                  </View>
                  <ContentCard
                    content={period.content}
                    range={range}
                    height={(widgetHeight ?? ACCOUNT_LAYOUT.groupWidgetHeight) * 2 + ACCOUNT_LAYOUT.gap}
                    style={styles.half}
                  />
                </View>
              ) : (
                <>
                  {leaderboard}
                  {performance}
                  <ContentCard content={period.content} range={range} height={widgetHeight} />
                </>
              )}

              <BestPostsCard
                posts={period.posts}
                authorOf={authorOf}
                benchmarks={data.postBenchmarksByPlatform}
              />
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <AppFooter />
        </View>
      </PageContainer>
    </ScrollView>

    {/* No bar here: only the modals, opened from a locked range */}
    <StickyUnlock
      showBar={false}
      isRegistered={isRegistered}
      email={email}
      waitlist={fullAccess.waitlist}
      openSignal={unlockSignal}
    />
    <LockedRangeInterstitial
      range={lockedRange}
      onClose={() => setLockedRange(null)}
      onUnlock={() => setUnlockSignal(n => n + 1)}
      isWaitlist={fullAccess.waitlist != null}
      onWaitlist={fullAccess.onWaitlist}
    />
    </>
  );
}

function NotFound({ group }: { group: string }) {
  const [checking, setChecking] = useState(Platform.OS === 'web');

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let cancelled = false;
    const here = currentIndex();
    (async () => {
      for (const t of TENANTS.filter(t => t.id !== here.id)) {
        try {
          const res = await fetch(`/api/affiliation-page?group=${encodeURIComponent(group)}&range=week&platform=all&tenant=${t.id}`, {
            credentials: 'same-origin',
            headers: { 'x-knox-tenant': t.id },
          });
          if (res.ok || res.status === 401 || res.status === 403) {
            if (cancelled) return;
            rememberIndex(t);
            window.location.reload();
            return;
          }
        } catch {}
      }
      if (!cancelled) setChecking(false);
    })();
    return () => { cancelled = true; };
  }, [group]);

  if (checking) return <Message title="Loading…" />;
  return <Message title="Not found" sub={`Nothing is tracked under '${group}' on this index`} />;
}

function Message({ title, sub }: { title: string; sub?: string }) {
  return (
    <View style={styles.notFound}>
      <Text style={styles.notFoundTitle}>{title}</Text>
      {sub ? <Text style={styles.notFoundSub}>{sub}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  updating: {
    opacity: 0.4,
  },
  scroll: {
    paddingTop:        spacing.xl,
    paddingBottom:     spacing.xxxl,
    paddingHorizontal: spacing.xxxl,
  },
  scrollMobile: {
    paddingHorizontal: spacing.base,
  },
  page: {
    gap: spacing.xl,
  },
  footer: {
    marginTop: spacing.xxl,
  },
  stack: {
    gap: ACCOUNT_LAYOUT.gap,
  },
  row: {
    flexDirection: 'row',
    alignItems:    'flex-start',
  },
  side: {
    flex:     ACCOUNT_LAYOUT.sideFlex,
    minWidth: 0,
  },
  main: {
    flex:     ACCOUNT_LAYOUT.mainFlex,
    minWidth: 0,
  },
  half: {
    flex:     1,
    minWidth: 0,
  },
  boardBox: {
    height: ACCOUNT_LAYOUT.groupWidgetHeight,
  },
  notFound: {
    flex:           1,
    alignItems:     'center',
    justifyContent: 'center',
    gap:            spacing.md,
    padding:        spacing.xl,
  },
  notFoundTitle: {
    ...type.title,
    color: neutral.text,
  },
  notFoundSub: {
    ...type.body,
    fontSize: 14,
    color:    neutral.textMid,
  },
});
