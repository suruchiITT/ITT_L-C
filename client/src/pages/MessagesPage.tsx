import { ArrowLeft, MessageSquarePlus } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useListConversationsQuery } from '@/api/messageApi';
import type { Conversation } from '@/api/types';
import { useCurrentUser } from '@/app/store';
import { Avatar } from '@/components/Avatar';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, QueryView } from '@/components/ui/Feedback';
import { PageHeader } from '@/components/ui/Panel';
import { cn } from '@/lib/cn';
import { formatMoment } from '@/lib/format';
import { ChatWindow } from './messages/ChatWindow';
import { NewChatForm } from './messages/NewChatForm';

/** Groups have a name; a direct chat is named after the other person. */
const getChatName = ({ title, participants }: Conversation, userId?: string): string =>
  title ?? participants.filter(({ id }) => id !== userId).map(({ name }) => name).join(', ');

/** A direct chat shows the other person's picture; a group shows its initials. */
const getChatPicture = ({ type, participants }: Conversation, userId?: string): string | undefined =>
  type === 'DIRECT' ? participants.find(({ id }) => id !== userId)?.avatarUrl : undefined;

const ChatLink = ({ conversation }: { conversation: Conversation }) => {
  const user = useCurrentUser();
  const { id, event, lastMessageText, lastMessageAt, unreadCount } = conversation;
  return (
    <li>
      <NavLink to={`/messages/${id}`} className={({ isActive }) => cn('flex gap-3 px-4 py-3 hover:bg-rani-50', isActive && 'bg-rani-50')}>
        <Avatar name={getChatName(conversation, user?.id)} url={getChatPicture(conversation, user?.id)} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold">{getChatName(conversation, user?.id)}</span>
            {unreadCount > 0 && <span className="rounded-full bg-rani-600 px-2 text-sm font-bold text-white">{unreadCount}<span className="sr-only"> unread</span></span>}
          </span>
          <span className="block text-sm text-muted">{event?.title}</span>
          <span className="block truncate text-sm">{lastMessageText ?? 'No messages yet'}</span>
          <span className="text-sm text-muted">{formatMoment(lastMessageAt)}</span>
        </span>
      </NavLink>
    </li>
  );
};

const ChatPanes = ({ conversations, selectedId }: { conversations: Conversation[]; selectedId?: string }) => {
  const user = useCurrentUser();
  const selected = conversations.find(({ id }) => id === selectedId);
  return (
    <div className="grid h-[calc(100dvh-13rem)] min-h-96 overflow-hidden rounded-xl border border-line bg-panel md:grid-cols-[18rem_minmax(0,1fr)]">
      <ul className={cn('divide-y divide-line overflow-y-auto border-line md:block md:border-r', selected && 'hidden')}>
        {conversations.map((conversation) => <ChatLink key={conversation.id} conversation={conversation} />)}
      </ul>
      {selected ? (
        <section className="flex min-h-0 min-w-0 flex-col" aria-label="Chat">
          <header className="flex items-center gap-3 border-b border-line px-4 py-3">
            <Link to="/messages" aria-label="All chats" className="md:hidden"><ArrowLeft className="size-5" /></Link>
            <h2 className="min-w-0"><span className="block truncate font-bold">{getChatName(selected, user?.id)}</span><span className="block text-sm font-normal text-muted">{selected.event?.title}</span></h2>
          </header>
          <ChatWindow key={selected.id} conversationId={selected.id} isGroup={selected.type === 'GROUP'} />
        </section>
      ) : (
        <p className="hidden place-self-center text-muted md:block">Choose a chat on the left.</p>
      )}
    </div>
  );
};

const MessagesPage = () => {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const isPlanner = useCurrentUser()?.role === 'PLANNER';
  const newChatButton = isPlanner && <Button icon={<MessageSquarePlus className="size-5" />} onClick={() => setIsFormOpen(true)}>New chat</Button>;
  const openChat = (newConversationId: string) => {
    setIsFormOpen(false);
    navigate(`/messages/${newConversationId}`);
  };
  return (
    <>
      <PageHeader title="Messages" action={newChatButton} />
      <QueryView query={useListConversationsQuery()}>
        {(conversations) =>
          conversations.length > 0 ? (
            <ChatPanes conversations={conversations} selectedId={conversationId} />
          ) : (
            <EmptyState title="No chats yet" action={newChatButton}>Chats with vendors and co-planners appear here. You can also open one from a booking.</EmptyState>
          )
        }
      </QueryView>
      <Dialog title="New chat" isOpen={isFormOpen} onClose={() => setIsFormOpen(false)}>
        <NewChatForm onCreated={openChat} onClose={() => setIsFormOpen(false)} />
      </Dialog>
    </>
  );
};

export default MessagesPage;
