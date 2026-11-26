// A small, consistent set of records for page tests. "Today" is META.today, 2026-11-25.
import type {
  ActivityEntry,
  Contact,
  ContactDetail,
  Dashboard,
  Deal,
  OrganizationDetail,
  OrganizationListItem,
  StageChangeEntry,
} from "./api/types";
import { META } from "./test-utils";

export const ORGANIZATIONS: OrganizationListItem[] = [
  {
    id: 1,
    name: "Acme Manufacturing",
    website: "https://acme.example",
    industry: "Manufacturing",
    notes: "Buys every spring.",
    created_at: "2026-01-10T09:00:00",
    contact_count: 2,
    open_deal_count: 2,
    open_value: 62000,
  },
  {
    id: 2,
    name: "Globex Logistics",
    website: null,
    industry: "Logistics",
    notes: null,
    created_at: "2026-02-03T09:00:00",
    contact_count: 0,
    open_deal_count: 0,
    open_value: 0,
  },
];

export const CONTACTS: Contact[] = [
  {
    id: 1,
    name: "Ann Archer",
    email: "ann@acme.example",
    phone: "555-0100",
    job_title: "Head of Operations",
    organization_id: 1,
    organization_name: "Acme Manufacturing",
    status: "customer",
    created_at: "2026-01-12T09:00:00",
  },
  {
    id: 2,
    name: "Bob Baker",
    email: null,
    phone: null,
    job_title: null,
    organization_id: 1,
    organization_name: "Acme Manufacturing",
    status: "lead",
    created_at: "2026-03-01T09:00:00",
  },
  {
    id: 3,
    name: "Cy Cole",
    email: null,
    phone: null,
    job_title: "Founder",
    organization_id: null,
    organization_name: null,
    status: "qualified",
    created_at: "2026-04-01T09:00:00",
  },
];

const deal = (fields: Partial<Deal> & Pick<Deal, "id" | "name" | "stage" | "value" | "probability">): Deal => ({
  organization_id: 1,
  organization_name: "Acme Manufacturing",
  contact_id: null,
  contact_name: null,
  expected_revenue: (fields.value * fields.probability) / 100,
  close_date: null,
  position: 0,
  created_at: "2026-06-01T09:00:00",
  ...fields,
});

export const DEALS: Deal[] = [
  deal({
    id: 1,
    name: "Acme renewal",
    contact_id: 1,
    contact_name: "Ann Archer",
    stage: "proposal",
    value: 50000,
    probability: 50,
    close_date: "2026-12-15",
  }),
  deal({ id: 2, name: "Acme pilot", stage: "new", value: 12000, probability: 10, close_date: "2026-11-01" }),
  deal({
    id: 3,
    name: "Globex rollout",
    organization_id: 2,
    organization_name: "Globex Logistics",
    stage: "won",
    value: 80000,
    probability: 100,
    close_date: "2026-11-10",
  }),
  deal({
    id: 4,
    name: "Globex trial",
    organization_id: 2,
    organization_name: "Globex Logistics",
    stage: "lost",
    value: 5000,
    probability: 0,
    close_date: "2026-10-02",
  }),
];

export const OVERDUE_CALL: ActivityEntry = {
  kind: "activity",
  id: 1,
  at: "2026-11-18T10:00:00",
  type: "call",
  description: "Talked through the renewal terms",
  happened_at: "2026-11-18T10:00:00",
  follow_up_date: "2026-11-20",
  done: false,
  contact_id: null,
  contact_name: "Ann Archer",
  deal_id: 1,
  deal_name: "Acme renewal",
};

export const UPCOMING_NOTE: ActivityEntry = {
  kind: "activity",
  id: 2,
  at: "2026-11-24T15:30:00",
  type: "note",
  description: "Prefers email to calls",
  happened_at: "2026-11-24T15:30:00",
  follow_up_date: "2026-11-28",
  done: false,
  contact_id: 1,
  contact_name: "Ann Archer",
  deal_id: null,
  deal_name: null,
};

export const STAGE_CHANGE: StageChangeEntry = {
  kind: "stage_change",
  id: 7,
  at: "2026-11-15T11:00:00",
  deal_id: 1,
  deal_name: "Acme renewal",
  organization_name: "Acme Manufacturing",
  from_stage: "qualified",
  to_stage: "proposal",
};

export const TIMELINE = [UPCOMING_NOTE, OVERDUE_CALL, STAGE_CHANGE];

export const ORGANIZATION_DETAIL: OrganizationDetail = {
  ...ORGANIZATIONS[0],
  contacts: CONTACTS.slice(0, 2),
  deals: DEALS.slice(0, 2),
};

export const CONTACT_DETAIL: ContactDetail = {
  ...CONTACTS[0],
  organization: { id: 1, name: "Acme Manufacturing" },
  deals: [DEALS[0]],
};

const MONTHS = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

export const DASHBOARD: Dashboard = {
  today: META.today,
  open_pipeline: { value: 62000, count: 2 },
  expected_revenue: 26200,
  won_this_month: { value: 80000, count: 1, previous_value: 40000, change_percent: 100 },
  win_rate: { percent: 50, won: 1, lost: 1 },
  months: MONTHS.map((label, i) => ({
    month: `${i === 0 ? 2025 : 2026}-${String(i === 0 ? 12 : i).padStart(2, "0")}`,
    label,
    revenue: i === 11 ? 80000 : i * 1000,
    won_count: i === 11 ? 1 : 0,
    lost_count: i === 10 ? 1 : 0,
  })),
  revenue_12_months: 135000,
  funnel: [
    { stage: "new", value: 147000, count: 4 },
    { stage: "qualified", value: 135000, count: 3 },
    { stage: "proposal", value: 130000, count: 2 },
    { stage: "negotiation", value: 80000, count: 1 },
    { stage: "won", value: 80000, count: 1 },
  ],
  open_by_stage: [
    { stage: "new", value: 12000, count: 1, expected: 1200 },
    { stage: "qualified", value: 0, count: 0, expected: 0 },
    { stage: "proposal", value: 50000, count: 1, expected: 25000 },
    { stage: "negotiation", value: 0, count: 0, expected: 0 },
  ],
  follow_ups: { overdue: [OVERDUE_CALL], upcoming: [UPCOMING_NOTE] },
  recent_activity: TIMELINE,
};

/** Every read the pages make, answered from the records above. */
export const API = {
  "/meta": META,
  "/dashboard": DASHBOARD,
  "/organizations": ORGANIZATIONS,
  "/organizations/1": ORGANIZATION_DETAIL,
  "/contacts": CONTACTS,
  "/contacts/1": CONTACT_DETAIL,
  "/contacts/1/timeline": [UPCOMING_NOTE, OVERDUE_CALL],
  "/deals": DEALS,
  "/deals/1": DEALS[0],
  "/deals/1/timeline": [OVERDUE_CALL, STAGE_CHANGE],
};
