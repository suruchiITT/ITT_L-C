import { LinkButton } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Feedback';

const NotFoundPage = () => (
  <div className="mx-auto max-w-lg px-4 py-20">
    <EmptyState title="This page does not exist" action={<LinkButton to="/dashboard">Go to the dashboard</LinkButton>}>The address may be wrong, or the page was removed.</EmptyState>
  </div>
);

export default NotFoundPage;
