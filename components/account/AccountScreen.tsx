import React, { useEffect, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAccountPage } from '@/data/account/useAccountPage';
import type { AccountPlatform, TimeRange } from '@/data/account/types';
import { AppFooter } from '@/components/dashboard/AppFooter';
import { DevLabel } from '@/components/primitives/DevLabel';
import { PageContainer } from '@/components/primitives/PageContainer';
import { neutral } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { type } from '@/theme/typography';
import { TENANTS } from '@/lib/tenants';
import { currentIndex, rememberIndex } from '@/lib/indexPaths';
import { AccountPageHeader } from './AccountPageHeader';
import { ACCOUNT_LAYOUT, useAccountLayout } from './layout/accountLayout';
import { ProfileCard } from './profile/ProfileCard';
import { StandingsCard } from './keyStats/StandingsCard';
import { OverviewPanel } from './overview/OverviewPanel';
import { PerformanceCard } from './performance/PerformanceCard';
import { ContentCard } from './content/ContentCard';
import { HeroGlow } from './layout/HeroGlow';
import { NotFoundScreen } from '@/components/status/NotFoundScreen';
import { NoAccessScreen } from '@/components/status/NoAccessScreen';
import { useFullAccess } from '@/hooks/useFullAccess';
import { useAuth } from '@/hooks/useAuth';
import { StickyUnlock } from '@/components/auth/StickyUnlock';
import { LockedRangeInterstitial } from '@/components/auth/LockedRangeInterstitial';
import { track } from '@/lib/analytics';
import { BestPostsCard } from './posts/BestPostsCard';

/**
 * AccountScreen
 * --------------
 * Full account page for one handle. Owns the page-level filters (range,
 * platform), pulls data once, and lays the widgets out per breakpoint:
 *
 *   desktop  side column (profile, standings) | main column (overview,
 *            performance + content side by side, best posts)
 *   tablet   profile + standings in a row, everything else stacked
 *   mobile   single column
 *
 * One job: layout + filter state. Widgets render their own content.
 */
interface Props {
  handle: string | undefined;
}

export function AccountScreen({ handle }: Props) {
  const [range, setRange] = useState<TimeRange>('week');
  const [platform, setPlatform] = useState<AccountPlatform>('all');
  const { data, loading, error, notFound } = useAccountPage(handle, range, platform);
  const fullAccess = useFullAccess();
  const { isRegistered, email } = useAuth();
  const { isDesktop, isTablet, isMobile, widgetHeight } = useAccountLayout();
  // Guests: a locked range opens the same interstitial and sign-up modal as on the dashboard
  const [lockedRange, setLockedRange] = useState<TimeRange | null>(null);
  const [unlockSignal, setUnlockSignal] = useState(0);

  if (notFound) return <NotFound handle={handle ?? ''} />;
  if (!data) {
    return (
      <Message
        title={loading ? 'Loading account…' : 'Could not load this account'}
        sub={loading ? undefined : error ?? undefined}
      />
    );
  }
  // Guests see only the top accounts, as on the leaderboard and in search
  if (data.locked && !fullAccess.allowed) {
    return fullAccess.loading ? <Message title="Loading account…" /> : <NoAccessScreen subject={handle ?? ''} />;
  }

  const { profile, keyStats, period } = data;

  return (
    <>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, isMobile && styles.scrollMobile]}
      >
        <PageContainer style={styles.page}>
          <DevLabel name="AccountScreen" />
          <AccountPageHeader />

          <View style={[styles.stack, isDesktop && styles.row]}>
            {/* ── Side column ─────────────────────────────── */}
            <View style={[styles.stack, isDesktop && styles.side, isTablet && styles.row]}>
              <View style={isTablet ? styles.half : undefined}>
                <ProfileCard profile={profile} height={widgetHeight} />
              </View>
              <View style={isTablet ? styles.half : undefined}>
                <StandingsCard stats={keyStats} range={range} />
              </View>
            </View>

            {/* ── Main column ─────────────────────────────── */}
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
                fullAccess={fullAccess.allowed}
                onLockedTap={r => {
                  track('locked_range_tapped', { range: r });
                  setLockedRange(r);
                }}
              />

              {/* Dimmed while a new range loads; the old numbers stay up */}
              <View style={[styles.stack, loading && styles.updating]}>
                <View style={[styles.stack, isDesktop && styles.row]}>
                  <PerformanceCard
                    radar={period.radar}
                    politician={profile.politician}
                    posts={period.posts}
                    height={widgetHeight}
                    style={isDesktop ? styles.half : undefined}
                  />
                  <ContentCard
                    content={period.content}
                    range={range}
                    height={widgetHeight}
                    style={isDesktop ? styles.half : undefined}
                  />
                </View>

                <BestPostsCard
                  posts={period.posts}
                  politician={profile.politician}
                  socials={profile.socials}
                  benchmarks={data.postBenchmarksByPlatform}
                />
              </View>
            </View>
          </View>

          {/* Same site footer as the dashboard */}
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

/**
 * /account/<slug> has no index in its address, so it opens on the tab's last
 * index (UK by default). If the person is not there, look on the other
 * index(es) and move there: a reachable page (200) or one behind sign-in
 * (401/403) means they are on it. Only when no index has them is it a 404.
 */
function NotFound({ handle }: { handle: string }) {
  const [checking, setChecking] = useState(Platform.OS === 'web');

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let cancelled = false;
    const here = currentIndex();
    (async () => {
      for (const t of TENANTS.filter(t => t.id !== here.id)) {
        try {
          const res = await fetch(`/api/account-page?handle=${encodeURIComponent(handle)}&range=week&platform=all&tenant=${t.id}`, {
            credentials: 'same-origin',
            headers: { 'x-knox-tenant': t.id },
          });
          if (res.ok || res.status === 401 || res.status === 403) {
            if (cancelled) return;
            rememberIndex(t);
            window.location.reload();
            return;
          }
        } catch { /* try the next index */ }
      }
      if (!cancelled) setChecking(false);
    })();
    return () => { cancelled = true; };
  }, [handle]);

  if (checking) return <Message title="Loading account…" />;
  return <NotFoundScreen />;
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
