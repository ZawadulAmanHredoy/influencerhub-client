import { Link } from 'react-router';
import { useAuth } from '../../auth/AuthProvider';
import { Alert } from '../../components/ui';

export default function BrandHome() {
  const { brandProfile: b, account } = useAuth();
  const incomplete = !b?.companyName;
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Welcome{account?.name ? `, ${account.name.split(' ')[0]}` : ''}</h1>
      {incomplete && <Alert kind="info">Add your company details so creators know who they are working with. <Link to="/brand/profile" className="font-semibold underline">Complete your profile</Link></Alert>}
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-lg font-bold">Find creators</h2>
          <p className="text-muted">Filter by platform, category, price, followers and location.</p>
        </div>
        <Link to="/creators" className="btn-primary">Browse creators</Link>
      </div>
      <p className="text-sm text-muted">Orders, messages and payments open in the next release.</p>
    </div>
  );
}
