export type Lang = 'en' | 'si' | 'ta';
export type Theme = 'light' | 'dark';
export type Sector = 'digital' | 'hotel';

export type TaxpayerStatus = 'pending' | 'active' | 'suspended' | 'rejected';
export type ReturnStatus = 'draft' | 'submitted' | 'approved' | 'amend_requested' | 'rejected';
export type PaymentStatus = 'success' | 'pending' | 'failed' | 'refunded';
export type PaymentMethod = 'card' | 'bank' | 'qr';
export type NoticeType = 'reminder' | 'penalty' | 'audit' | 'info' | 'amendment' | 'approval' | 'registration';
export type TicketStatus = 'open' | 'in_progress' | 'resolved';
export type TicketCategory = 'objection' | 'refund' | 'technical' | 'general';
export type AuditStage = 'planned' | 'fieldwork' | 'review' | 'closed';
export type OfficerRole = 'admin' | 'assessor' | 'auditor' | 'collector';

export interface Taxpayer {
  id: string;
  tin: string;
  name: string;
  sector: Sector;
  subType: string;
  country: string; // ISO-3166 alpha-2
  district?: string;
  address: string;
  contactName: string;
  email: string;
  phone: string;
  registeredOn: string;
  status: TaxpayerStatus;
  baseRisk: number;
  note?: string;
}

export interface Asset {
  id: string;
  taxpayerId: string;
  kind: 'platform' | 'property';
  name: string;
  category: string;
  url?: string;
  district?: string;
  rooms?: number;
  stars?: number;
  active: boolean;
}

export interface ReturnLine {
  key: string;
  assetId?: string;
  amount: number;
}
export interface OccStat {
  assetId: string;
  nights: number;
  available: number;
}
export interface TaxComponent {
  code: 'VAT' | 'SSCL' | 'TDL';
  rate: number;
  amount: number;
}
export interface HistoryItem {
  at: string;
  by: string;
  action: string;
  note?: string;
}

export interface TaxReturn {
  id: string;
  ref: string;
  taxpayerId: string;
  sector: Sector;
  period: string; // YYYY-MM
  lines: ReturnLine[];
  occ?: OccStat[];
  gross: number;
  exempt: number;
  taxable: number;
  components: TaxComponent[];
  credits: number;
  penalty: number;
  interest: number;
  totalDue: number;
  paid: number;
  status: ReturnStatus;
  version: number;
  createdAt: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewer?: string;
  reviewNote?: string;
  history: HistoryItem[];
}

export interface Payment {
  id: string;
  ref: string;
  receiptNo: string;
  taxpayerId: string;
  returnId: string;
  amount: number;
  method: PaymentMethod;
  status: PaymentStatus;
  at: string;
  reconciled: boolean;
}

export interface Notice {
  id: string;
  taxpayerId: string;
  type: NoticeType;
  templ?: string;
  params?: Record<string, string | number>;
  subject?: string;
  body?: string;
  at: string;
  read: boolean;
  from: string;
  relatedId?: string;
}

export interface TicketMessage {
  by: 'taxpayer' | 'officer';
  name: string;
  text: string;
  at: string;
}
export interface Ticket {
  id: string;
  ref: string;
  taxpayerId: string;
  category: TicketCategory;
  subject: string;
  status: TicketStatus;
  createdAt: string;
  messages: TicketMessage[];
}

export interface AuditCase {
  id: string;
  ref: string;
  taxpayerId: string;
  reason: string;
  stage: AuditStage;
  officerId: string;
  openedAt: string;
  findings?: string;
  assessed?: number;
}

export interface LogEntry {
  id: string;
  at: string;
  actor: string;
  role: 'taxpayer' | 'officer' | 'system';
  action: string;
  target: string;
  detail?: string;
}

export interface DocItem {
  id: string;
  taxpayerId: string;
  name: string;
  kind: 'registration' | 'financial' | 'identity' | 'other' | 'certificate';
  size: number;
  at: string;
  verified: boolean;
  certNo?: string;
  validUntil?: string;
}

export interface Officer {
  id: string;
  name: string;
  email: string;
  role: OfficerRole;
  unit: string;
  active: boolean;
}

export interface Rules {
  digitalVat: number;
  digitalStart: string; // YYYY-MM
  hotelVat: number;
  hotelSscl: number;
  hotelTdl: number;
  dueDay: number;
  latePenaltyPct: number;
  interestMonthlyPct: number;
  updatedAt: string;
  updatedBy: string;
}

export type Session = { role: 'taxpayer'; id: string } | { role: 'officer'; id: string } | null;

export interface Prefs {
  email: boolean;
  sms: boolean;
  reminders: boolean;
}

export interface Db {
  seededAt: string;
  taxpayers: Taxpayer[];
  assets: Asset[];
  returns: TaxReturn[];
  payments: Payment[];
  notices: Notice[];
  tickets: Ticket[];
  audits: AuditCase[];
  log: LogEntry[];
  docs: DocItem[];
  officers: Officer[];
  rules: Rules;
  seq: number;
}
