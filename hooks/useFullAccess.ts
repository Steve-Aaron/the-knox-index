/**
 * hooks/useFullAccess.ts
 * -----------------------
 * Whether this visitor gets the FULL view rather than the guest one: signed
 * in on The Knox Index; approved, or Knox staff, on a waitlist index such as
 * World Leaders, where signing up only joins the waitlist. The same rule as
 * the dashboard (app/index.tsx).
 *
 * Presentation only, like every guest limit: the data routes do not hide
 * anything from guests.
 *
 * Also hands back the waitlist state the sign-up modal (StickyUnlock) needs,
 * from the same access request, so a page does not ask the server twice.
 *
 * One job: say whether the guest limits apply.
 */

import { useTenant } from '@/hooks/useTenant';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { useRegisteredFlag } from '@/hooks/useRegisteredFlag';
import { useWaitlistJoined } from '@/hooks/useWaitlistJoined';
import type { WaitlistState } from '@/components/auth/StickyUnlock';

export interface FullAccessState {
  /** True while a waitlist index is still asking the server. */
  loading: boolean;
  allowed: boolean;
  /** For the sign-up modal on a waitlist index; null on a public one. */
  waitlist:   WaitlistState | null;
  /** On a waitlist index and still waiting (or turned down): signed in, or
   *  signed out but joined from this browser. */
  onWaitlist: boolean;
}

export function useFullAccess(): FullAccessState {
  const tenant       = useTenant();
  const access       = useTenantAccess();
  const isRegistered = useRegisteredFlag();
  const { joinedEmail, markJoined } = useWaitlistJoined(tenant.id);

  if (tenant.access.mode !== 'waitlist') {
    return { loading: false, allowed: isRegistered, waitlist: null, onWaitlist: false };
  }
  return {
    loading:    access.loading,
    allowed:    access.allowed,
    waitlist:   {
      reason:      access.reason,
      tenantName:  tenant.brand.nameShort,
      joinedEmail: isRegistered ? null : joinedEmail,
      onJoined:    (email: string | null) => { if (email && !isRegistered) markJoined(email); return access.refresh(); },
    },
    onWaitlist: !access.allowed && (
      isRegistered ? (access.reason === 'pending' || access.reason === 'denied') : !!joinedEmail
    ),
  };
}
