import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { useAuth, homeFor } from './auth/AuthProvider';
import { RequireAuth, GuestOnly } from './auth/guards';
import SiteLayout from './components/SiteLayout';
import DashboardLayout from './components/DashboardLayout';
import Home from './pages/Home';
import Browse from './pages/Browse';
import CreatorProfile from './pages/CreatorProfile';
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import ForgotPassword from './pages/auth/ForgotPassword';
import VerifyEmail from './pages/auth/VerifyEmail';
import Welcome from './pages/auth/Welcome';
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
import { NotFound } from './pages/Static';
import { PageSpinner } from './components/ui';
import { Terms, Privacy, RefundPolicy } from './pages/Legal';

function AccountRedirect() {
  const { account } = useAuth();
  return <Navigate to={homeFor(account)} replace />;
}

const router = createBrowserRouter([
  {
    element: <SiteLayout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/creators', element: <Browse /> },
      { path: '/c/:slug', element: <CreatorProfile /> },
      { path: '/terms', element: <Terms /> },
      { path: '/privacy', element: <Privacy /> },
      { path: '/refund-policy', element: <RefundPolicy /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    element: <GuestOnly />,
    children: [
      { path: '/login', element: <Login /> },
      { path: '/signup', element: <Signup /> },
      { path: '/forgot-password', element: <ForgotPassword /> },
    ],
  },
  { path: '/verify-email', element: <VerifyEmail /> },
  {
    element: <RequireAuth allowNoRole />,
    children: [
      { path: '/welcome', element: <Welcome /> },
      { path: '/account', element: <AccountRedirect /> },
    ],
  },
  {
    element: <RequireAuth role="creator" />,
    children: [{
      path: '/creator',
      element: <DashboardLayout role="creator" />,
      children: [
        { index: true, element: <CreatorOverview /> },
        { path: 'profile', element: <EditProfile /> },
        { path: 'portfolio', element: <Portfolio /> },
        { path: 'packages', element: <Packages /> },
        { path: 'payout', element: <Payout /> },
        { path: 'earnings', element: <Earnings /> },
        { path: 'orders', element: <OrdersList side="creator" /> },
        { path: 'orders/:id', element: <OrderDetail side="creator" /> },
        { path: 'messages', element: <Messages side="creator" /> },
        { path: 'messages/:id', element: <Messages side="creator" /> },
      ],
    }],
  },
  {
    element: <RequireAuth role="brand" />,
    children: [{
      path: '/brand',
      element: <DashboardLayout role="brand" />,
      children: [
        { index: true, element: <BrandHome /> },
        { path: 'profile', element: <CompanyProfile /> },
        { path: 'orders', element: <OrdersList side="brand" /> },
        { path: 'orders/:id', element: <OrderDetail side="brand" /> },
        { path: 'messages', element: <Messages side="brand" /> },
        { path: 'messages/:id', element: <Messages side="brand" /> },
      ],
    }, {
      element: <SiteLayout />,
      children: [
        { path: '/checkout/:packageId', element: <Checkout /> },
        { path: '/pay/test/:paymentId', element: <TestPayment /> },
      ],
    }],
  },
  {
    element: <RequireAuth role="admin" />,
    children: [{
      path: '/admin',
      element: <DashboardLayout role="admin" />,
      children: [
        { index: true, element: <AdminDashboard /> },
        { path: 'creators', element: <Approvals /> },
        { path: 'orders', element: <OrdersList side="admin" /> },
        { path: 'orders/:id', element: <OrderDetail side="admin" /> },
        { path: 'payouts', element: <AdminPayouts /> },
        { path: 'settings', element: <AdminSettings /> },
      ],
    }],
  },
]);

export default function App() {
  return (
    <Suspense fallback={<PageSpinner />}>
      <RouterProvider router={router} />
    </Suspense>
  );
}
