import React, { useEffect } from 'react';
import { TintedLinkButton } from '@/components/primitives/TintedLinkButton';
import { track } from '@/lib/analytics';
import { StatusScreen } from './StatusScreen';

/**
 * NoAccessScreen
 * ---------------
 * 'No access' body for a page this visitor's view does not include, e.g. an
 * account outside the guest top 5. Offers home and the log-in page.
 *
 * One job: tell the visitor they cannot see this page, and how to.
 */
interface Props {
  /** What was asked for, for analytics (e.g. the account handle). */
  subject: string;
}

export function NoAccessScreen({ subject }: Props) {
  useEffect(() => {
    track('no_access_shown', { subject });
  }, [subject]);

  const tapped = (action: 'home' | 'login') => () =>
    track('status_page_cta_tapped', { page: 'no_access', action, subject });

  return (
    <StatusScreen
      kicker="No access"
      title="You don't have access to this page"
      body="Your account doesn't have permission to view this content. Log in with a different account or go back to the home page."
      actions={
        <>
          <TintedLinkButton label="Back to home" tone="muted" href="/" onPress={tapped('home')} />
          <TintedLinkButton label="Log in" href="/login" onPress={tapped('login')} />
        </>
      }
    />
  );
}
