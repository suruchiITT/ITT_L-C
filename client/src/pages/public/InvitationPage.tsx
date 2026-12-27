import { useParams } from 'react-router-dom';
import { useGetGuestPortalQuery } from '@/api/invitationApi';
import type { GuestPortal } from '@/api/types';
import { InvitationCard } from '@/components/InvitationCard';
import { InviteLayout } from '@/components/layout/PublicLayout';
import { PublicScheduleList } from '@/components/PublicScheduleList';
import { QueryView } from '@/components/ui/Feedback';
import { Panel } from '@/components/ui/Panel';
import { formatMoment } from '@/lib/format';
import { RsvpForm } from './RsvpForm';

const InvitationContent = ({ portal, invitationToken }: { portal: GuestPortal; invitationToken: string }) => (
  <div className="space-y-6">
    <h1 className="sr-only">Invitation to {portal.event.title}</h1>
    <InvitationCard {...portal.invitation} />
    {portal.updates.length > 0 && (
      <Panel title="News from the hosts">
        <ul className="space-y-4">
          {portal.updates.map(({ id, subject, message, createdAt }) => (
            <li key={id}><p className="font-semibold">{subject}</p><p className="whitespace-pre-line">{message}</p><p className="text-sm text-muted">{formatMoment(createdAt)}</p></li>
          ))}
        </ul>
      </Panel>
    )}
    <Panel title="Will you join us?"><RsvpForm portal={portal} invitationToken={invitationToken} /></Panel>
    {portal.tableName && <Panel title="Your table"><p className="font-display text-2xl">{portal.tableName}</p></Panel>}
    {portal.schedule.length > 0 && <Panel title="Programme"><PublicScheduleList items={portal.schedule} fallbackVenue={portal.event.venue} /></Panel>}
  </div>
);

const InvitationPage = () => {
  const { invitationToken = '' } = useParams();
  return (
    <InviteLayout>
      <QueryView query={useGetGuestPortalQuery(invitationToken)}>{(portal) => <InvitationContent portal={portal} invitationToken={invitationToken} />}</QueryView>
    </InviteLayout>
  );
};

export default InvitationPage;
