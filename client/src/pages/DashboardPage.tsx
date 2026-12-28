import { useCurrentUser } from '@/app/store';
import { AdminDashboard } from './admin/AdminDashboard';
import { PlannerDashboard } from './PlannerDashboard';
import { VendorDashboard } from './vendor/VendorDashboard';

/** Everyone uses the same address; what they see depends on their role. */
const DashboardPage = () => {
  const user = useCurrentUser();
  if (user?.role === 'SUPER_ADMIN') return <AdminDashboard />;
  return user?.role === 'VENDOR' ? <VendorDashboard /> : <PlannerDashboard />;
};

export default DashboardPage;
