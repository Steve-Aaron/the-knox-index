import React, { useEffect, useId } from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg';
import { usePathname } from 'expo-router';
import Head from 'expo-router/head';
import { TintedLinkButton } from '@/components/primitives/TintedLinkButton';
import { track } from '@/lib/analytics';
import { brand } from '@/theme/colors';
import { font, weight } from '@/theme/typography';
import { breakpoints } from '@/theme/breakpoints';
import { StatusScreen } from './StatusScreen';

/**
 * NotFoundScreen
 * ---------------
 * 'Page not found' body: the gradient 404, the message and a way home. Shown
 * for unknown addresses (app/+not-found.tsx) and for account pages whose
 * handle no index has (components/account/AccountScreen.tsx).
 *
 * One job: tell the visitor the page does not exist.
 */
export function NotFoundScreen() {
  const path = usePathname();

  useEffect(() => {
    track('not_found_shown', { path });
  }, [path]);

  return (
    <>
      <Head>
        <meta name="robots" content="noindex" />
      </Head>
      <StatusScreen
        figure={<GradientCode code="404" />}
        kicker="Page not found"
        title="This page doesn't exist"
        body="The link may be broken or the page has been moved. Check the address, or search for the politician or party you were looking for."
        actions={
          <TintedLinkButton
            label="Back to home"
            href="/"
            onPress={() => track('status_page_cta_tapped', { page: 'not_found', action: 'home' })}
          />
        }
      />
    </>
  );
}

/** The status code in the wordmark gradient. Decorative: the heading says it. */
function GradientCode({ code }: { code: string }) {
  const isMobile = useWindowDimensions().width < breakpoints.tablet;
  const size     = isMobile ? 120 : 200;
  const width    = size * 2;
  const id       = `status-code-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <View aria-hidden style={{ width, height: size }}>
      <Svg width={width} height={size}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            {brand.logoGradient.map(s => <Stop key={s.offset} offset={s.offset} stopColor={s.color} />)}
          </LinearGradient>
        </Defs>
        <SvgText
          x={width / 2}
          y={size * 0.86}
          textAnchor="middle"
          fontFamily={font.ui}
          fontWeight={weight.regular}
          fontSize={size}
          letterSpacing={size * 0.04}
          fill={`url(#${id})`}
        >
          {code}
        </SvgText>
      </Svg>
    </View>
  );
}
