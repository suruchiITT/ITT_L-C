import { useNavigate } from 'react-router-dom';
import { useListNotificationsQuery, useMarkAllNotificationsReadMutation, useMarkNotificationReadMutation } from '@/api/messageApi';
import type { AppNotification } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/ui/Panel';
import { useAction } from '@/hooks/useAction';
import { cn } from '@/lib/cn';
import { formatMoment } from '@/lib/format';

const NotificationItem = ({ id, title, message, link, read, createdAt }: AppNotification) => {
  const [markNotificationRead] = useMarkNotificationReadMutation();
  const navigate = useNavigate();
  const open = () => {
    if (!read) void markNotificationRead(id);
    // Only pages of this app are opened, never an outside address.
    if (link?.startsWith('/') && !link.startsWith('//')) navigate(link);
  };
  return (
    <li>
      <button type="button" onClick={open} className={cn('flex w-full items-start gap-3 px-5 py-4 text-left hover:bg-rani-50', !read && 'bg-rani-50/60')}>
        <span className={cn('mt-2 size-2.5 shrink-0 rounded-full', read ? 'bg-line' : 'bg-rani-600')} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className={cn('block', !read && 'font-bold')}>{title}{!read && <span className="sr-only"> (new)</span>}</span>
          <span className="block text-muted">{message}</span>
          <span className="text-sm text-muted">{formatMoment(createdAt)}</span>
        </span>
      </button>
    </li>
  );
};

const NotificationsPage = () => {
  const notificationsQuery = useListNotificationsQuery();
  const [markAllRead] = useMarkAllNotificationsReadMutation();
  const { run, isBusy } = useAction();
  const hasUnread = (notificationsQuery.data?.unreadCount ?? 0) > 0;
  return (
    <>
      <PageHeader title="Notifications" action={hasUnread && <Button variant="secondary" isBusy={isBusy} onClick={() => void run(() => markAllRead().unwrap())}>Mark all as read</Button>} />
      <QueryView query={notificationsQuery}>
        {({ items }) =>
          items.length === 0 ? (
            <EmptyState title="Nothing new">Reminders, bookings and budget alerts appear here.</EmptyState>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel">{items.map((item) => <NotificationItem key={item.id} {...item} />)}</ul>
          )
        }
      </QueryView>
    </>
  );
};

export default NotificationsPage;
