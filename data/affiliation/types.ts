import type { Politician, PostBenchmarks } from '@/data/types';
import type { GroupKey } from '@/theme/colors';
import type {
  AccountPeriodData,
  KeyStatRank,
  KnoxFactorSnapshot,
  SocialPlatform,
} from '@/data/account/types';

export interface AffiliationLeader {
  name:            string;
  displayJobTitle: string;
  slug:            string;
  avatarUrl?:      string;
  initials:        string;
  groupKey:        GroupKey;
}

export interface AffiliationGroup {
  key:         string;
  label:       string;
  memberCount: number;
  knoxFactor:  KnoxFactorSnapshot;
  leader:      AffiliationLeader | null;
}

export interface AffiliationPageApiResponse {
  group:     AffiliationGroup;
  platforms: SocialPlatform[];
  standings: KeyStatRank[];
  members:   Politician[];
  period:    AccountPeriodData;
}

export interface AffiliationPageData extends AffiliationPageApiResponse {
  postBenchmarksByPlatform: Record<SocialPlatform, PostBenchmarks | null>;
}
