import React from 'react';
import { Interstitial } from '@/components/primitives/Interstitial';
import { rangeLabel, type TimeRange } from '@/components/dashboard/TimeRangePicker';
import { track } from '@/lib/analytics';

/**
 * LockedRangeInterstitial
 * ------------------------
 * What a guest sees on tapping a locked range (Last 30 days, This year, All
 * data): 'Register to unlock' on The Knox Index, 'Join the waitlist' on a
 * waitlist index, or a 'you're on the waitlist' note for someone already
 * waiting. Used on the dashboard and the account page.
 *
 * One job: explain a locked range and hand over to sign-up.
 */
interface Props {
  /** The range the guest tapped; null hides the interstitial. */
  range:      TimeRange | null;
  onClose:    () => void;
  /** Opens the sign-up (or waitlist) modal. */
  onUnlock:   () => void;
  isWaitlist: boolean;
  /** Signed in but still waiting for approval: nothing to sign up for. */
  onWaitlist: boolean;
}

export function LockedRangeInterstitial({ range, onClose, onUnlock, isWaitlist, onWaitlist }: Props) {
  return (
    <Interstitial
      visible={range != null}
      onClose={onClose}
      kicker={isWaitlist ? 'JOIN THE WAITLIST' : 'REGISTER TO UNLOCK'}
      title={
        range
          ? `The full ${rangeLabel(range).toLowerCase()} view is for ${isWaitlist ? 'approved' : 'registered'} users.`
          : ''
      }
      text={
        onWaitlist
          ? "You're on the waitlist. We'll email you as soon as your access is approved."
          : isWaitlist
          ? "Full access is approved by the Knox team. Join the waitlist and we'll email you when you're in."
          : "Free, takes 30 seconds. Magic link sent to your inbox - no password. You'll see every tracked post across this time range, plus party-level filters, virality scoring and CSV export."
      }
      ctaLabel={onWaitlist ? 'Got it' : isWaitlist ? 'Join the waitlist' : 'Register free'}
      onCta={() => {
        track('locked_range_register_cta', { range: range ?? 'unknown', waitlist: isWaitlist });
        onClose();
        if (!onWaitlist) onUnlock();
      }}
      secondaryLabel="Maybe later"
    />
  );
}
