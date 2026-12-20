import { lazy } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider, ScrollRestoration } from 'react-router';
import { useAuth, homeFor } from './auth/AuthProvider';
import { RequireAuth, GuestOnly } from './auth/guards';
import SiteLayout from './components/SiteLayout';
import DashboardLayout from './components/DashboardLayout';
import CreatorShell from './components/CreatorShell';
import Home from './pages/Home';
import Browse from './pages/Browse';
import CreatorProfile from './pages/CreatorProfile';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ForgotPassword from './pages/auth/ForgotPassword';
import VerifyEmail from './pages/auth/VerifyEmail';
import Welcome from './pages/auth/Welcome';
import AuthAction from './pages/auth/AuthAction';
import { NotFound } from './pages/Static';
import { Terms, Privacy, RefundPolicy } from './pages/Legal';
import RouteError from './components/RouteError';

// Dashboard and other signed-in pages load on demand, so the landing page stays small.
const CreatorOverview = lazy(() => import('./pages/creator/Overview'));
const EditProfile = lazy(() => import('./pages/creator/EditProfile'));
const Portfolio = lazy(() => import('./pages/creator/Portfolio'));
const Packages = lazy(() => import('./pages/creator/Packages'));
const Payout = lazy(() => import('./pages/creator/Payout'));
const BrandHome = lazy(() => import('./pages/brand/BrandHome'));
const CompanyProfile = lazy(() => import('./pages/brand/CompanyProfile'));
const Approvals = lazy(() => import('./pages/admin/Approvals'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminPayouts = lazy(() => import('./pages/admin/Payouts'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));
const Earnings = lazy(() => import('./pages/creator/Earnings'));
const Checkout = lazy(() => import('./pages/orders/Checkout'));
const TestPayment = lazy(() => import('./pages/orders/TestPayment'));
const OrdersList = lazy(() => import('./pages/orders/OrdersList'));
const OrderDetail = lazy(() => import('./pages/orders/OrderDetail'));
const Messages = lazy(() => import('./pages/messages/Messages'));
const PostHire = lazy(() => import('./pages/brand/PostHire'));
const HirePosts = lazy(() => import('./pages/brand/HirePosts'));
const HirePostManage = lazy(() => import('./pages/brand/HirePostManage'));
const FindWork = lazy(() => import('./pages/creator/FindWork'));
const HirePostView = lazy(() => import('./pages/creator/HirePostView'));
const Proposals = lazy(() => import('./pages/creator/Proposals'));
const Billing = lazy(() => import('./pages/Billing'));
const BrandPublic = lazy(() => import('./pages/BrandPublic'));
const Pricing = lazy(() => import('./pages/Pricing'));
const AdminFlagged = lazy(() => import('./pages/admin/Flagged'));
const AdminHirePosts = lazy(() => import('./pages/admin/HirePosts'));

/** Every route renders inside this: new pages start at the top, Back restores the old position, #links scroll to their section. */
function Root() {
  return <><ScrollRestoration /><Outlet /></>;
}

function AccountRedirect() {
  const { account } = useAuth();
  return <Navigate to={homeFor(account)} replace />;
}

// Each layout gets its own error boundary so the header or sidebar stays on screen
// when a page fails; the root boundary catches anything above them.
const page = (children) => [{ errorElement: <RouteError />, children }];
// Pages that take exactly the viewport height and scroll inside themselves (the chat).
const FILL = { fill: true };

const router = createBrowserRouter([{
  element: <Root />,
  errorElement: <RouteError />,
  children: [
    {
      element: <SiteLayout />,
      children: page([
        { path: '/', element: <Home /> },
        { path: '/creators', element: <Browse /> },
        { path: '/c/:slug', element: <CreatorProfile /> },
        { path: '/pricing', element: <Pricing /> },
        { path: '/terms', element: <Terms /> },
        { path: '/privacy', element: <Privacy /> },
        { path: '/refund-policy', element: <RefundPolicy /> },
        { path: '*', element: <NotFound /> },
      ]),
    },
    {
      element: <GuestOnly />,
      children: page([
        { path: '/login', element: <Login /> },
        { path: '/signup', element: <Signup /> },
        { path: '/forgot-password', element: <ForgotPassword /> },
      ]),
    },
    { path: '/verify-email', element: <VerifyEmail /> },
    // Links from Firebase's emails (verify email, reset password) land here.
    { path: '/auth/action', element: <AuthAction /> },
    {
      element: <RequireAuth allowNoRole />,
      children: page([
        { path: '/welcome', element: <Welcome /> },
        { path: '/account', element: <AccountRedirect /> },
      ]),
    },
    {
      // Any signed-in role: a brand's public page, and the test payment page that
      // order checkouts and plan subscriptions both send people to.
      element: <RequireAuth />,
      children: [{
        element: <SiteLayout />,
        children: page([
          { path: '/brands/:id', element: <BrandPublic /> },
          { path: '/pay/test/:paymentId', element: <TestPayment /> },
        ]),
      }],
    },
    {
      element: <RequireAuth role="creator" />,
      children: [{
        path: '/creator',
        element: <CreatorShell />,
        children: page([
          { index: true, element: <CreatorOverview /> },
          { path: 'profile', element: <EditProfile /> },
          { path: 'portfolio', element: <Portfolio /> },
          { path: 'packages', element: <Packages /> },
          { path: 'payout', element: <Payout /> },
          { path: 'earnings', element: <Earnings /> },
          { path: 'orders', element: <OrdersList side="creator" /> },
          { path: 'orders/:id', element: <OrderDetail side="creator" /> },
          { path: 'messages', element: <Messages side="creator" />, handle: FILL },
          { path: 'messages/:id', element: <Messages side="creator" />, handle: FILL },
          { path: 'work', element: <FindWork /> },
          { path: 'work/:id', element: <HirePostView /> },
          { path: 'proposals', element: <Proposals /> },
          { path: 'billing', element: <Billing role="creator" /> },
        ]),
      }],
    },
    {
      element: <RequireAuth role="brand" />,
      children: [{
        path: '/brand',
        element: <DashboardLayout role="brand" />,
        children: page([
          { index: true, element: <BrandHome /> },
          { path: 'profile', element: <CompanyProfile /> },
          { path: 'orders', element: <OrdersList side="brand" /> },
          { path: 'orders/:id', element: <OrderDetail side="brand" /> },
          { path: 'messages', element: <Messages side="brand" />, handle: FILL },
          { path: 'messages/:id', element: <Messages side="brand" />, handle: FILL },
          { path: 'hire-posts', element: <HirePosts /> },
          { path: 'hire-posts/new', element: <PostHire /> },
          { path: 'hire-posts/:id', element: <HirePostManage /> },
          { path: 'billing', element: <Billing role="brand" /> },
        ]),
      }, {
        element: <SiteLayout />,
        children: page([
          { path: '/checkout/:packageId', element: <Checkout /> },
        ]),
      }],
    },
    {
      element: <RequireAuth role="admin" />,
      children: [{
        path: '/admin',
        element: <DashboardLayout role="admin" />,
        children: page([
          { index: true, element: <AdminDashboard /> },
          { path: 'creators', element: <Approvals /> },
          { path: 'orders', element: <OrdersList side="admin" /> },
          { path: 'orders/:id', element: <OrderDetail side="admin" /> },
          { path: 'payouts', element: <AdminPayouts /> },
          { path: 'settings', element: <AdminSettings /> },
          { path: 'hire-posts', element: <AdminHirePosts /> },
          { path: 'flagged', element: <AdminFlagged /> },
        ]),
      }],
    },
  ],
}]);

export default function App() {
  return <RouterProvider router={router} />;
}
