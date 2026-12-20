import { useMemo } from 'react';
import type { I18n } from '@/i18n';
import { useStore } from '@/store/store';
import type { Notice, Payment, TaxReturn } from '@/store/types';
import { balance, daysUntil, dueDate, isFiled, isOverdue, lastPeriod, obligations, riskOf } from './tax';

/** Everything one taxpayer's screens need, derived once. */
export function useTaxpayerData(id?: string) {
  const taxpayers = useStore((s) => s.taxpayers);
  const allReturns = useStore((s) => s.returns);
  const allPayments = useStore((s) => s.payments);
  const allAssets = useStore((s) => s.assets);
  const allNotices = useStore((s) => s.notices);
  const rules = useStore((s) => s.rules);
  return useMemo(() => {
    const tp = taxpayers.find((t) => t.id === id);
    const returns = allReturns.filter((r) => r.taxpayerId === id).sort((a, b) => b.period.localeCompare(a.period));
    const payments = allPayments.filter((p) => p.taxpayerId === id).sort((a, b) => b.at.localeCompare(a.at));
    const assets = allAssets.filter((a) => a.taxpayerId === id);
    const notices = allNotices.filter((n) => n.taxpayerId === id).sort((a, b) => b.at.localeCompare(a.at));
    const obs = tp ? obligations(tp, returns, rules) : [];
    const filed = returns.filter(isFiled);
    const outstanding = filed.reduce((s, r) => s + balance(r), 0);
    const overdue = filed.filter((r) => isOverdue(r, rules)).reduce((s, r) => s + balance(r), 0);
    const paidTotal = payments.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount, 0);
    const pendingPay = payments.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0);
    const risk = tp ? riskOf(tp, returns, rules) : { score: 0, flags: [], level: 'low' as const };
    const current = lastPeriod();
    const currentOb = obs.find((o) => o.period === current);
    const due = dueDate(current, rules);
    const onTime = obs.filter((o) => o.state !== 'due' && o.state !== 'draft');
    const onTimeRate = onTime.length ? onTime.filter((o) => o.state !== 'missed' && o.ret && new Date(o.ret.submittedAt ?? 0) <= dueDate(o.period, rules)).length / onTime.length : 1;
    return { tp, returns, payments, assets, notices, obs, rules, outstanding, overdue, paidTotal, pendingPay, risk, current, currentOb, due, daysLeft: daysUntil(due), onTimeRate };
  }, [id, taxpayers, allReturns, allPayments, allAssets, allNotices, rules]);
}

export function noticeText(n: Notice, i18n: I18n) {
  if (!n.templ) return { subject: n.subject ?? '', body: n.body ?? '' };
  const p = i18n.fill(n.params);
  const note = n.params?.note ? `\n\n${i18n.t('ntc.officerNote')}: ${i18n.note(String(n.params.note))}` : '';
  return { subject: i18n.t(`ntc.${n.templ}.s`, p), body: i18n.t(`ntc.${n.templ}.b`, p) + note };
}

/** What a filed return means for payment, as one status key. */
export function payStatusOf(r: TaxReturn, overdue: boolean) {
  const b = balance(r);
  if (b <= 0.005) return 'paid';
  if (overdue) return 'overdue';
  return r.paid > 0 ? 'partial' : 'unpaid';
}

export const sumSuccess = (ps: Payment[]) => ps.filter((p) => p.status === 'success').reduce((s, p) => s + p.amount, 0);
