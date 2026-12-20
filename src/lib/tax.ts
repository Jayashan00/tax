import type { Rules, Sector, TaxComponent, TaxReturn, Taxpayer } from '@/store/types';

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/* ---------- periods ---------- */
export const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const addMonths = (p: string, n: number) => {
  const [y, m] = p.split('-').map(Number);
  return ym(new Date(y, m - 1 + n, 1));
};
export const periodsBetween = (from: string, to: string) => {
  const out: string[] = [];
  for (let p = from; p <= to; p = addMonths(p, 1)) out.push(p);
  return out;
};
/** The most recent period that has closed and can be filed. */
export const lastPeriod = (now = new Date()) => addMonths(ym(now), -1);
/** Returns are due on `dueDay` of the month after the period. */
export const dueDate = (period: string, rules: Pick<Rules, 'dueDay'>) => {
  const [y, m] = period.split('-').map(Number);
  return new Date(y, m, rules.dueDay, 23, 59, 59);
};
export const daysUntil = (d: Date, now = new Date()) => Math.ceil((d.getTime() - now.getTime()) / 86400000);

/* ---------- computation ---------- */
export interface Computation {
  gross: number;
  exempt: number;
  taxable: number;
  components: TaxComponent[];
  taxTotal: number;
  credits: number;
  penalty: number;
  interest: number;
  totalDue: number;
  late: boolean;
}

export function rateCard(sector: Sector, rules: Rules): { code: TaxComponent['code']; rate: number }[] {
  return sector === 'digital'
    ? [{ code: 'VAT', rate: rules.digitalVat }]
    : [
        { code: 'VAT', rate: rules.hotelVat },
        { code: 'SSCL', rate: rules.hotelSscl },
        { code: 'TDL', rate: rules.hotelTdl },
      ];
}

export function compute(
  sector: Sector,
  gross: number,
  exempt: number,
  credits: number,
  rules: Rules,
  timing?: { period: string; filedAt: Date },
): Computation {
  const g = Math.max(0, gross || 0);
  const ex = clamp(exempt || 0, 0, g);
  const taxable = round2(g - ex);
  const components = rateCard(sector, rules).map((c) => ({ ...c, amount: round2((taxable * c.rate) / 100) }));
  const taxTotal = round2(components.reduce((s, c) => s + c.amount, 0));
  const cr = clamp(credits || 0, 0, taxTotal);
  const net = round2(taxTotal - cr);
  let penalty = 0;
  let interest = 0;
  let late = false;
  if (timing) {
    const due = dueDate(timing.period, rules);
    if (timing.filedAt > due) {
      late = true;
      const months = Math.max(1, Math.ceil((timing.filedAt.getTime() - due.getTime()) / (30 * 86400000)));
      penalty = round2((net * rules.latePenaltyPct) / 100);
      interest = round2((net * rules.interestMonthlyPct * months) / 100);
    }
  }
  return { gross: g, exempt: ex, taxable, components, taxTotal, credits: cr, penalty, interest, totalDue: round2(net + penalty + interest), late };
}

/* ---------- derived state ---------- */
export const balance = (r: TaxReturn) => Math.max(0, round2(r.totalDue - r.paid));
export type PayState = 'paid' | 'partial' | 'unpaid';
export const payState = (r: TaxReturn): PayState => (balance(r) <= 0.005 ? 'paid' : r.paid > 0 ? 'partial' : 'unpaid');
export const isFiled = (r: TaxReturn) => r.status !== 'draft';
export const isOverdue = (r: TaxReturn, rules: Rules, now = new Date()) => isFiled(r) && balance(r) > 0.005 && now > dueDate(r.period, rules);
export const needsAction = (r: TaxReturn) => r.status === 'amend_requested' || r.status === 'rejected';
export const filedLate = (r: TaxReturn, rules: Rules) => !!r.submittedAt && new Date(r.submittedAt) > dueDate(r.period, rules);

/** Periods a taxpayer must file for, inside the 12-month reporting window. */
export function expectedPeriods(tp: Taxpayer, rules: Rules, now = new Date()) {
  if (tp.status === 'pending' || tp.status === 'rejected') return [];
  const last = lastPeriod(now);
  let from = addMonths(last, -11);
  const reg = tp.registeredOn.slice(0, 7);
  if (reg > from) from = reg;
  if (tp.sector === 'digital' && rules.digitalStart > from) from = rules.digitalStart;
  return periodsBetween(from, last);
}

export type Obligation = { period: string; ret?: TaxReturn; state: 'settled' | 'filed' | 'action' | 'draft' | 'due' | 'missed' | 'overdue' };

/** One entry per expected period, describing where the taxpayer stands on it. */
export function obligations(tp: Taxpayer, rets: TaxReturn[], rules: Rules, now = new Date()): Obligation[] {
  const byPeriod = new Map(rets.map((r) => [r.period, r]));
  return expectedPeriods(tp, rules, now).map((period) => {
    const ret = byPeriod.get(period);
    const pastDue = now > dueDate(period, rules);
    if (!ret || ret.status === 'draft') return { period, ret, state: pastDue ? 'missed' : ret ? 'draft' : 'due' };
    if (needsAction(ret)) return { period, ret, state: 'action' };
    if (balance(ret) > 0.005) return { period, ret, state: pastDue ? 'overdue' : 'filed' };
    return { period, ret, state: ret.status === 'approved' ? 'settled' : 'filed' };
  });
}

export type RiskFlag = 'non_filer' | 'overdue_balance' | 'revenue_drop' | 'repeat_amendments' | 'low_occupancy' | 'late_filer';
export function riskOf(tp: Taxpayer, rets: TaxReturn[], rules: Rules, now = new Date()) {
  const flags: RiskFlag[] = [];
  const obs = obligations(tp, rets, rules, now);
  if (obs.some((o) => o.state === 'missed')) flags.push('non_filer');
  if (obs.some((o) => o.state === 'overdue')) flags.push('overdue_balance');
  const filed = rets.filter(isFiled).sort((a, b) => a.period.localeCompare(b.period));
  if (filed.length >= 4) {
    const latest = filed[filed.length - 1];
    const prev = filed.slice(-4, -1);
    const avg = prev.reduce((s, r) => s + r.gross, 0) / prev.length;
    if (avg > 0 && latest.gross < avg * 0.62) flags.push('revenue_drop');
    if (latest.occ?.length) {
      const n = latest.occ.reduce((s, o) => s + o.nights, 0);
      const a = latest.occ.reduce((s, o) => s + o.available, 0);
      if (a > 0 && n / a < 0.22) flags.push('low_occupancy');
    }
  }
  if (rets.filter(needsAction).length >= 2) flags.push('repeat_amendments');
  if (filed.filter((r) => filedLate(r, rules)).length >= 3) flags.push('late_filer');
  const weights: Record<RiskFlag, number> = { non_filer: 20, overdue_balance: 14, revenue_drop: 16, repeat_amendments: 8, low_occupancy: 8, late_filer: 8 };
  const score = clamp(Math.round(tp.baseRisk + flags.reduce((s, f) => s + weights[f], 0)), 1, 99);
  const level: 'low' | 'medium' | 'high' = score >= 65 ? 'high' : score >= 38 ? 'medium' : 'low';
  return { score, flags, level };
}

export const occupancy = (r: TaxReturn) => {
  if (!r.occ?.length) return null;
  const n = r.occ.reduce((s, o) => s + o.nights, 0);
  const a = r.occ.reduce((s, o) => s + o.available, 0);
  return a > 0 ? n / a : null;
};
