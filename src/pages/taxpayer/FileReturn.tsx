import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Copy, Info } from 'lucide-react';
import { ComputationRows, Slip } from '@/components/Slip';
import { Button, Callout, EmptyState, Field, MoneyInput, PageHeader, Panel, Stamp, cx } from '@/components/ui';
import { useI18n } from '@/i18n';
import { useTaxpayerData } from '@/lib/hooks';
import { DIGITAL_STREAMS, HOTEL_STREAMS } from '@/lib/ref';
import { compute, dueDate, isFiled, needsAction } from '@/lib/tax';
import { toast, useStore } from '@/store/store';
import type { ReturnLine, TaxReturn } from '@/store/types';

const STEPS = ['period', 'revenue', 'adjust', 'review'] as const;

export default function FileReturn() {
  const { id } = useParams();
  const [sp] = useSearchParams();
  return <Form key={`${id ?? 'new'}-${sp.get('period') ?? ''}`} />;
}

function Form() {
  const { t, money, period: fmtPeriod, date, pct, num, note } = useI18n();
  const navigate = useNavigate();
  const { id } = useParams();
  const [sp] = useSearchParams();
  const sid = useStore((s) => s.session?.id);
  const saveReturn = useStore((s) => s.saveReturn);
  const d = useTaxpayerData(sid);
  const tp = d.tp!;
  const hotel = tp.sector === 'hotel';
  const editable = (r: TaxReturn) => r.status === 'draft' || needsAction(r);
  const wanted = sp.get('period');
  const existing = id ? d.returns.find((r) => r.id === id) : wanted ? d.returns.find((r) => r.period === wanted && editable(r)) : undefined;

  const options = useMemo(() => d.obs.filter((o) => !o.ret).map((o) => o.period).reverse(), [d.obs]);
  const [step, setStep] = useState(existing ? 1 : 0);
  const [period, setPeriod] = useState(existing?.period ?? (wanted && options.includes(wanted) ? wanted : options[0] ?? ''));
  const [vals, setVals] = useState<Record<string, number>>(() => Object.fromEntries((existing?.lines ?? []).map((l) => [`${l.assetId ?? ''}:${l.key}`, l.amount])));
  const [nights, setNights] = useState<Record<string, number>>(() => Object.fromEntries((existing?.occ ?? []).map((o) => [o.assetId, o.nights])));
  const [exempt, setExempt] = useState(existing?.exempt ?? 0);
  const [credits, setCredits] = useState(existing?.credits ?? 0);
  const [agree, setAgree] = useState(false);
  const [touched, setTouched] = useState(false);
  const [doneId, setDoneId] = useState('');

  const props = useMemo(() => {
    const used = new Set((existing?.lines ?? []).map((l) => l.assetId));
    return d.assets.filter((a) => a.kind === 'property' && (a.active || used.has(a.id)));
  }, [d.assets, existing]);
  const days = useMemo(() => {
    const [y, m] = (period || '2026-01').split('-').map(Number);
    return new Date(y, m, 0).getDate();
  }, [period]);

  const lines = useMemo<ReturnLine[]>(
    () => ((hotel
      ? props.flatMap((a) => HOTEL_STREAMS.map((k) => ({ key: k as string, assetId: a.id, amount: vals[`${a.id}:${k}`] || 0 })))
      : DIGITAL_STREAMS.map((k) => ({ key: k as string, amount: vals[`:${k}`] || 0 }))
    ) as ReturnLine[]).filter((l) => l.amount > 0),
    [hotel, props, vals],
  );
  const occ = hotel ? props.map((a) => ({ assetId: a.id, nights: nights[a.id] || 0, available: (a.rooms ?? 0) * days })) : undefined;
  const gross = lines.reduce((s, l) => s + l.amount, 0);
  // An amendment keeps its original filing date, so a return that was filed on time is not penalised for being corrected.
  const filedAt = existing && isFiled(existing) && existing.submittedAt ? existing.submittedAt : undefined;
  const c = useMemo(() => compute(tp.sector, gross, exempt, credits, d.rules, period ? { period, filedAt: filedAt ? new Date(filedAt) : new Date() } : undefined), [tp.sector, gross, exempt, credits, d.rules, period, filedAt]);
  const prev = d.returns.find((r) => isFiled(r) && r.period < period && r.id !== existing?.id);
  const change = prev && prev.gross > 0 && gross > 0 ? (gross - prev.gross) / prev.gross : 0;
  const nightsBad = !!occ?.some((o) => o.nights > o.available);

  if (existing && !editable(existing) && !doneId) return <Navigate to={`/app/returns/${existing.id}`} replace />;

  const submitted = doneId ? d.returns.find((r) => r.id === doneId) : undefined;
  if (submitted)
    return (
      <div className="mx-auto max-w-[640px] py-8 text-center">
        <Stamp status="submitted" label={t('st.submitted')} animate className="text-xl" />
        <h1 className="display mt-8 text-3xl">{t('file.done.title')}</h1>
        <p className="mt-3 text-muted">{t('file.done.text', { period: fmtPeriod(submitted.period), ref: submitted.ref })}</p>
        <Slip className="mx-auto mt-8 max-w-sm text-left"><ComputationRows c={submitted} sector={submitted.sector} paid={submitted.paid} /></Slip>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {submitted.totalDue - submitted.paid > 0 && <Link to={`/app/payments?pay=${submitted.id}`}><Button size="lg">{t('c.payNow')}</Button></Link>}
          <Link to={`/app/returns/${submitted.id}`}><Button size="lg" variant="secondary">{t('file.done.view')}</Button></Link>
        </div>
      </div>
    );

  if (!existing && options.length === 0)
    return (
      <>
        <PageHeader title={t('nav.file')} />
        <Panel><EmptyState icon={CheckCircle2} title={t('file.none.title')} text={t('file.none.text')} action={<Link to="/app/returns"><Button variant="secondary">{t('nav.returns')}</Button></Link>} /></Panel>
      </>
    );

  const input = { id: existing?.id, taxpayerId: tp.id, period, lines, occ, exempt, credits };
  const valid = [!!period, gross > 0 && !nightsBad, true, agree][step];
  const next = () => {
    setTouched(true);
    if (!valid) return;
    setTouched(false);
    if (step < 3) return setStep(step + 1);
    setDoneId(saveReturn(input, true));
    toast(t('file.toast.submitted'));
  };
  const saveDraft = () => {
    saveReturn(input, false);
    toast(t('file.toast.draft'));
    navigate('/app/returns');
  };
  const copyPrev = () => {
    if (!prev) return;
    setVals(Object.fromEntries(prev.lines.map((l) => [`${l.assetId ?? ''}:${l.key}`, l.amount])));
    setNights(Object.fromEntries((prev.occ ?? []).map((o) => [o.assetId, o.nights])));
    toast(t('file.toast.copied'), 'info');
  };
  const setVal = (k: string, n: number) => setVals((p) => ({ ...p, [k]: n }));
  const due = period ? dueDate(period, d.rules) : new Date();

  return (
    <>
      <PageHeader title={existing && isFiled(existing) ? t('file.titleAmend') : t('nav.file')} sub={period ? t('file.sub', { period: fmtPeriod(period), date: date(due) }) : undefined} />
      {existing?.reviewNote && needsAction(existing) && <Callout tone="warn" icon={AlertTriangle} className="mb-5" title={t(`ret.note.${existing.status}`)}>{note(existing.reviewNote)}</Callout>}

      <ol className="mb-6 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" disabled={i > step} onClick={() => setStep(i)} className={cx('block w-full border-t-[3px] pt-2 text-left text-[13px] font-semibold', i <= step ? 'border-brand text-ink' : 'border-line text-faint')}>
              <span className="tabular-nums">{i + 1}.</span> <span className="hidden sm:inline">{t(`file.step.${s}`)}</span>
            </button>
          </li>
        ))}
      </ol>

      <div className="grid items-start gap-6 xl:grid-cols-[1fr_23rem]">
        <Panel>
          {step === 0 && (
            <div>
              <h2 className="text-xl">{t('file.period.title')}</h2>
              <p className="mt-1 text-sm text-muted">{t('file.period.text')}</p>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {options.map((p) => {
                  const late = new Date() > dueDate(p, d.rules);
                  return (
                    <button key={p} type="button" aria-pressed={period === p} onClick={() => setPeriod(p)}
                      className={cx('flex items-center justify-between gap-3 rounded-lg border-2 px-4 py-3.5 text-left transition', period === p ? 'border-brand bg-brand-soft' : 'border-line hover:border-line-strong')}>
                      <span>
                        <span className="block font-bold">{fmtPeriod(p)}</span>
                        <span className="text-[13px] text-muted">{t('file.period.due', { date: date(dueDate(p, d.rules)) })}</span>
                      </span>
                      {late && <span className="rounded-full bg-critical-soft px-2 py-0.5 text-xs font-semibold text-critical-ink">{t('st.missed')}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl">{t(hotel ? 'file.rev.hotelTitle' : 'file.rev.digitalTitle')}</h2>
                  <p className="mt-1 max-w-[60ch] text-sm text-muted">{t(hotel ? 'file.rev.hotelText' : 'file.rev.digitalText')}</p>
                </div>
                {prev && <Button variant="secondary" size="sm" icon={Copy} onClick={copyPrev}>{t('file.copyPrev')}</Button>}
              </div>

              {!hotel && (
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {DIGITAL_STREAMS.map((k) => (
                    <Field key={k} label={t(`stream.${k}`)} hint={t(`stream.${k}.hint`)}><MoneyInput value={vals[`:${k}`] || 0} onChange={(n) => setVal(`:${k}`, n)} /></Field>
                  ))}
                </div>
              )}

              {hotel && props.length === 0 && <Callout tone="warn" className="mt-5" action={<Link to="/app/assets"><Button size="sm" variant="secondary">{t('nav.properties')}</Button></Link>}>{t('file.rev.noProps')}</Callout>}
              {hotel && props.map((a) => {
                const avail = (a.rooms ?? 0) * days;
                const n = nights[a.id] || 0;
                return (
                  <fieldset key={a.id} className="mt-5 rounded-lg border border-line p-4">
                    <legend className="px-2 font-bold">{a.name} <span className="font-normal text-muted">— {t(`dist.${a.district}`)}, {t('file.rooms', { n: a.rooms ?? 0 })}</span></legend>
                    <div className="grid gap-4 sm:grid-cols-3">
                      {HOTEL_STREAMS.map((k) => (
                        <Field key={k} label={t(`stream.${k}`)}><MoneyInput value={vals[`${a.id}:${k}`] || 0} onChange={(v) => setVal(`${a.id}:${k}`, v)} /></Field>
                      ))}
                    </div>
                    <div className="mt-4 grid items-end gap-4 sm:grid-cols-3">
                      <Field label={t('file.nights')} error={n > avail && t('file.nightsBad', { n: num(avail) })}>
                        <input className="field text-right font-semibold tabular-nums" type="number" min={0} value={n || ''} placeholder="0" onChange={(e) => setNights((p) => ({ ...p, [a.id]: Math.max(0, Number(e.target.value)) }))} />
                      </Field>
                      <p className="pb-2.5 text-sm text-muted sm:col-span-2">{t('file.occ', { avail: num(avail), pct: pct(avail ? Math.min(1, n / avail) : 0) })}</p>
                    </div>
                  </fieldset>
                );
              })}
              {touched && gross <= 0 && <p className="mt-4 text-sm font-semibold text-critical-ink">{t('file.rev.required')}</p>}
              {Math.abs(change) > 0.35 && (
                <Callout tone="warn" icon={Info} className="mt-5">{t('file.variance', { pct: pct(Math.abs(change)), dir: t(change > 0 ? 'file.higher' : 'file.lower'), period: fmtPeriod(prev!.period) })}</Callout>
              )}
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl">{t('file.adj.title')}</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <Field label={t(hotel ? 'calc.exempt' : 'calc.b2b')} hint={t(hotel ? 'file.adj.exemptHotel' : 'file.adj.exemptDigital')} error={exempt > gross && t('file.adj.tooHigh')}>
                  <MoneyInput value={exempt} onChange={setExempt} />
                </Field>
                <Field label={t('calc.credits')} hint={t(hotel ? 'file.adj.creditsHotel' : 'file.adj.creditsDigital')}>
                  <MoneyInput value={credits} onChange={setCredits} />
                </Field>
              </div>
              <Callout className="mt-5" icon={Info}>{t('file.adj.docs')} <Link to="/app/documents" className="link">{t('nav.documents')}</Link></Callout>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl">{t('file.review.title')}</h2>
              <table className="mt-4 w-full text-sm">
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className="border-b border-line">
                      <td className="py-2">{l.assetId && <span className="font-semibold">{props.find((a) => a.id === l.assetId)?.name} — </span>}{t(`stream.${l.key}`)}</td>
                      <td className="py-2 text-right font-semibold tabular-nums">{money(l.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {c.late && <Callout tone="critical" icon={AlertTriangle} className="mt-5" title={t('file.late.title')}>{t('file.late.text', { date: date(due), penalty: d.rules.latePenaltyPct, interest: d.rules.interestMonthlyPct })}</Callout>}
              <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-lg bg-surface-2 p-4 text-sm">
                <input type="checkbox" className="mt-1" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
                <span>{t('file.declare', { name: tp.contactName, business: tp.name })}</span>
              </label>
              {touched && !agree && <p className="mt-2 text-[13px] font-semibold text-critical-ink">{t('reg.declareRequired')}</p>}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <Button variant="ghost" disabled={step === 0} onClick={() => { setStep(step - 1); setTouched(false); }}>{t('c.back')}</Button>
            <div className="flex flex-wrap gap-2">
              {step > 0 && (!existing || existing.status === 'draft') && <Button variant="secondary" onClick={saveDraft} disabled={gross <= 0}>{t('file.saveDraft')}</Button>}
              <Button onClick={next}>{step === 3 ? t('file.submit') : t('c.continue')}</Button>
            </div>
          </div>
        </Panel>

        <div className="xl:sticky xl:top-24">
          <Slip>
            <p className="text-[13px] text-muted">{t('file.slip')}</p>
            <p className="mb-3 font-bold">{period ? fmtPeriod(period) : '—'}</p>
            <ComputationRows c={c} sector={tp.sector} paid={existing?.paid} />
          </Slip>
        </div>
      </div>
    </>
  );
}
