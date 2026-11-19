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
 * One job: say whether the guest limits apply.
 */

import { useTenant } from '@/hooks/useTenant';
import { useTenantAccess } from '@/hooks/useTenantAccess';
import { useRegisteredFlag } from '@/hooks/useRegisteredFlag';

export interface FullAccessState {
  /** True while a waitlist index is still asking the server. */
  loading: boolean;
  allowed: boolean;
}

export function useFullAccess(): FullAccessState {
  const tenant       = useTenant();
  const access       = useTenantAccess();
  const isRegistered = useRegisteredFlag();

  if (tenant.access.mode === 'waitlist') return { loading: access.loading, allowed: access.allowed };
  return { loading: false, allowed: isRegistered };
}
