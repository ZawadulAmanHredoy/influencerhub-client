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
import CreatorOverview from './pages/creator/Overview';
import EditProfile from './pages/creator/EditProfile';
import Portfolio from './pages/creator/Portfolio';
import Packages from './pages/creator/Packages';
import Payout from './pages/creator/Payout';
import BrandHome from './pages/brand/BrandHome';
import CompanyProfile from './pages/brand/CompanyProfile';
import Approvals from './pages/admin/Approvals';
import AdminDashboard from './pages/admin/Dashboard';
import AdminPayouts from './pages/admin/Payouts';
import AdminSettings from './pages/admin/Settings';
import Earnings from './pages/creator/Earnings';
import Checkout from './pages/orders/Checkout';
import TestPayment from './pages/orders/TestPayment';
import OrdersList from './pages/orders/OrdersList';
import OrderDetail from './pages/orders/OrderDetail';
import Messages from './pages/messages/Messages';
import { NotFound, Placeholder } from './pages/Static';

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
      { path: '/terms', element: <Placeholder title="Terms of service" /> },
      { path: '/privacy', element: <Placeholder title="Privacy policy" /> },
      { path: '/refund-policy', element: <Placeholder title="Refund policy" /> },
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
  return <RouterProvider router={router} />;
}
