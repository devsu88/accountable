export type Stage = "new" | "qualified" | "proposal" | "negotiation" | "won" | "lost";
export type ContactStatus = "lead" | "qualified" | "customer";
export type ActivityType = "note" | "call" | "email";

export interface Meta {
  today: string;
  stages: { key: Stage; name: string; probability: number }[];
  contact_statuses: ContactStatus[];
  activity_types: ActivityType[];
}

export interface Organization {
  id: number;
  name: string;
  website: string | null;
  industry: string | null;
  notes: string | null;
  created_at: string;
}
export interface OrganizationListItem extends Organization {
  contact_count: number;
  open_deal_count: number;
  open_value: number;
}
export interface OrganizationDetail extends Organization {
  contacts: Contact[];
  deals: Deal[];
}

export interface Contact {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  job_title: string | null;
  organization_id: number | null;
  organization_name: string | null;
  status: ContactStatus;
  created_at: string;
}
export interface ContactDetail extends Contact {
  organization: { id: number; name: string } | null;
  deals: Deal[];
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number;
  organization_name: string;
  contact_id: number | null;
  contact_name: string | null;
  stage: Stage;
  value: number;
  probability: number;
  expected_revenue: number;
  close_date: string | null;
  position: number;
  created_at: string;
}

export interface ActivityEntry {
  kind: "activity";
  id: number;
  at: string;
  type: ActivityType;
  description: string;
  happened_at: string;
  follow_up_date: string | null;
  done: boolean;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
}
export interface StageChangeEntry {
  kind: "stage_change";
  id: number;
  at: string;
  deal_id: number;
  deal_name: string;
  organization_name: string;
  from_stage: Stage | null;
  to_stage: Stage;
}
export type TimelineEntry = ActivityEntry | StageChangeEntry;

export interface Dashboard {
  today: string;
  open_pipeline: { value: number; count: number };
  expected_revenue: number;
  won_this_month: { value: number; count: number; previous_value: number; change_percent: number | null };
  win_rate: { percent: number | null; won: number; lost: number };
  months: { month: string; label: string; revenue: number; won_count: number; lost_count: number }[];
  revenue_12_months: number;
  funnel: { stage: Stage; value: number; count: number }[];
  open_by_stage: { stage: Stage; value: number; count: number; expected: number }[];
  follow_ups: { overdue: ActivityEntry[]; upcoming: ActivityEntry[] };
  recent_activity: TimelineEntry[];
}

export type DeleteKind = "organization" | "contact" | "deal";
export interface DeleteImpact {
  deals?: number;
  activities?: number;
  contacts?: number;
  stage_changes?: number;
}
