import { Suspense, lazy, useEffect } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity, BarChart3, Bell, Building2, Calculator, FileCheck2, FilePlus2, FileText, FolderOpen, Landmark, LayoutDashboard, LifeBuoy, Megaphone,
  MonitorSmartphone, ScanSearch, ScrollText, Settings, ShieldAlert, SlidersHorizontal, UserCog, Users, Wallet,
} from 'lucide-react';
import { AppShell } from '@/components/Shell';
import type { NavGroup } from '@/components/Shell';
import { StampFilter, Toaster } from '@/components/ui';
import { useMe, useOfficer, useStore } from '@/store/store';

const Landing = lazy(() => import('@/pages/public/Landing'));
const Login = lazy(() => import('@/pages/public/Login'));
const Register = lazy(() => import('@/pages/public/Register'));
const Verify = lazy(() => import('@/pages/public/Verify'));
const NotFound = lazy(() => import('@/pages/public/NotFound'));

const TpDashboard = lazy(() => import('@/pages/taxpayer/Dashboard'));
const TpFile = lazy(() => import('@/pages/taxpayer/FileReturn'));
const TpReturns = lazy(() => import('@/pages/taxpayer/Returns'));
const TpReturn = lazy(() => import('@/pages/taxpayer/ReturnDetail'));
const TpPayments = lazy(() => import('@/pages/taxpayer/Payments'));
const TpReceipt = lazy(() => import('@/pages/taxpayer/Receipt'));
const TpAssets = lazy(() => import('@/pages/taxpayer/Assets'));
const TpNotices = lazy(() => import('@/pages/taxpayer/Notices'));
const TpDocuments = lazy(() => import('@/pages/taxpayer/Documents'));
const TpCertificate = lazy(() => import('@/pages/taxpayer/Certificate'));
const TpSupport = lazy(() => import('@/pages/taxpayer/Support'));
const TpCalculator = lazy(() => import('@/pages/taxpayer/Calculator'));
const SettingsPage = lazy(() => import('@/pages/Settings'));

const GovDashboard = lazy(() => import('@/pages/authority/Dashboard'));
const GovTaxpayers = lazy(() => import('@/pages/authority/Taxpayers'));
const GovTaxpayer = lazy(() => import('@/pages/authority/TaxpayerDetail'));
const GovReturns = lazy(() => import('@/pages/authority/Returns'));
const GovPayments = lazy(() => import('@/pages/authority/Payments'));
const GovCompliance = lazy(() => import('@/pages/authority/Compliance'));
const GovAudits = lazy(() => import('@/pages/authority/Audits'));
const GovNotices = lazy(() => import('@/pages/authority/Notices'));
const GovReports = lazy(() => import('@/pages/authority/Reports'));
const GovRules = lazy(() => import('@/pages/authority/Rules'));
const GovSupport = lazy(() => import('@/pages/authority/Support'));
const GovLog = lazy(() => import('@/pages/authority/AuditLog'));
const GovTeam = lazy(() => import('@/pages/authority/Team'));

/**
 * Leaves an area the current session may not see. It waits a beat first: when
 * the demo switches account and page in one click, the page change is already
 * on its way and must win over this fallback.
 */
function Bounce({ to }: { to: string }) {
  const navigate = useNavigate();
  useEffect(() => {
    const id = setTimeout(() => navigate(to, { replace: true }), 80);
    return () => clearTimeout(id);
  }, [navigate, to]);
  return null;
}

function TaxpayerLayout() {
  const me = useMe();
  const role = useStore((s) => s.session?.role);
  const unread = useStore((s) => s.notices.filter((n) => n.taxpayerId === s.session?.id && !n.read).length);
  if (!me) return <Bounce to={role === 'officer' ? '/gov' : '/login'} />;
  const groups: NavGroup[] = [
    { label: 'nav.g.overview', items: [{ to: '/app', label: 'nav.dashboard', icon: LayoutDashboard, end: true }] },
    {
      label: 'nav.g.tax',
      items: [
        { to: '/app/file', label: 'nav.file', icon: FilePlus2 },
        { to: '/app/returns', label: 'nav.returns', icon: FileText },
        { to: '/app/payments', label: 'nav.payments', icon: Wallet },
        { to: '/app/calculator', label: 'nav.calculator', icon: Calculator },
      ],
    },
    {
      label: 'nav.g.account',
      items: [
        { to: '/app/assets', label: me.sector === 'hotel' ? 'nav.properties' : 'nav.platforms', icon: me.sector === 'hotel' ? Building2 : MonitorSmartphone },
        { to: '/app/notices', label: 'nav.notices', icon: Bell, badge: unread },
        { to: '/app/documents', label: 'nav.documents', icon: FolderOpen },
        { to: '/app/support', label: 'nav.support', icon: LifeBuoy },
        { to: '/app/settings', label: 'nav.settings', icon: Settings },
      ],
    },
  ];
  return <AppShell groups={groups} area="taxpayer" bell={{ count: unread, to: '/app/notices' }} />;
}

function AuthorityLayout() {
  const officer = useOfficer();
  const role = useStore((s) => s.session?.role);
  const pendingReg = useStore((s) => s.taxpayers.filter((t) => t.status === 'pending').length);
  const awaiting = useStore((s) => s.returns.filter((r) => r.status === 'submitted').length);
  const transfers = useStore((s) => s.payments.filter((p) => p.status === 'pending').length);
  const tickets = useStore((s) => s.tickets.filter((t) => t.status === 'open').length);
  const live = useStore((s) => s.live);
  const tick = useStore((s) => s.simulateTick);
  useEffect(() => {
    if (!live || !officer) return;
    const id = setInterval(tick, 3200);
    return () => clearInterval(id);
  }, [live, officer, tick]);
  if (!officer) return <Bounce to={role === 'taxpayer' ? '/app' : '/login'} />;
  const groups: NavGroup[] = [
    {
      label: 'nav.g.monitor',
      items: [
        { to: '/gov', label: 'nav.monitoring', icon: Activity, end: true },
        { to: '/gov/compliance', label: 'nav.compliance', icon: ShieldAlert },
        { to: '/gov/reports', label: 'nav.reports', icon: BarChart3 },
      ],
    },
    {
      label: 'nav.g.work',
      items: [
        { to: '/gov/taxpayers', label: 'nav.taxpayers', icon: Users, badge: pendingReg },
        { to: '/gov/returns', label: 'nav.review', icon: FileCheck2, badge: awaiting },
        { to: '/gov/payments', label: 'nav.collections', icon: Landmark, badge: transfers },
        { to: '/gov/audits', label: 'nav.audits', icon: ScanSearch },
        { to: '/gov/notices', label: 'nav.notices', icon: Megaphone },
        { to: '/gov/support', label: 'nav.support', icon: LifeBuoy, badge: tickets },
      ],
    },
    {
      label: 'nav.g.admin',
      items: [
        { to: '/gov/rules', label: 'nav.rules', icon: SlidersHorizontal },
        { to: '/gov/team', label: 'nav.team', icon: UserCog },
        { to: '/gov/log', label: 'nav.log', icon: ScrollText },
        { to: '/gov/settings', label: 'nav.settings', icon: Settings },
      ],
    },
  ];
  return <AppShell groups={groups} area="authority" bell={{ count: pendingReg + awaiting + transfers + tickets, to: '/gov' }} />;
}

function ScrollTop() {
  const { pathname } = useLocation();
  // block body on purpose: newer browsers return a Promise from scrollTo, and an effect must not return one
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const lang = useStore((s) => s.lang);
  const theme = useStore((s) => s.theme);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.theme = theme;
  }, [lang, theme]);

  return (
    <>
      <StampFilter />
      <ScrollTop />
      <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-muted" aria-busy="true">…</div>}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify" element={<Verify />} />
          <Route path="/verify/:ref" element={<Verify />} />

          <Route path="/app" element={<TaxpayerLayout />}>
            <Route index element={<TpDashboard />} />
            <Route path="file" element={<TpFile />} />
            <Route path="file/:id" element={<TpFile />} />
            <Route path="returns" element={<TpReturns />} />
            <Route path="returns/:id" element={<TpReturn />} />
            <Route path="payments" element={<TpPayments />} />
            <Route path="receipts/:id" element={<TpReceipt />} />
            <Route path="assets" element={<TpAssets />} />
            <Route path="notices" element={<TpNotices />} />
            <Route path="documents" element={<TpDocuments />} />
            <Route path="certificates/:id" element={<TpCertificate />} />
            <Route path="support" element={<TpSupport />} />
            <Route path="calculator" element={<TpCalculator />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="/gov" element={<AuthorityLayout />}>
            <Route index element={<GovDashboard />} />
            <Route path="taxpayers" element={<GovTaxpayers />} />
            <Route path="taxpayers/:id" element={<GovTaxpayer />} />
            <Route path="returns" element={<GovReturns />} />
            <Route path="payments" element={<GovPayments />} />
            <Route path="compliance" element={<GovCompliance />} />
            <Route path="audits" element={<GovAudits />} />
            <Route path="notices" element={<GovNotices />} />
            <Route path="reports" element={<GovReports />} />
            <Route path="rules" element={<GovRules />} />
            <Route path="support" element={<GovSupport />} />
            <Route path="log" element={<GovLog />} />
            <Route path="team" element={<GovTeam />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
      <Toaster />
    </>
  );
}
