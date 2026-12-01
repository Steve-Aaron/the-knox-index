import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Platform, Linking, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { KnoxLogo } from './KnoxLogo';
import { HeaderSearch } from '@/components/search/HeaderSearch';
import { SearchIcon } from '@/components/search/SearchIcons';
import { IndexSwitcher } from './IndexSwitcher';
import { SideSheet } from './SideSheet';
import { BurgerIcon } from './MenuIcons';
import { logout } from '@/lib/logout';
import { useRegisteredFlag } from '@/hooks/useRegisteredFlag';
import { neutral, glass, accent } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { font } from '@/theme/typography';
import { breakpoints } from '@/theme/breakpoints';
import { homeHref } from '@/lib/indexPaths';

/**
 * HeaderNav
 * ----------
 * Two-slot top bar:
 *
 *   [ logo  UK | World Leaders ]       [ search ]     [ Sign up  Log in ]
 *
 * The Knox wordmark sits on the left and doubles as the home link (so a
 * separate 'Dashboard' link would be redundant). Beside it, IndexSwitcher
 * moves between the indexes (UK, World Leaders). The auth actions sit on the
 * right. Tapping the logo reloads the dashboard (full refresh on web).
 *
 * On narrow viewports the layout stays flat (no stacking); the logo
 * shrinks and the side links tighten up via reduced horizontal padding.
 * The search collapses to an icon that opens it full-width under the bar,
 * over a dimmed page. The auth links move into a burger menu (SideSheet),
 * which for signed-in people also carries Contact and Privacy.
 */

export type HeaderNavItem = {
  label:    string;
  to?:      string;
  href?:    string;
  /** Action item — takes precedence over to/href. */
  onPress?: () => void;
};

interface Props {
  activeRoute?: string;
  /** Left-hand actions. Defaults are auth-aware — see useRegisteredFlag. */
  leftItems?:   HeaderNavItem[];
  /** Right-hand actions. Defaults to 'Dashboard'. */
  rightItems?:  HeaderNavItem[];
}

const SIGNED_OUT_LINKS: HeaderNavItem[] = [
  { label: 'Sign up', to: '/signup' },
  { label: 'Log in',  to: '/login'  },
];
const SIGNED_IN_LINKS: HeaderNavItem[] = [
  { label: 'Preferences', to: '/preferences' },
  { label: 'Log out',     onPress: () => { logout(); } },
];
// The burger menu replaces the footer links on mobile for signed-in people.
const SIGNED_IN_MENU: HeaderNavItem[] = [
  ...SIGNED_IN_LINKS,
  { label: 'Contact', to: '/contact' },
  { label: 'Privacy', to: '/privacy-policy' },
];

function runItem(item: HeaderNavItem) {
  if (item.onPress) item.onPress();
  else if (item.href) Linking.openURL(item.href);
  else if (item.to) router.push(item.to as any);
}

export function HeaderNav({ activeRoute, leftItems, rightItems }: Props) {
  const { width, height } = useWindowDimensions();
  const isRegistered = useRegisteredFlag();
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isMobile     = width < breakpoints.tablet;
  const logoWidth    = isMobile ? 88 : 132;

  // Right-hand auth actions. Either prop can still override the default list.
  const links = rightItems ?? leftItems ?? (isRegistered ? SIGNED_IN_LINKS : SIGNED_OUT_LINKS);
  const menuItems = rightItems ?? leftItems ?? (isRegistered ? SIGNED_IN_MENU : SIGNED_OUT_LINKS);

  // Logo = home. On web do a real refresh to '/' (rebuilds the dashboard and
  // re-fetches), on native push the route.
  const goHome = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') window.location.assign(homeHref());
    else router.push(homeHref() as any);
  };

  return (
    <View style={[styles.wrap, isMobile && styles.wrapMobile]}>
      <View style={styles.sideLeft}>
        <Pressable
          onPress={goHome}
          accessibilityRole="link"
          accessibilityLabel="Knox Index — home"
          style={({ pressed }) => [styles.brand, pressed && { opacity: 0.75 }]}
        >
          <KnoxLogo width={logoWidth} />
        </Pressable>
        <IndexSwitcher compact={isMobile} />
      </View>

      <View style={styles.sideRight}>
        {isMobile ? (
          <Pressable
            onPress={() => setMobileSearchOpen(o => !o)}
            accessibilityRole="button"
            accessibilityLabel="Search"
            accessibilityState={{ expanded: mobileSearchOpen }}
            style={({ pressed }) => [styles.searchToggle, pressed && { opacity: 0.7 }]}
          >
            <SearchIcon color={mobileSearchOpen ? neutral.text : neutral.textMid} />
          </Pressable>
        ) : (
          <View style={styles.searchDesktop}>
            <HeaderSearch variant="desktop" />
          </View>
        )}
        {isMobile ? (
          <Pressable
            onPress={() => { setMobileSearchOpen(false); setMenuOpen(true); }}
            accessibilityRole="button"
            accessibilityLabel="Open menu"
            accessibilityState={{ expanded: menuOpen }}
            style={({ pressed }) => [styles.menuToggle, pressed && { opacity: 0.7 }]}
          >
            <BurgerIcon color={neutral.textMid} />
          </Pressable>
        ) : links.map(item => (
          <NavLink key={item.label} item={item} active={item.to === activeRoute} />
        ))}
      </View>

      {isMobile && (
        <SideSheet
          visible={menuOpen}
          onClose={() => setMenuOpen(false)}
          items={menuItems.map(item => ({ label: item.label, onPress: () => runItem(item) }))}
        />
      )}

      {isMobile && mobileSearchOpen && (
        <View style={styles.mobileSearch}>
          <Pressable
            onPress={() => setMobileSearchOpen(false)}
            accessibilityLabel="Close search"
            style={[styles.mobileBackdrop, { height }]}
          />
          <HeaderSearch variant="mobile" autoFocus onClose={() => setMobileSearchOpen(false)} />
        </View>
      )}
    </View>
  );
}

// ── NavLink ───────────────────────────────────────────────────────────────────

function NavLink({ item, active }: { item: HeaderNavItem; active: boolean }) {
  return (
    <Pressable
      onPress={() => runItem(item)}
      accessibilityRole="link"
      style={({ pressed }) => [styles.link, pressed && { opacity: 0.7 }]}
    >
      {({ hovered }: any) => (
        <>
          <Text style={[
            styles.linkLabel,
            active  && styles.linkLabelActive,
            hovered && styles.linkLabelHovered,
          ]}>
            {item.label}
          </Text>
          <View style={[styles.underline, (active || hovered) && styles.underlineActive]} />
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection:     'row',
    alignItems:        'center',
    justifyContent:    'space-between',
    paddingHorizontal: spacing.xl,
    paddingVertical:   spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: glass.border,
    gap:               spacing.md,
    // Search results overlay the page below the bar.
    position:          'relative',
    zIndex:            20,
  },
  wrapMobile: {
    paddingHorizontal: spacing.md,
  },

  sideLeft: {
    flexShrink:     0,
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'flex-start',
    gap:            spacing.sm,
  },
  sideRight: {
    flex:           1,
    flexDirection:  'row',
    alignItems:     'center',
    justifyContent: 'flex-end',
    gap:            spacing.sm,
  },
  searchDesktop: {
    flexShrink:  1,
    marginRight: spacing.xxxl,
  },
  searchToggle: {
    width:          30,
    alignSelf:      'stretch',
    alignItems:     'center',
    justifyContent: 'center',
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  menuToggle: {
    width:          24,
    height:         24,
    marginLeft:     spacing.base,  // 24px from the search icon (Figma); row gap adds 8
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },
  mobileSearch: {
    position:          'absolute',
    top:               '100%',
    left:              0,
    right:             0,
    paddingHorizontal: 10,
    paddingTop:        spacing.sm,
  },
  mobileBackdrop: {
    position:        'absolute',
    top:             0,
    left:            0,
    right:           0,
    backgroundColor: neutral.felt + 'CC',  // 80%
  },
  brand: {
    ...Platform.select({ web: { cursor: 'pointer' } as any, default: {} }),
  },

  link: {
    position:          'relative',
    paddingVertical:   spacing.xs,
    paddingHorizontal: spacing.sm,
    flexDirection:     'row',
    alignItems:        'center',
    gap:               6,
    ...Platform.select({
      web: { cursor: 'pointer' } as any,
      default: {},
    }),
  },
  linkLabel: {
    fontFamily:    font.bold,
    fontWeight:    '700',
    fontSize:      12,
    color:         neutral.textMid,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    ...Platform.select({
      web: {
        transitionProperty: 'color',
        transitionDuration: '180ms',
      } as any,
      default: {},
    }),
  },
  linkLabelHovered: { color: neutral.text },
  linkLabelActive:  { color: accent.indigo },

  underline: {
    position:        'absolute' as any,
    left:            0,
    right:           0,
    bottom:          0,
    height:          2,
    backgroundColor: accent.indigo,
    transform:       [{ scaleY: 0 }],
    ...Platform.select({
      web: {
        transitionProperty: 'transform',
        transitionDuration: '220ms',
        transformOrigin:    'bottom',
      } as any,
      default: {},
    }),
  },
  underlineActive: { transform: [{ scaleY: 1 }] },
});
