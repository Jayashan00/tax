// The whole "backend" of the demo: one persisted store whose actions implement
// the real workflows (register → approve → file → review → pay → reconcile).
// Swap these actions for API calls to connect a real backend.
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { compute, isFiled, lastPeriod, round2 } from '@/lib/tax';
import { buildSeed, DEMO } from './seed';
import type {
  Asset, AuditCase, AuditStage, Db, DocItem, Lang, Notice, NoticeType, OccStat, Officer, PaymentMethod, Prefs, ReturnLine, Rules,
  Sector, Session, TaxReturn, Taxpayer, Theme, Ticket, TicketCategory, TicketStatus,
} from './types';

export interface ReturnInput {
  id?: string;
  taxpayerId: string;
  period: string;
  lines: ReturnLine[];
  occ?: OccStat[];
  exempt: number;
  credits: number;
}
export interface RegistrationInput {
  name: string; sector: Sector; subType: string; country: string; district?: string; address: string;
  contactName: string; email: string; phone: string; assetName: string; rooms?: number; url?: string; docs: { name: string; size: number }[];
}

interface Actions {
  login: (s: Session) => void;
  logout: () => void;
  setLang: (l: Lang) => void;
  setTheme: (t: Theme) => void;
  setPrefs: (p: Partial<Prefs>) => void;
  setLive: (on: boolean) => void;
  registerTaxpayer: (i: RegistrationInput) => string;
  decideTaxpayer: (id: string, approve: boolean, note?: string) => void;
  setTaxpayerStatus: (id: string, status: 'active' | 'suspended') => void;
  updateTaxpayer: (id: string, patch: Partial<Taxpayer>) => void;
  saveReturn: (i: ReturnInput, submit: boolean) => string;
  deleteDraft: (id: string) => void;
  reviewReturn: (id: string, decision: 'approved' | 'amend_requested' | 'rejected', note?: string) => void;
  pay: (returnId: string, amount: number, method: PaymentMethod) => string;
  confirmPayment: (id: string) => void;
  reconcile: (ids: string[]) => void;
  refund: (id: string) => void;
  sendNotice: (n: { taxpayerIds: string[]; type: NoticeType; subject?: string; body?: string; templ?: string; params?: Notice['params']; relatedId?: string }) => void;
  markNotice: (id: string, read?: boolean) => void;
  markAllNotices: (taxpayerId: string) => void;
  saveAsset: (a: Partial<Asset> & { taxpayerId: string; kind: Asset['kind']; name: string; category: string }) => void;
  toggleAsset: (id: string) => void;
  addDoc: (d: Pick<DocItem, 'taxpayerId' | 'name' | 'kind' | 'size'>) => void;
  removeDoc: (id: string) => void;
  verifyDoc: (id: string) => void;
  issueCertificate: (taxpayerId: string) => string;
  createTicket: (t: { taxpayerId: string; category: TicketCategory; subject: string; text: string }) => string;
  replyTicket: (id: string, text: string) => void;
  setTicketStatus: (id: string, status: TicketStatus) => void;
  openAudit: (a: { taxpayerId: string; reason: string; officerId: string }) => void;
  updateAudit: (id: string, patch: Partial<Pick<AuditCase, 'stage' | 'findings' | 'assessed' | 'officerId'>>) => void;
  updateRules: (patch: Partial<Rules>) => void;
  saveOfficer: (o: Partial<Officer> & { name: string; email: string; role: Officer['role']; unit: string }) => void;
  toggleOfficer: (id: string) => void;
  simulateTick: () => void;
  resetDemo: () => void;
}

export interface State extends Db, Actions {
  session: Session;
  lang: Lang;
  theme: Theme;
  prefs: Prefs;
  live: boolean;
}

const nowIso = () => new Date().toISOString();
const patchById = <T extends { id: string }>(arr: T[], id: string, fn: (x: T) => T) => arr.map((x) => (x.id === id ? fn(x) : x));

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const seq = () => {
        const n = get().seq + 1;
        set({ seq: n });
        return n;
      };
      const actor = (): { name: string; role: 'taxpayer' | 'officer' | 'system' } => {
        const s = get();
        if (s.session?.role === 'officer') return { name: s.officers.find((o) => o.id === s.session!.id)?.name ?? 'Officer', role: 'officer' };
        if (s.session?.role === 'taxpayer') return { name: s.taxpayers.find((t) => t.id === s.session!.id)?.name ?? 'Taxpayer', role: 'taxpayer' };
        return { name: 'System', role: 'system' };
      };
      const log = (action: string, target: string, detail?: string, as?: { name: string; role: 'taxpayer' | 'officer' | 'system' }) => {
        const a = as ?? actor();
        const id = `LG-${seq()}`;
        set((s) => ({ log: [{ id, at: nowIso(), actor: a.name, role: a.role, action, target, detail }, ...s.log].slice(0, 600) }));
      };
      const notify = (n: Omit<Notice, 'id' | 'at' | 'read' | 'from'>) => {
        const id = `NT-${seq()}`;
        const from = actor().role === 'officer' ? actor().name : 'Tax Authority';
        set((s) => ({ notices: [{ id, at: nowIso(), read: false, from, ...n }, ...s.notices] }));
      };
      const tpName = (id: string) => get().taxpayers.find((t) => t.id === id)?.name ?? id;

      return {
        ...buildSeed(),
        session: null,
        lang: 'en',
        theme: 'light',
        prefs: { email: true, sms: false, reminders: true },
        live: false,

        login: (session) => {
          set({ session });
          log('signed_in', '—');
        },
        logout: () => set({ session: null, live: false }),
        setLang: (lang) => set({ lang }),
        setTheme: (theme) => set({ theme }),
        setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
        setLive: (live) => set({ live }),

        registerTaxpayer: (i) => {
          const n = seq();
          const id = `TP-N-${n}`;
          const tp: Taxpayer = {
            id, tin: '—', name: i.name, sector: i.sector, subType: i.subType, country: i.country, district: i.district, address: i.address,
            contactName: i.contactName, email: i.email, phone: i.phone, registeredOn: nowIso(), status: 'pending', baseRisk: 20,
          };
          const asset: Asset = i.sector === 'hotel'
            ? { id: `AS-${seq()}`, taxpayerId: id, kind: 'property', name: i.assetName || i.name, category: i.subType, district: i.district, rooms: i.rooms ?? 10, stars: 3, active: true }
            : { id: `AS-${seq()}`, taxpayerId: id, kind: 'platform', name: i.assetName || i.name, category: i.subType, url: i.url, active: true };
          const docs: DocItem[] = i.docs.map((d) => ({ id: `DC-${seq()}`, taxpayerId: id, name: d.name, kind: 'registration', size: d.size, at: nowIso(), verified: false }));
          set((s) => ({ taxpayers: [tp, ...s.taxpayers], assets: [...s.assets, asset], docs: [...docs, ...s.docs] }));
          log('taxpayer_registered', i.name, undefined, { name: i.name, role: 'taxpayer' });
          return id;
        },
        decideTaxpayer: (id, approve, note) => {
          const n = seq();
          set((s) => ({
            taxpayers: patchById(s.taxpayers, id, (t) => ({
              ...t, status: approve ? 'active' : 'rejected', note,
              tin: approve ? `${t.sector === 'digital' ? 7 : 1}${String(20000000 + n * 37).slice(0, 8)}` : t.tin,
            })),
          }));
          notify({ taxpayerId: id, type: 'registration', templ: approve ? 'reg_approved' : 'reg_rejected', params: note ? { note } : undefined });
          log(approve ? 'taxpayer_approved' : 'taxpayer_rejected', tpName(id), note);
        },
        setTaxpayerStatus: (id, status) => {
          set((s) => ({ taxpayers: patchById(s.taxpayers, id, (t) => ({ ...t, status })) }));
          log(status === 'suspended' ? 'taxpayer_suspended' : 'taxpayer_reactivated', tpName(id));
        },
        updateTaxpayer: (id, patch) => set((s) => ({ taxpayers: patchById(s.taxpayers, id, (t) => ({ ...t, ...patch })) })),

        saveReturn: (i, submit) => {
          const s = get();
          const tp = s.taxpayers.find((t) => t.id === i.taxpayerId)!;
          const gross = i.lines.reduce((sum, l) => sum + (l.amount || 0), 0);
          const now = new Date();
          const existing = i.id ? s.returns.find((r) => r.id === i.id) : undefined;
          // lateness is judged on the first filing, not on a later amendment
          const firstFiled = existing && isFiled(existing) && existing.submittedAt ? new Date(existing.submittedAt) : now;
          const c = compute(tp.sector, gross, i.exempt, i.credits, s.rules, submit ? { period: i.period, filedAt: firstFiled } : undefined);
          const who = actor().name;
          const figures = {
            lines: i.lines, occ: i.occ, gross: c.gross, exempt: c.exempt, taxable: c.taxable, components: c.components,
            credits: c.credits, penalty: c.penalty, interest: c.interest, totalDue: c.totalDue,
          };
          let id = existing?.id ?? '';
          let ref = existing?.ref ?? '';
          if (existing) {
            const resubmit = submit && isFiled(existing);
            set((st) => ({
              returns: patchById(st.returns, existing.id, (r) => ({
                ...r, ...figures,
                status: submit ? 'submitted' : r.status,
                version: resubmit ? r.version + 1 : r.version,
                submittedAt: submit && !resubmit ? now.toISOString() : r.submittedAt,
                reviewNote: submit ? undefined : r.reviewNote,
                history: submit ? [...r.history, { at: now.toISOString(), by: who, action: resubmit ? 'resubmitted' : 'submitted' }] : r.history,
              })),
            }));
          } else {
            const n = seq();
            id = `RT-${n}`;
            ref = `RTN-${i.period.replace('-', '').slice(2)}-${n}`;
            const r: TaxReturn = {
              id, ref, taxpayerId: tp.id, sector: tp.sector, period: i.period, ...figures, paid: 0,
              status: submit ? 'submitted' : 'draft', version: 1, createdAt: now.toISOString(), submittedAt: submit ? now.toISOString() : undefined,
              history: submit ? [{ at: now.toISOString(), by: who, action: 'submitted' }] : [],
            };
            set((st) => ({ returns: [r, ...st.returns] }));
          }
          if (submit) log('return_submitted', ref, tp.name);
          return id;
        },
        deleteDraft: (id) => set((s) => ({ returns: s.returns.filter((r) => !(r.id === id && r.status === 'draft')) })),
        reviewReturn: (id, decision, note) => {
          const r = get().returns.find((x) => x.id === id);
          if (!r) return;
          const who = actor().name;
          const at = nowIso();
          set((s) => ({
            returns: patchById(s.returns, id, (x) => ({ ...x, status: decision, reviewer: who, reviewedAt: at, reviewNote: note || undefined, history: [...x.history, { at, by: who, action: decision, note }] })),
          }));
          notify({
            taxpayerId: r.taxpayerId, relatedId: id, type: decision === 'approved' ? 'approval' : 'amendment',
            templ: decision === 'approved' ? 'approved' : decision === 'rejected' ? 'rejected' : 'amend',
            params: { period: r.period, ref: r.ref, ...(note ? { note } : {}) },
          });
          log(`return_${decision}`, r.ref, tpName(r.taxpayerId));
        },

        pay: (returnId, amount, method) => {
          const r = get().returns.find((x) => x.id === returnId)!;
          const n = seq();
          const at = new Date();
          const pending = method === 'bank';
          const id = `PM-${n}`;
          const amt = round2(amount);
          set((s) => ({
            payments: [
              { id, ref: `PAY-${r.period.replace('-', '').slice(2)}-${n}`, receiptNo: `RCP-${at.getFullYear()}-${String(n).padStart(6, '0')}`, taxpayerId: r.taxpayerId, returnId, amount: amt, method, status: pending ? 'pending' : 'success', at: at.toISOString(), reconciled: false },
              ...s.payments,
            ],
            returns: pending ? s.returns : patchById(s.returns, returnId, (x) => ({ ...x, paid: round2(x.paid + amt) })),
          }));
          log('payment_made', `PAY-${r.period.replace('-', '').slice(2)}-${n}`, String(amt));
          return id;
        },
        confirmPayment: (id) => {
          const p = get().payments.find((x) => x.id === id);
          if (!p || p.status !== 'pending') return;
          set((s) => ({
            payments: patchById(s.payments, id, (x) => ({ ...x, status: 'success' })),
            returns: patchById(s.returns, p.returnId, (x) => ({ ...x, paid: round2(x.paid + p.amount) })),
          }));
          notify({ taxpayerId: p.taxpayerId, type: 'info', templ: 'payment_confirmed', params: { ref: p.ref, amount: p.amount }, relatedId: p.id });
          log('payment_confirmed', p.ref, tpName(p.taxpayerId));
        },
        reconcile: (ids) => {
          set((s) => ({ payments: s.payments.map((p) => (ids.includes(p.id) && p.status === 'success' ? { ...p, reconciled: true } : p)) }));
          log('payment_reconciled', `${ids.length}`);
        },
        refund: (id) => {
          const p = get().payments.find((x) => x.id === id);
          if (!p || p.status !== 'success') return;
          set((s) => ({
            payments: patchById(s.payments, id, (x) => ({ ...x, status: 'refunded' })),
            returns: patchById(s.returns, p.returnId, (x) => ({ ...x, paid: Math.max(0, round2(x.paid - p.amount)) })),
          }));
          notify({ taxpayerId: p.taxpayerId, type: 'info', templ: 'refund', params: { ref: p.ref, amount: p.amount }, relatedId: p.id });
          log('payment_refunded', p.ref, tpName(p.taxpayerId));
        },

        sendNotice: ({ taxpayerIds, ...rest }) => {
          taxpayerIds.forEach((taxpayerId) => notify({ taxpayerId, ...rest }));
          log('notice_issued', rest.subject ?? rest.templ ?? rest.type, `${taxpayerIds.length}`);
        },
        markNotice: (id, read = true) => set((s) => ({ notices: patchById(s.notices, id, (n) => ({ ...n, read })) })),
        markAllNotices: (taxpayerId) => set((s) => ({ notices: s.notices.map((n) => (n.taxpayerId === taxpayerId ? { ...n, read: true } : n)) })),

        saveAsset: (a) => {
          if (a.id) set((s) => ({ assets: patchById(s.assets, a.id!, (x) => ({ ...x, ...a })) }));
          else set((s) => ({ assets: [...s.assets, { active: true, ...a, id: `AS-${seq()}` } as Asset] }));
          log(a.id ? 'asset_updated' : 'asset_added', a.name);
        },
        toggleAsset: (id) => set((s) => ({ assets: patchById(s.assets, id, (x) => ({ ...x, active: !x.active })) })),

        addDoc: (d) => {
          const id = `DC-${seq()}`;
          set((s) => ({ docs: [{ ...d, id, at: nowIso(), verified: false }, ...s.docs] }));
          log('document_uploaded', d.name);
        },
        removeDoc: (id) => set((s) => ({ docs: s.docs.filter((d) => d.id !== id) })),
        verifyDoc: (id) => set((s) => ({ docs: patchById(s.docs, id, (d) => ({ ...d, verified: true })) })),
        issueCertificate: (taxpayerId) => {
          const n = seq();
          const id = `DC-${n}`;
          const certNo = `TCC-${new Date().getFullYear()}-${String(n).padStart(6, '0')}`;
          const validUntil = new Date(Date.now() + 90 * 86400000).toISOString();
          set((s) => ({ docs: [{ id, taxpayerId, name: certNo, kind: 'certificate', size: 0, at: nowIso(), verified: true, certNo, validUntil }, ...s.docs] }));
          log('certificate_issued', certNo, tpName(taxpayerId));
          return id;
        },

        createTicket: ({ taxpayerId, category, subject, text }) => {
          const n = seq();
          const t: Ticket = { id: `TK-${n}`, ref: `SUP-${n}`, taxpayerId, category, subject, status: 'open', createdAt: nowIso(), messages: [{ by: 'taxpayer', name: actor().name, text, at: nowIso() }] };
          set((s) => ({ tickets: [t, ...s.tickets] }));
          log('ticket_opened', t.ref, subject);
          return t.id;
        },
        replyTicket: (id, text) => {
          const a = actor();
          const by = a.role === 'officer' ? 'officer' : 'taxpayer';
          set((s) => ({
            tickets: patchById(s.tickets, id, (t) => ({
              ...t, messages: [...t.messages, { by, name: a.name, text, at: nowIso() }],
              status: by === 'officer' && t.status === 'open' ? 'in_progress' : by === 'taxpayer' && t.status === 'resolved' ? 'open' : t.status,
            })),
          }));
          const t = get().tickets.find((x) => x.id === id)!;
          if (by === 'officer') notify({ taxpayerId: t.taxpayerId, type: 'info', templ: 'ticket_reply', params: { ref: t.ref }, relatedId: id });
          log('ticket_replied', t.ref);
        },
        setTicketStatus: (id, status) => set((s) => ({ tickets: patchById(s.tickets, id, (t) => ({ ...t, status })) })),

        openAudit: ({ taxpayerId, reason, officerId }) => {
          const n = seq();
          const ref = `AUD-${String(n).slice(-4)}`;
          set((s) => ({ audits: [{ id: `AU-${n}`, ref, taxpayerId, reason, officerId, stage: 'planned' as AuditStage, openedAt: nowIso() }, ...s.audits] }));
          notify({ taxpayerId, type: 'audit', templ: 'audit_opened', params: { ref } });
          log('audit_opened', ref, tpName(taxpayerId));
        },
        updateAudit: (id, patch) => {
          const before = get().audits.find((a) => a.id === id);
          set((s) => ({ audits: patchById(s.audits, id, (a) => ({ ...a, ...patch })) }));
          if (before && patch.stage && patch.stage !== before.stage) log('audit_moved', before.ref, patch.stage);
        },

        updateRules: (patch) => {
          set((s) => ({ rules: { ...s.rules, ...patch, updatedAt: nowIso(), updatedBy: actor().name } }));
          log('rules_updated', Object.keys(patch).join(', '));
        },
        saveOfficer: (o) => {
          if (o.id) set((s) => ({ officers: patchById(s.officers, o.id!, (x) => ({ ...x, ...o })) }));
          else set((s) => ({ officers: [...s.officers, { active: true, ...o, id: `OF-${seq()}` } as Officer] }));
          log(o.id ? 'officer_updated' : 'officer_added', o.name);
        },
        toggleOfficer: (id) => set((s) => ({ officers: patchById(s.officers, id, (o) => ({ ...o, active: !o.active })) })),

        // Demo only: makes one more taxpayer file (and usually pay) so the
        // monitoring views visibly move.
        simulateTick: () => {
          const s = get();
          const period = lastPeriod();
          const candidates = s.taxpayers.filter(
            (t) => t.status === 'active' && t.id !== DEMO.digital && t.id !== DEMO.hotel && !s.returns.some((r) => r.taxpayerId === t.id && r.period === period),
          );
          const me = (t: Taxpayer) => ({ name: t.name, role: 'taxpayer' as const });
          if (candidates.length) {
            const tp = candidates[Math.floor(Math.random() * candidates.length)];
            const prev = s.returns.filter((r) => r.taxpayerId === tp.id && isFiled(r)).sort((a, b) => b.period.localeCompare(a.period))[0];
            if (!prev) return;
            const k = 0.94 + Math.random() * 0.14;
            const lines = prev.lines.map((l) => ({ ...l, amount: Math.round((l.amount * k) / 1000) * 1000 }));
            const gross = lines.reduce((x, l) => x + l.amount, 0);
            const now = new Date();
            const c = compute(tp.sector, gross, Math.round(prev.exempt * k), Math.round(prev.credits * k), s.rules, { period, filedAt: now });
            const n = seq();
            const ref = `RTN-${period.replace('-', '').slice(2)}-${n}`;
            const r: TaxReturn = {
              id: `RT-${n}`, ref, taxpayerId: tp.id, sector: tp.sector, period, lines, occ: prev.occ, gross: c.gross, exempt: c.exempt, taxable: c.taxable,
              components: c.components, credits: c.credits, penalty: c.penalty, interest: c.interest, totalDue: c.totalDue, paid: 0, status: 'submitted', version: 1,
              createdAt: now.toISOString(), submittedAt: now.toISOString(), history: [{ at: now.toISOString(), by: tp.name, action: 'submitted' }],
            };
            set((st) => ({ returns: [r, ...st.returns] }));
            log('return_submitted', ref, tp.name, me(tp));
            if (Math.random() < 0.75) {
              const pn = seq();
              const method: PaymentMethod = Math.random() < 0.5 ? 'card' : 'qr';
              const pref = `PAY-${period.replace('-', '').slice(2)}-${pn}`;
              set((st) => ({
                payments: [{ id: `PM-${pn}`, ref: pref, receiptNo: `RCP-${now.getFullYear()}-${String(pn).padStart(6, '0')}`, taxpayerId: tp.id, returnId: r.id, amount: r.totalDue, method, status: 'success', at: now.toISOString(), reconciled: false }, ...st.payments],
                returns: patchById(st.returns, r.id, (x) => ({ ...x, paid: x.totalDue })),
              }));
              log('payment_made', pref, String(r.totalDue), me(tp));
            }
          } else {
            const open = s.returns.filter((r) => r.status === 'approved' && r.totalDue - r.paid > 1 && r.taxpayerId !== DEMO.digital && r.taxpayerId !== DEMO.hotel);
            if (!open.length) return;
            const r = open[Math.floor(Math.random() * open.length)];
            const tp = s.taxpayers.find((t) => t.id === r.taxpayerId)!;
            const pn = seq();
            const amt = round2(r.totalDue - r.paid);
            const pref = `PAY-${r.period.replace('-', '').slice(2)}-${pn}`;
            set((st) => ({
              payments: [{ id: `PM-${pn}`, ref: pref, receiptNo: `RCP-${new Date().getFullYear()}-${String(pn).padStart(6, '0')}`, taxpayerId: tp.id, returnId: r.id, amount: amt, method: 'card', status: 'success', at: nowIso(), reconciled: false }, ...st.payments],
              returns: patchById(st.returns, r.id, (x) => ({ ...x, paid: x.totalDue })),
            }));
            log('payment_made', pref, String(amt), me(tp));
          }
        },

        resetDemo: () => set((s) => ({ ...buildSeed(), live: false, session: s.session && (Object.values(DEMO).includes(s.session.id) ? s.session : null) })),
      };
    },
    {
      name: 'varihub-demo-v1',
      version: 1,
      partialize: (s) => Object.fromEntries(Object.entries(s).filter(([, v]) => typeof v !== 'function')) as unknown as State,
    },
  ),
);

/* ---------- convenience hooks ---------- */
export const useMe = () => useStore((s) => (s.session?.role === 'taxpayer' ? s.taxpayers.find((t) => t.id === s.session!.id) : undefined));
export const useOfficer = () => useStore((s) => (s.session?.role === 'officer' ? s.officers.find((o) => o.id === s.session!.id) : undefined));

/* ---------- toasts ---------- */
export type ToastTone = 'good' | 'critical' | 'info';
interface ToastState {
  items: { id: number; text: string; tone: ToastTone }[];
  push: (text: string, tone?: ToastTone) => void;
  drop: (id: number) => void;
}
let toastId = 0;
export const useToasts = create<ToastState>((set) => ({
  items: [],
  push: (text, tone = 'good') => {
    const id = ++toastId;
    set((s) => ({ items: [...s.items, { id, text, tone }] }));
    setTimeout(() => set((s) => ({ items: s.items.filter((t) => t.id !== id) })), 4200);
  },
  drop: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}));
export const toast = (text: string, tone: ToastTone = 'good') => useToasts.getState().push(text, tone);
