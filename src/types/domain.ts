export type UserRole = 'voter' | 'contestant' | 'organizer' | 'super_admin';
export type VotingMode = 'paid';
export type ResultVisibility = 'live' | 'hidden';
export type OrganizerCommercialModel = 'fixed_subscription' | 'revenue_share';
export type EventTemplateKey =
  | 'royal'
  | 'spotlight'
  | 'champion'
  | 'campus'
  | 'prestige'
  | 'traditional'
  | 'church'
  | 'startup';
export type EventHeroVisualMode = 'stage' | 'minimal' | 'poster';
export type EventLogoMode = 'letter' | 'image';
export type EventDefaultLanguage = 'auto' | 'en' | 'fr';
export type EventStatus = 'draft' | 'active' | 'completed';
export type EventVotingPhase = 'upcoming' | 'paused' | 'open' | 'closed' | 'announced';
export type WinnerDisplayMode = 'podium' | 'champion';
export type ContestantRegistrationMode = 'manual' | 'self_apply';
export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface Competition {
  id: string;
  isActive: boolean;
  eventId: string;
}

export interface Event {
  id: string;
  organizerId: string;
  template: EventTemplateKey;
  votingMode: VotingMode;
  pricePerVoteFcfa?: number;
  resultVisibility: ResultVisibility;
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  photoUrl?: string | null;
  suspended?: boolean;
  suspendedReason?: string | null;
  suspendedAt?: string | null;
  suspendedBy?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EventColorPalette {
  mode: 'template' | 'custom';
  primary: string;
  accent: string;
}

export interface EventDocument {
  id: string;
  slug: string;
  title: string;
  organizerId: string;
  organizerName: string;
  description: string;
  template: EventTemplateKey;
  colorPalette?: EventColorPalette | null;
  votingMode: VotingMode;
  pricePerVoteFcfa?: number;
  resultVisibility: ResultVisibility;
  commercialModel: OrganizerCommercialModel;
  status: EventStatus;
  published: boolean;
  coverImageUrl?: string | null;
  heroVisualMode?: EventHeroVisualMode;
  logoMode?: EventLogoMode;
  logoUrl?: string | null;
  logoLetters?: string | null;
  defaultLanguage?: EventDefaultLanguage;
  supportEmail?: string | null;
  supportPhone?: string | null;
  contestantRegistrationMode?: ContestantRegistrationMode;
  applicationWhatsappPhone?: string | null;
  heroKicker?: string | null;
  ctaLabel?: string | null;
  votingStartsAt?: string | null;
  votingPaused?: boolean;
  closesAt?: string | null;
  votingClosedAt?: string | null;
  winnersAnnouncedAt?: string | null;
  winnerAnnouncementNote?: string | null;
  winnerDisplayMode?: WinnerDisplayMode;
  announcedWinnerIds?: string[];
  rules: string[];
  contestantCount: number;
  totalVotes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContestantDocument {
  id: string;
  eventId: string;
  slug: string;
  name: string;
  number: string;
  category: string;
  bio: string;
  city?: string | null;
  tagline?: string | null;
  websiteUrl?: string | null;
  color: string;
  photoUrl?: string | null;
  photoPublicId?: string | null;
  userId?: string | null;
  votes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContestantApplicationDocument {
  id: string;
  refCode: string;
  eventId: string;
  name: string;
  slug: string;
  category: string;
  bio: string;
  city?: string | null;
  tagline?: string | null;
  websiteUrl?: string | null;
  color: string;
  photoUrl?: string | null;
  photoPublicId?: string | null;
  applicantPhone: string;
  applicantEmail?: string | null;
  status: ApplicationStatus;
  assignedNumber?: string | null;
  approvedContestantId?: string | null;
  rejectionReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface ActiveCompetitionPointer {
  eventId: string | null;
  competitionId: string | null;
  updatedAt?: unknown;
  updatedBy?: string | null;
}

export interface AuditLogEntry {
  action: string;
  actorUid: string;
  actorRole?: UserRole;
  targetType: 'user' | 'event' | 'competition' | 'contestant' | 'application' | 'media';
  targetId: string;
  details?: Record<string, unknown>;
  createdAt?: unknown;
}
