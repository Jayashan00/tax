// Deterministic sample data, generated relative to "today" so deadlines, the
// current filing period and the monitoring views always look live.
// Every company, property and person here is fictional.
import { DIGITAL_STREAMS, DISTRICT_PROVINCE } from '@/lib/ref';
import { addMonths, compute, dueDate, expectedPeriods, lastPeriod, round2 } from '@/lib/tax';
import type { Asset, AuditCase, Db, DocItem, LogEntry, Notice, Officer, Payment, PaymentMethod, ReturnStatus, Rules, TaxReturn, Taxpayer, Ticket } from './types';

export const DEMO = { digital: 'TP-D-01', hotel: 'TP-H-01', officer: 'OF-01' };

export const DEFAULT_RULES: Rules = {
  digitalVat: 18,
  digitalStart: '2026-07',
  hotelVat: 18,
  hotelSscl: 2.5,
  hotelTdl: 1,
  dueDay: 20,
  latePenaltyPct: 10,
  interestMonthlyPct: 1.5,
  updatedAt: '2026-07-01T03:30:00.000Z',
  updatedBy: 'System',
};

function mulberry(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const OFFICERS: Officer[] = [
  { id: 'OF-01', name: 'Nimal Perera', email: 'n.perera@varihub.example', role: 'admin', unit: 'Commissioner’s Office', active: true },
  { id: 'OF-02', name: 'Tharshini Sivakumar', email: 't.sivakumar@varihub.example', role: 'assessor', unit: 'Digital Services Unit', active: true },
  { id: 'OF-03', name: 'Fathima Rizwan', email: 'f.rizwan@varihub.example', role: 'auditor', unit: 'Audit & Investigations', active: true },
  { id: 'OF-04', name: 'Kasun Jayawardena', email: 'k.jayawardena@varihub.example', role: 'collector', unit: 'Collections', active: true },
  { id: 'OF-05', name: 'Dilani Fernando', email: 'd.fernando@varihub.example', role: 'assessor', unit: 'Tourism & Hospitality Unit', active: true },
  { id: 'OF-06', name: 'Arjun Rajaratnam', email: 'a.rajaratnam@varihub.example', role: 'auditor', unit: 'Audit & Investigations', active: false },
];

// name, type, country, monthly Sri Lanka revenue (LKR Mn), compliance profile
type Profile = 'good' | 'avg' | 'poor';
const DIGITAL: [string, string, string, number, Profile][] = [
  ['StreamVista Inc.', 'streaming', 'US', 410, 'good'],
  ['Connectly Platforms Ltd', 'social', 'IE', 780, 'good'],
  ['AdSphere Global Pte', 'ads', 'SG', 520, 'good'],
  ['CloudNest Technologies', 'cloud', 'US', 340, 'good'],
  ['PlayOrbit Interactive', 'apps', 'JP', 150, 'avg'],
  ['TuneRiver AB', 'streaming', 'SE', 95, 'good'],
  ['MarketLane Online', 'marketplace', 'SG', 260, 'avg'],
  ['StayHopper B.V.', 'travel', 'NL', 305, 'good'],
  ['PixelForge Software', 'cloud', 'DE', 88, 'good'],
  ['ChatterLoop Inc.', 'social', 'US', 190, 'poor'],
  ['VidNova Media', 'streaming', 'IN', 132, 'avg'],
  ['AppCrate Store', 'apps', 'US', 230, 'good'],
  ['RideWave Technologies', 'marketplace', 'AE', 175, 'avg'],
  ['LearnLoop Education', 'cloud', 'GB', 42, 'good'],
  ['Nimbus Ads Network', 'ads', 'IN', 66, 'poor'],
  ['BoxSeat Streaming', 'streaming', 'AU', 58, 'good'],
];
const MIX: Record<string, number[]> = {
  social: [0.82, 0.03, 0.02, 0, 0.08, 0.05],
  streaming: [0.1, 0.86, 0, 0, 0.02, 0.02],
  ads: [0.94, 0, 0, 0.04, 0, 0.02],
  cloud: [0, 0.2, 0, 0.76, 0, 0.04],
  marketplace: [0.08, 0.04, 0.82, 0, 0, 0.06],
  apps: [0.1, 0.1, 0.25, 0, 0.5, 0.05],
  travel: [0.05, 0, 0.9, 0, 0, 0.05],
};
const B2B: Record<string, number> = { social: 0.38, streaming: 0.04, ads: 0.55, cloud: 0.6, marketplace: 0.12, apps: 0.06, travel: 0.1 };

// taxpayer name, [property name, type, district, rooms][], profile
type Prop = [string, string, string, number];
const HOTELS: [string, Prop[], Profile][] = [
  ['Amber Coast Hotels (Pvt) Ltd', [['Amber Coast Resort & Spa', 'resort', 'galle', 120], ['Amber Hills Kandy', 'boutique', 'kandy', 34], ['Amber Lagoon Negombo', 'hotel', 'gampaha', 76]], 'good'],
  ['Kandy Hills Heritage Hotel', [['Kandy Hills Heritage Hotel', 'hotel', 'kandy', 84]], 'good'],
  ['Blue Lagoon Villas', [['Blue Lagoon Villas', 'villa', 'gampaha', 18]], 'avg'],
  ['Ella Mist Lodge', [['Ella Mist Lodge', 'boutique', 'badulla', 22]], 'good'],
  ['Lion Rock View Hotel', [['Lion Rock View Hotel', 'hotel', 'matale', 64]], 'good'],
  ['Harbour Crown Colombo PLC', [['Harbour Crown Colombo', 'hotel', 'colombo', 240], ['Harbour Crown Residences', 'boutique', 'colombo', 48]], 'good'],
  ['Whale Bay Resort', [['Whale Bay Resort', 'resort', 'matara', 56]], 'avg'],
  ['Tea Garden Bungalows', [['Tea Garden Bungalows', 'boutique', 'nuwara_eliya', 14]], 'good'],
  ['Nilaveli Sands Hotel', [['Nilaveli Sands Hotel', 'resort', 'trincomalee', 70]], 'good'],
  ['Palmyrah Court Inn', [['Palmyrah Court Inn', 'guesthouse', 'jaffna', 26]], 'avg'],
  ['Surf Point Lodge', [['Surf Point Lodge', 'guesthouse', 'ampara', 16]], 'poor'],
  ['Wild Trails Safari Camp', [['Wild Trails Safari Camp', 'boutique', 'hambantota', 20]], 'good'],
  ['Kalu River Retreat', [['Kalu River Retreat', 'resort', 'kalutara', 48]], 'good'],
  ['Coral Reef Beach Hotel', [['Coral Reef Beach Hotel', 'hotel', 'galle', 90]], 'avg'],
  ['Lake Residency Dambulla', [['Lake Residency Dambulla', 'hotel', 'matale', 40]], 'good'],
  ['Sacred City Heritage Inn', [['Sacred City Heritage Inn', 'guesthouse', 'anuradhapura', 28]], 'good'],
  ['Eastern Bay Resort', [['Eastern Bay Resort', 'resort', 'batticaloa', 110]], 'good'],
  ['Ocean Terrace Suites', [['Ocean Terrace Suites', 'boutique', 'colombo', 36]], 'good'],
  ['Lagoon Edge Kalpitiya', [['Lagoon Edge Kalpitiya', 'resort', 'puttalam', 32]], 'poor'],
  ['Ancient Kingdom Hotel', [['Ancient Kingdom Hotel', 'hotel', 'polonnaruwa', 45]], 'good'],
  ['Gem Valley Rest', [['Gem Valley Rest', 'guesthouse', 'ratnapura', 18]], 'avg'],
  ['Hill Capital Grand', [['Hill Capital Grand', 'hotel', 'kandy', 150]], 'good'],
  ['Mount View Haputale', [['Mount View Haputale', 'boutique', 'badulla', 12]], 'good'],
  ['Airport Transit Hotel', [['Airport Transit Hotel', 'hotel', 'gampaha', 60]], 'avg'],
  ['Northern Gate Lodge', [['Northern Gate Lodge', 'guesthouse', 'vavuniya', 15]], 'good'],
  ['Southern Cross Villas', [['Southern Cross Villas', 'villa', 'matara', 9]], 'poor'],
];
const ADR: Record<string, number> = { hotel: 28000, resort: 46000, boutique: 62000, villa: 55000, guesthouse: 14000 };
const SEASON = [1.15, 1.15, 1.05, 0.95, 0.75, 0.7, 0.95, 1.05, 0.8, 0.8, 0.95, 1.2];

const PENDING: [string, 'digital' | 'hotel', string, string, string?][] = [
  ['Lumen Podcasts Ltd', 'digital', 'streaming', 'GB'],
  ['Tide & Palm Boutique Hotel', 'hotel', 'boutique', 'LK', 'galle'],
  ['QuickCart Global', 'digital', 'marketplace', 'SG'],
  ['Misty Peak Guesthouse', 'hotel', 'guesthouse', 'LK', 'nuwara_eliya'],
];

const CONTACTS = ['Anjali Wickramasinghe', 'Ravi Shanmugam', 'Imran Cader', 'Sanduni Rathnayake', 'Kavitha Nadarajah', 'Dinesh Gunasekara', 'Shanika de Silva', 'Mohamed Farook', 'Priya Selvaraj', 'Chamara Bandara', 'Laura Jensen', 'Kenji Mori', 'Aisha Malik', 'Tom Becker', 'Mei Lin Tan'];

export function buildSeed(now = new Date()): Db {
  const rnd = mulberry(20261220);
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const between = (lo: number, hi: number) => lo + rnd() * (hi - lo);
  const rules = DEFAULT_RULES;
  const last = lastPeriod(now);
  const iso = (d: Date) => d.toISOString();
  let seq = 1000;
  const next = () => ++seq;

  const taxpayers: Taxpayer[] = [];
  const assets: Asset[] = [];
  const profiles = new Map<string, Profile>();
  const base = new Map<string, number>();

  DIGITAL.forEach(([name, subType, country, rev, profile], i) => {
    const id = `TP-D-${String(i + 1).padStart(2, '0')}`;
    const slug = name.split(' ')[0].toLowerCase();
    taxpayers.push({
      id, tin: `7${String(10234567 + i * 7919).slice(0, 8)}`, name, sector: 'digital', subType, country,
      address: `Registered office, ${country}`, contactName: i === 0 ? 'Laura Jensen' : pick(CONTACTS),
      email: `tax@${slug}.example`, phone: `+${Math.floor(between(1, 98))} ${Math.floor(between(200, 999))} ${Math.floor(between(1000000, 9999999))}`,
      registeredOn: iso(new Date(2026, 4, 4 + i * 3)), status: 'active', baseRisk: profile === 'good' ? between(6, 22) : profile === 'avg' ? between(24, 40) : between(42, 58),
    });
    profiles.set(id, profile);
    base.set(id, rev * 1e6);
    assets.push({ id: `AS-${next()}`, taxpayerId: id, kind: 'platform', name: name.replace(/ (Inc\.|Ltd|Pte|AB|B\.V\.)$/, ''), category: subType, url: `https://${slug}.example`, active: true });
    if (i % 4 === 0) assets.push({ id: `AS-${next()}`, taxpayerId: id, kind: 'platform', name: `${name.split(' ')[0]} Plus`, category: subType === 'streaming' ? 'apps' : 'ads', url: `https://plus.${slug}.example`, active: true });
  });

  HOTELS.forEach(([name, props, profile], i) => {
    const id = `TP-H-${String(i + 1).padStart(2, '0')}`;
    const slug = name.split(' ').slice(0, 2).join('').toLowerCase().replace(/[^a-z]/g, '');
    const district = props[0][2];
    taxpayers.push({
      id, tin: `1${String(40456123 + i * 6841).slice(0, 8)}`, name, sector: 'hotel', subType: props[0][1], country: 'LK', district,
      address: `${Math.floor(between(4, 280))} ${pick(['Beach Road', 'Lake Drive', 'Temple Road', 'Hill Street', 'Station Road', 'Main Street'])}`,
      contactName: i === 0 ? 'Anjali Wickramasinghe' : pick(CONTACTS.slice(0, 10)),
      email: `accounts@${slug}.example`, phone: `+94 ${Math.floor(between(11, 91))} ${Math.floor(between(2000000, 2999999))}`,
      registeredOn: iso(new Date(2024, i % 12, 3 + (i % 20))), status: 'active', baseRisk: profile === 'good' ? between(5, 20) : profile === 'avg' ? between(24, 40) : between(44, 60),
    });
    profiles.set(id, profile);
    props.forEach(([pname, category, d, rooms]) =>
      assets.push({ id: `AS-${next()}`, taxpayerId: id, kind: 'property', name: pname, category, district: d, rooms, stars: category === 'guesthouse' ? 2 : category === 'hotel' ? 4 : 5, active: true }),
    );
  });
  taxpayers.find((t) => t.id === 'TP-H-19')!.status = 'suspended';

  PENDING.forEach(([name, sector, subType, country, district], i) => {
    const id = `TP-P-${String(i + 1).padStart(2, '0')}`;
    taxpayers.push({
      id, tin: '—', name, sector, subType, country, district, address: sector === 'hotel' ? '12 Lake Drive' : `Registered office, ${country}`,
      contactName: pick(CONTACTS), email: `hello@${name.split(' ')[0].toLowerCase()}.example`, phone: '+94 77 5550 1' + i,
      registeredOn: iso(new Date(now.getTime() - (i + 1) * 26 * 3600000)), status: 'pending', baseRisk: 20,
    });
    assets.push(
      sector === 'hotel'
        ? { id: `AS-${next()}`, taxpayerId: id, kind: 'property', name, category: subType, district, rooms: 14 + i * 6, stars: 3, active: true }
        : { id: `AS-${next()}`, taxpayerId: id, kind: 'platform', name: name.replace(/ (Ltd|Global)$/, ''), category: subType, url: `https://${name.split(' ')[0].toLowerCase()}.example`, active: true },
    );
  });

  /* ---------------- returns + payments ---------------- */
  const returns: TaxReturn[] = [];
  const payments: Payment[] = [];
  const reviewers = OFFICERS.filter((o) => o.role === 'assessor' || o.role === 'admin').map((o) => o.name);

  const payFor = (r: TaxReturn, amount: number, at: Date) => {
    const method: PaymentMethod = rnd() < 0.45 ? 'bank' : rnd() < 0.62 ? 'card' : 'qr';
    const ageDays = (now.getTime() - at.getTime()) / 86400000;
    const pending = method === 'bank' && ageDays < 4 && rnd() < 0.5;
    const n = next();
    payments.push({
      id: `PM-${n}`, ref: `PAY-${r.period.replace('-', '').slice(2)}-${n}`, receiptNo: `RCP-${at.getFullYear()}-${String(n).padStart(6, '0')}`,
      taxpayerId: r.taxpayerId, returnId: r.id, amount: round2(amount), method, status: pending ? 'pending' : 'success', at: iso(at),
      reconciled: !pending && (ageDays > 7 ? rnd() < 0.97 : rnd() < 0.3),
    });
    if (!pending) r.paid = round2(r.paid + amount);
  };

  for (const tp of taxpayers.filter((t) => t.status === 'active' || t.status === 'suspended')) {
    const profile = profiles.get(tp.id)!;
    const mine = assets.filter((a) => a.taxpayerId === tp.id);
    const periods = expectedPeriods(tp, rules, now);
    const growth = between(0.004, 0.03);
    periods.forEach((period, idx) => {
      const age = periods.length - 1 - idx;
      const [py, pm] = period.split('-').map(Number);
      const due = dueDate(period, rules);
      const opens = new Date(py, pm, 1, 9);
      const pFile = age === 0 ? { good: 0.72, avg: 0.45, poor: 0.12 }[profile] : { good: 0.995, avg: 0.95, poor: 0.7 }[profile];
      if (rnd() > pFile) return;
      const late = age > 0 && rnd() < { good: 0.03, avg: 0.16, poor: 0.42 }[profile];
      let filedAt = late ? new Date(due.getTime() + between(1, 16) * 86400000) : new Date(opens.getTime() + between(0.05, 0.97) * (due.getTime() - opens.getTime()));
      if (filedAt > now) {
        if (age > 0) filedAt = new Date(now.getTime() - between(2, 40) * 3600000);
        else if (opens < now) filedAt = new Date(opens.getTime() + rnd() * (now.getTime() - opens.getTime()) * 0.95);
        else return;
      }

      // revenue lines
      const lines: TaxReturn['lines'] = [];
      const occ: TaxReturn['occ'] = [];
      let exemptShare = 0;
      if (tp.sector === 'digital') {
        const total = base.get(tp.id)! * Math.pow(1 + growth, idx) * between(0.9, 1.12) * (tp.id === 'TP-D-10' && age === 1 ? 0.45 : 1);
        MIX[tp.subType].forEach((share, k) => share > 0 && lines.push({ key: DIGITAL_STREAMS[k], amount: Math.round((total * share * between(0.93, 1.07)) / 1000) * 1000 }));
        exemptShare = B2B[tp.subType] * between(0.85, 1.1);
      } else {
        const days = new Date(py, pm, 0).getDate();
        for (const a of mine) {
          const available = a.rooms! * days;
          const rate = Math.min(0.94, between(0.5, 0.72) * SEASON[pm - 1] * (tp.id === 'TP-H-11' && age < 3 ? 0.3 : 1));
          const nights = Math.round(available * rate);
          const rooms = Math.round((nights * ADR[a.category] * between(0.9, 1.12)) / 1000) * 1000;
          lines.push({ key: 'rooms', assetId: a.id, amount: rooms }, { key: 'fnb', assetId: a.id, amount: Math.round((rooms * between(0.28, 0.42)) / 1000) * 1000 }, { key: 'other', assetId: a.id, amount: Math.round((rooms * between(0.04, 0.11)) / 1000) * 1000 });
          occ.push({ assetId: a.id, nights, available });
        }
        exemptShare = between(0, 0.03);
      }
      const gross = lines.reduce((s, l) => s + l.amount, 0);
      const exempt = Math.round((gross * exemptShare) / 1000) * 1000;
      const draftCalc = compute(tp.sector, gross, exempt, 0, rules);
      const credits = tp.sector === 'hotel' ? Math.round((draftCalc.taxTotal * between(0.08, 0.2)) / 100) * 100 : 0;
      const c = compute(tp.sector, gross, exempt, credits, rules, { period, filedAt });

      const roll = rnd();
      let status: ReturnStatus;
      if (age === 0) status = (now.getTime() - filedAt.getTime()) / 86400000 > 4 && roll < 0.55 ? 'approved' : 'submitted';
      else if (age === 1) status = roll < 0.84 ? 'approved' : roll < 0.93 ? 'submitted' : roll < 0.98 ? 'amend_requested' : 'rejected';
      else status = roll < 0.985 ? 'approved' : 'amend_requested';

      const n = next();
      const reviewer = pick(reviewers);
      const reviewedAt = status === 'submitted' ? undefined : new Date(Math.min(now.getTime() - 3600000, filedAt.getTime() + between(0.5, 5) * 86400000));
      const r: TaxReturn = {
        id: `RT-${n}`, ref: `RTN-${period.replace('-', '').slice(2)}-${n}`, taxpayerId: tp.id, sector: tp.sector, period, lines, occ: occ.length ? occ : undefined,
        gross: c.gross, exempt: c.exempt, taxable: c.taxable, components: c.components, credits: c.credits, penalty: c.penalty, interest: c.interest, totalDue: c.totalDue, paid: 0,
        status, version: 1, createdAt: iso(new Date(filedAt.getTime() - 5400000)), submittedAt: iso(filedAt), reviewedAt: reviewedAt && iso(reviewedAt), reviewer: reviewedAt && reviewer,
        reviewNote: status === 'amend_requested' ? '@seed.amend' : status === 'rejected' ? '@seed.rejected' : undefined,
        history: [{ at: iso(filedAt), by: tp.name, action: 'submitted' }],
      };
      if (reviewedAt) r.history.push({ at: iso(reviewedAt), by: reviewer, action: status, note: r.reviewNote });
      returns.push(r);

      const pPaid = status === 'approved' ? { good: 0.985, avg: 0.92, poor: 0.66 }[profile] : status === 'submitted' ? 0.62 : 0;
      const payAt = new Date(Math.min(now.getTime() - 1800000, filedAt.getTime() + between(0.01, 3) * 86400000));
      if (rnd() < pPaid) payFor(r, r.totalDue, payAt);
      else if (status === 'approved' && rnd() < 0.4) payFor(r, Math.round(r.totalDue * 0.5), payAt);
    });
  }

  // Shape the two demo accounts so every workflow has something to act on.
  for (const id of [DEMO.digital, DEMO.hotel]) {
    const mine = returns.filter((r) => r.taxpayerId === id).sort((a, b) => b.period.localeCompare(a.period));
    const drop = mine.find((r) => r.period === last);
    if (drop) {
      returns.splice(returns.indexOf(drop), 1);
      for (const p of payments.filter((x) => x.returnId === drop.id)) payments.splice(payments.indexOf(p), 1);
    }
    const strip = (r: TaxReturn) => {
      for (const p of payments.filter((x) => x.returnId === r.id)) payments.splice(payments.indexOf(p), 1);
      r.paid = 0;
    };
    const [a, b] = mine.filter((r) => r.period < last);
    if (a) {
      strip(a);
      a.status = 'approved';
      a.reviewNote = undefined;
      a.reviewer = a.reviewer ?? reviewers[0];
      a.reviewedAt = a.reviewedAt ?? iso(new Date(now.getTime() - 6 * 86400000));
      a.history = [a.history[0], { at: a.reviewedAt, by: a.reviewer, action: 'approved' }];
    }
    if (b) {
      strip(b);
      b.status = 'amend_requested';
      b.reviewer = b.reviewer ?? reviewers[1];
      b.reviewedAt = iso(new Date(now.getTime() - 2 * 86400000));
      b.reviewNote = '@seed.amend';
      b.history = [b.history[0], { at: b.reviewedAt, by: b.reviewer, action: 'amend_requested', note: b.reviewNote }];
    }
  }

  /* ---------------- notices ---------------- */
  const notices: Notice[] = [];
  const note = (n: Omit<Notice, 'id' | 'from'> & { from?: string }) => notices.push({ id: `NT-${next()}`, from: 'Tax Authority', ...n });
  for (const r of returns) {
    const demo = r.taxpayerId === DEMO.digital || r.taxpayerId === DEMO.hotel;
    if (r.status === 'amend_requested' || r.status === 'rejected')
      note({ taxpayerId: r.taxpayerId, type: 'amendment', templ: r.status === 'rejected' ? 'rejected' : 'amend', params: { period: r.period, ref: r.ref }, at: r.reviewedAt!, read: !demo && rnd() < 0.5, relatedId: r.id });
    else if (r.status === 'approved' && r.totalDue - r.paid > 1 && now > dueDate(r.period, rules))
      note({ taxpayerId: r.taxpayerId, type: 'penalty', templ: 'overdue', params: { period: r.period, amount: round2(r.totalDue - r.paid) }, at: iso(new Date(Math.min(now.getTime() - 7200000, dueDate(r.period, rules).getTime() + 2 * 86400000))), read: !demo && rnd() < 0.4, relatedId: r.id });
    else if (demo && r.status === 'approved' && r.reviewedAt && notices.filter((x) => x.taxpayerId === r.taxpayerId && x.type === 'approval').length < 2)
      note({ taxpayerId: r.taxpayerId, type: 'approval', templ: 'approved', params: { period: r.period, ref: r.ref }, at: r.reviewedAt, read: true, relatedId: r.id });
  }
  for (const tp of taxpayers.filter((t) => t.status === 'active')) {
    const filedLast = returns.some((r) => r.taxpayerId === tp.id && r.period === last);
    if (!filedLast) note({ taxpayerId: tp.id, type: 'reminder', templ: 'due_soon', params: { period: last }, at: iso(new Date(now.getTime() - between(20, 70) * 3600000)), read: false });
  }
  for (const id of [DEMO.digital, DEMO.hotel]) note({ taxpayerId: id, type: 'info', templ: 'welcome', at: iso(new Date(now.getTime() - 40 * 86400000)), read: true });

  /* ---------------- tickets, audits, documents ---------------- */
  const ago = (days: number) => iso(new Date(now.getTime() - days * 86400000));
  const tickets: Ticket[] = [
    { id: 'TK-1', ref: 'SUP-4301', taxpayerId: DEMO.digital, category: 'objection', subject: 'B2B exemption disallowed on last return', status: 'in_progress', createdAt: ago(2), messages: [
      { by: 'taxpayer', name: 'Laura Jensen', text: 'We supplied advertising services to VAT-registered businesses and excluded them as B2B supplies. The amendment request says the schedule does not support this. Which document format do you need?', at: ago(2) },
      { by: 'officer', name: 'Tharshini Sivakumar', text: 'Please upload a schedule listing each VAT-registered customer with their registration number and the invoiced value for the period. Once it is attached, resubmit the return and we will review it within two working days.', at: ago(1.4) },
    ] },
    { id: 'TK-2', ref: 'SUP-4296', taxpayerId: DEMO.hotel, category: 'refund', subject: 'Duplicate payment made by bank transfer', status: 'open', createdAt: ago(1), messages: [
      { by: 'taxpayer', name: 'Anjali Wickramasinghe', text: 'Our bank processed the same transfer twice last month. Please confirm the excess and advise whether it can be carried forward as a credit.', at: ago(1) },
    ] },
    { id: 'TK-3', ref: 'SUP-4288', taxpayerId: 'TP-H-07', category: 'technical', subject: 'Cannot add a second property to our account', status: 'resolved', createdAt: ago(9), messages: [
      { by: 'taxpayer', name: 'Ravi Shanmugam', text: 'The add property form rejects our tourist board licence number.', at: ago(9) },
      { by: 'officer', name: 'Dilani Fernando', text: 'The licence has now been validated against the register. You can add the property from Properties → Add property.', at: ago(8) },
    ] },
    { id: 'TK-4', ref: 'SUP-4279', taxpayerId: 'TP-D-05', category: 'general', subject: 'Which revenue counts as supplied to Sri Lanka?', status: 'open', createdAt: ago(3), messages: [
      { by: 'taxpayer', name: 'Kenji Mori', text: 'Should in-app purchases be attributed by billing address or by the SIM country of the device?', at: ago(3) },
    ] },
    { id: 'TK-5', ref: 'SUP-4270', taxpayerId: 'TP-H-14', category: 'objection', subject: 'Late filing penalty — system outage on due date', status: 'in_progress', createdAt: ago(6), messages: [
      { by: 'taxpayer', name: 'Imran Cader', text: 'We request a waiver of the late penalty. Our internet connection was down across Hikkaduwa on the due date.', at: ago(6) },
      { by: 'officer', name: 'Kasun Jayawardena', text: 'Please upload the outage confirmation from your service provider so the waiver can be considered.', at: ago(5) },
    ] },
  ];

  const audits: AuditCase[] = [
    { id: 'AU-1', ref: 'AUD-0142', taxpayerId: 'TP-D-10', reason: 'Declared revenue fell 55% month on month while platform usage data shows growth.', stage: 'fieldwork', officerId: 'OF-03', openedAt: ago(18) },
    { id: 'AU-2', ref: 'AUD-0141', taxpayerId: 'TP-H-11', reason: 'Declared occupancy below 20% for three peak-season months.', stage: 'planned', officerId: 'OF-03', openedAt: ago(6) },
    { id: 'AU-3', ref: 'AUD-0139', taxpayerId: 'TP-D-15', reason: 'Repeated late filing and unpaid balances.', stage: 'review', officerId: 'OF-06', openedAt: ago(41), findings: 'Advertising revenue from local agencies was booked to a regional entity and left out of two returns.', assessed: 18450000 },
    { id: 'AU-4', ref: 'AUD-0133', taxpayerId: 'TP-H-19', reason: 'No returns filed for four periods; property listed on booking sites.', stage: 'review', officerId: 'OF-03', openedAt: ago(55), findings: 'Online booking records show continuous trading during the unfiled periods.', assessed: 6120000 },
    { id: 'AU-5', ref: 'AUD-0127', taxpayerId: 'TP-H-26', reason: 'Room count on licence differs from declared inventory.', stage: 'closed', officerId: 'OF-06', openedAt: ago(96), findings: 'Three additional villas were let from March. Additional assessment issued and paid.', assessed: 2380000 },
    { id: 'AU-6', ref: 'AUD-0125', taxpayerId: 'TP-D-07', reason: 'Routine sector review — marketplace commissions.', stage: 'closed', officerId: 'OF-03', openedAt: ago(120), findings: 'No discrepancies found.', assessed: 0 },
  ];

  const docs: DocItem[] = [
    { id: 'DC-1', taxpayerId: DEMO.digital, name: 'Certificate of incorporation.pdf', kind: 'registration', size: 482000, at: ago(210), verified: true },
    { id: 'DC-2', taxpayerId: DEMO.digital, name: 'Sri Lanka revenue statement Q3.xlsx', kind: 'financial', size: 1240000, at: ago(48), verified: true },
    { id: 'DC-3', taxpayerId: DEMO.digital, name: 'Authorised representative letter.pdf', kind: 'identity', size: 215000, at: ago(200), verified: true },
    { id: 'DC-4', taxpayerId: DEMO.hotel, name: 'Business registration BR-1.pdf', kind: 'registration', size: 390000, at: ago(600), verified: true },
    { id: 'DC-5', taxpayerId: DEMO.hotel, name: 'Tourist board licence 2026.pdf', kind: 'registration', size: 644000, at: ago(300), verified: true },
    { id: 'DC-6', taxpayerId: DEMO.hotel, name: 'Occupancy report November.pdf', kind: 'financial', size: 870000, at: ago(12), verified: false },
  ];

  /* ---------------- activity log ---------------- */
  const log: LogEntry[] = [];
  const name = (id: string) => taxpayers.find((t) => t.id === id)!.name;
  const cutoff = now.getTime() - 35 * 86400000;
  for (const r of returns) {
    if (r.submittedAt && +new Date(r.submittedAt) > cutoff) log.push({ id: `LG-${next()}`, at: r.submittedAt, actor: name(r.taxpayerId), role: 'taxpayer', action: 'return_submitted', target: r.ref });
    if (r.reviewedAt && +new Date(r.reviewedAt) > cutoff) log.push({ id: `LG-${next()}`, at: r.reviewedAt, actor: r.reviewer!, role: 'officer', action: `return_${r.status}`, target: r.ref, detail: name(r.taxpayerId) });
  }
  for (const p of payments) if (+new Date(p.at) > cutoff) log.push({ id: `LG-${next()}`, at: p.at, actor: name(p.taxpayerId), role: 'taxpayer', action: 'payment_made', target: p.ref, detail: String(p.amount) });
  for (const t of taxpayers.filter((x) => x.status === 'pending')) log.push({ id: `LG-${next()}`, at: t.registeredOn, actor: t.name, role: 'taxpayer', action: 'taxpayer_registered', target: t.name });
  log.push({ id: `LG-${next()}`, at: ago(18), actor: 'Fathima Rizwan', role: 'officer', action: 'audit_opened', target: 'AUD-0142', detail: 'ChatterLoop Inc.' });
  log.push({ id: `LG-${next()}`, at: ago(30), actor: 'Nimal Perera', role: 'officer', action: 'taxpayer_suspended', target: 'Lagoon Edge Kalpitiya' });
  log.sort((a, b) => b.at.localeCompare(a.at));

  return { seededAt: iso(now), taxpayers, assets, returns, payments, notices, tickets, audits, log: log.slice(0, 400), docs, officers: OFFICERS, rules, seq };
}

export const provinceOf = (district?: string) => (district ? DISTRICT_PROVINCE[district] : undefined);
export { addMonths };
