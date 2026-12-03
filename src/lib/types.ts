import type { DepartmentId } from "@/city.config";

export type Audience = "residents" | "businesses" | "visitors";
export type Role = "drafter" | "reviewer" | "publisher";
export type PostStatus = "draft" | "in_review" | "approved" | "published";
export type Severity = "info" | "advisory" | "emergency";

export interface StaffUser { id: string; name: string; role: Role; department: DepartmentId }

export interface Translation { title: string; summary: string; body: string; reviewed: boolean; reviewedBy?: string }

export interface PostVersion { at: string; by: string; title: string; body: string; note: string }

export interface Post {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  heroImage: string;
  heroAlt: string;
  department: DepartmentId;
  audiences: Audience[];
  publishedAt: string | null;
  updatedAt: string;
  status: PostStatus;
  authorId: string;
  attachments: { name: string; url: string }[];
  campaignSlug?: string;
  tacticId?: string;
  sms: string;
  emailSubject: string;
  social: { x: string; facebook: string; instagram: string; nextdoor: string };
  segments: { neighborhoods: string[]; topics: DepartmentId[] };
  translations: { es?: Translation };
  versions: PostVersion[];
  fastTrack?: boolean;
  isPressRelease?: boolean;
}

export interface Alert { id: string; severity: Severity; title: string; message: string; expiresAt: string; createdAt: string }

export interface CivicEvent {
  id: string; title: string; start: string; end: string; location: string;
  department: DepartmentId; description: string; rsvpUrl?: string; campaignSlug?: string;
}

export interface SurveyQuestion { id: string; label: string; type: "rating" | "text" | "choice"; options?: string[] }

export interface Campaign {
  slug: string; title: string; tagline: string; department: DepartmentId;
  heroImage: string; heroAlt: string; body: string; planId?: string;
  startDate: string; endDate: string; survey: SurveyQuestion[];
}

export interface Tactic { id: string; channel: string; description: string; owner: string; due: string; cost: number; campaignSlug?: string }

export interface MarketingPlan {
  id: string; title: string; department: DepartmentId; template: PlanTemplate; shareToken: string;
  summary: string;
  goals: { goal: string; objectives: string[] }[];
  audiences: string[];
  keyMessages: string[];
  tactics: Tactic[];
  budget: number;
  timeline: { milestone: string; date: string }[];
  calendar: { date: string; title: string; channel: string }[];
  updatedAt: string;
}
export type PlanTemplate = "annual" | "crisis" | "bond" | "campaign";

export type ArchiveKind = "post" | "version" | "alert" | "social" | "press" | "email" | "sms";
export interface ArchiveEntry {
  seq: number; id: string; kind: ArchiveKind; title: string; body: string;
  department: DepartmentId; authorId: string; at: string;
  metrics: { recipients: number; opens: number; clicks: number };
  retentionYears: number; legalHold: boolean;
  prevHash: string; hash: string;
}

export interface Subscriber {
  id: string; channel: "email" | "sms"; contact: string; topics: DepartmentId[]; zones: string[];
  status: "pending" | "active" | "unsubscribed"; token: string; createdAt: string; zone?: string;
  consent: { at: string; text: string; confirmedAt?: string };
}

export interface FeedbackResponse { id: string; campaignSlug: string; answers: Record<string, string>; at: string }
export interface MediaContact { id: string; name: string; outlet: string; email: string; phone: string; beat: string }
export interface PressInquiry { id: string; reporter: string; outlet: string; topic: string; deadline: string; status: "new" | "in_progress" | "responded"; assignee: string; receivedAt: string }
export interface BrandAsset { id: string; name: string; kind: "logo" | "photo" | "template"; url: string; alt: string; usage: string }
export interface HoldingStatement { id: string; title: string; scenario: string; body: string; approvedBy: string }
export interface AuditEntry { id: string; at: string; actor: string; action: string; target: string }
export interface AfterActionReport { id: string; incident: string; createdAt: string; timeline: string; whatWorked: string; improve: string }
