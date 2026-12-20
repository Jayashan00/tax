// Aggregates for the authority console, derived from the raw records.
import { useMemo } from 'react';
import { useStore } from '@/store/store';
import type { Payment, Rules, TaxReturn, Taxpayer } from '@/store/types';
import { DISTRICT_PROVINCE } from './ref';
import { addMonths, balance, dueDate, expectedPeriods, filedLate, isFiled, isOverdue, lastPeriod, obligations, periodsBetween, riskOf, ym } from './tax';

export interface FilingStats { period: string; expected: number; onTime: number; late: number; missing: number; pending: number; rate: number }

export function filingStats(taxpayers: Taxpayer[], byTp: Map<string, TaxReturn[]>, rules: Rules, period: string, now = new Date()): FilingStats {
  let expected = 0, onTime = 0, late = 0, missing = 0, pending = 0;
  const pastDue = now > dueDate(period, rules);
  for (const tp of taxpayers) {
    if (tp.status !== 'active' || !expectedPeriods(tp, rules, now).includes(period)) continue;
    expected++;
    const r = (byTp.get(tp.id) ?? []).find((x) => x.period === period && isFiled(x));
    if (r) filedLate(r, rules) ? late++ : onTime++;
    else pastDue ? missing++ : pending++;
  }
  return { period, expected, onTime, late, missing, pending, rate: expected ? (onTime + late) / expected : 0 };
}

export function useGov(sector: 'all' | 'digital' | 'hotel' = 'all') {
  const allTaxpayers = useStore((s) => s.taxpayers);
  const allReturns = useStore((s) => s.returns);
  const allPayments = useStore((s) => s.payments);
  const assets = useStore((s) => s.assets);
  const rules = useStore((s) => s.rules);

  return useMemo(() => {
    const now = new Date();
    const taxpayers = sector === 'all' ? allTaxpayers : allTaxpayers.filter((t) => t.sector === sector);
    const tpMap = new Map(allTaxpayers.map((t) => [t.id, t]));
    const inScope = (id: string) => sector === 'all' || tpMap.get(id)?.sector === sector;
    const returns = allReturns.filter((r) => inScope(r.taxpayerId));
    const payments = allPayments.filter((p) => inScope(p.taxpayerId));
    const byTp = new Map<string, TaxReturn[]>();
    for (const r of returns) (byTp.get(r.taxpayerId) ?? byTp.set(r.taxpayerId, []).get(r.taxpayerId)!).push(r);
    const retMap = new Map(returns.map((r) => [r.id, r]));
    const assetMap = new Map(assets.map((a) => [a.id, a]));

    const thisMonth = ym(now);
    const months = periodsBetween(addMonths(thisMonth, -11), thisMonth);
    const ok = payments.filter((p) => p.status === 'success');
    const monthly = months.map((m) => ({ period: m, digital: 0, hotel: 0 }));
    const idx = new Map(months.map((m, i) => [m, i]));
    const province: Record<string, number> = {};
    const country: Record<string, number> = {};
    const paidBy = new Map<string, number>();
    const method: Record<string, number> = { card: 0, bank: 0, qr: 0 };
    let collected12 = 0, collectedMonth = 0, collectedToday = 0;
    const today = now.toDateString();
    for (const p of ok) {
      const tp = tpMap.get(p.taxpayerId)!;
      const d = new Date(p.at);
      const i = idx.get(ym(d));
      if (i === undefined) continue;
      monthly[i][tp.sector] += p.amount;
      collected12 += p.amount;
      method[p.method] += p.amount;
      if (i === months.length - 1) collectedMonth += p.amount;
      if (d.toDateString() === today) collectedToday += p.amount;
      paidBy.set(tp.id, (paidBy.get(tp.id) ?? 0) + p.amount);
      if (tp.sector === 'digital') country[tp.country] = (country[tp.country] ?? 0) + p.amount;
      else {
        const r = retMap.get(p.returnId);
        if (r && r.gross > 0)
          for (const l of r.lines) {
            const pr = DISTRICT_PROVINCE[assetMap.get(l.assetId ?? '')?.district ?? tp.district ?? 'colombo'];
            province[pr] = (province[pr] ?? 0) + (p.amount * l.amount) / r.gross;
          }
      }
    }
    const prevMonth = monthly[months.length - 2];
    const collectedPrev = prevMonth ? prevMonth.digital + prevMonth.hotel : 0;

    const filed = returns.filter(isFiled);
    const outstanding = filed.reduce((s, r) => s + balance(r), 0);
    const overdueReturns = filed.filter((r) => isOverdue(r, rules, now));
    const overdue = overdueReturns.reduce((s, r) => s + balance(r), 0);
    const assessed = filed.reduce((s, r) => s + r.totalDue, 0);

    // assessed tax by component and by tax period
    const last = lastPeriod(now);
    const periods = periodsBetween(addMonths(last, -11), last);
    const pIdx = new Map(periods.map((p, i) => [p, i]));
    const byPeriod = periods.map((p) => ({ period: p, digital: 0, hotel: 0, VAT: 0, SSCL: 0, TDL: 0, gross: 0 }));
    for (const r of filed) {
      const i = pIdx.get(r.period);
      if (i === undefined) continue;
      byPeriod[i][r.sector] += r.totalDue;
      byPeriod[i].gross += r.gross;
      for (const c of r.components) byPeriod[i][c.code] += c.amount;
    }

    const filing = periods.slice(-6).map((p) => filingStats(taxpayers, byTp, rules, p, now));
    const current = filing[filing.length - 1];

    const active = taxpayers.filter((t) => t.status === 'active');
    const profiles = taxpayers
      .filter((t) => t.status === 'active' || t.status === 'suspended')
      .map((tp) => {
        const rs = byTp.get(tp.id) ?? [];
        const obs = obligations(tp, rs, rules, now);
        return {
          tp, risk: riskOf(tp, rs, rules, now), obs,
          paid: paidBy.get(tp.id) ?? 0,
          outstanding: rs.filter(isFiled).reduce((s, r) => s + balance(r), 0),
          overdue: rs.filter((r) => isOverdue(r, rules, now)).reduce((s, r) => s + balance(r), 0),
          missed: obs.filter((o) => o.state === 'missed').map((o) => o.period),
          trend: rs.filter(isFiled).sort((a, b) => a.period.localeCompare(b.period)).slice(-8).map((r) => r.totalDue),
        };
      });

    // ageing of overdue balances
    const ageing = [0, 0, 0, 0];
    for (const r of overdueReturns) {
      const days = (now.getTime() - dueDate(r.period, rules).getTime()) / 86400000;
      ageing[days <= 30 ? 0 : days <= 60 ? 1 : days <= 90 ? 2 : 3] += balance(r);
    }

    return {
      now, rules, taxpayers, returns, payments, tpMap, retMap, byTp, months, monthly, province, country, method,
      collected12, collectedMonth, collectedPrev, collectedToday, outstanding, overdue, overdueReturns, assessed,
      periods, byPeriod, filing, current, active, profiles, ageing,
      awaiting: returns.filter((r) => r.status === 'submitted'),
      pendingReg: taxpayers.filter((t) => t.status === 'pending'),
      pendingTransfers: payments.filter((p) => p.status === 'pending'),
      unreconciled: ok.filter((p) => !p.reconciled),
    };
  }, [sector, allTaxpayers, allReturns, allPayments, assets, rules]);
}

export type Gov = ReturnType<typeof useGov>;
export const paymentsOk = (ps: Payment[]) => ps.filter((p) => p.status === 'success');
