import { Paperclip, Send, X } from 'lucide-react';
import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import { useListMessagesQuery, useLoadOlderMessagesMutation, useSendMessageMutation } from '@/api/messageApi';
import type { Attachment, Message } from '@/api/types';
import { useCurrentUser } from '@/app/store';
import { Button, IconButton } from '@/components/ui/Button';
import { QueryView } from '@/components/ui/Feedback';
import { FileUpload } from '@/components/ui/FileUpload';
import { useAction } from '@/hooks/useAction';
import { cn } from '@/lib/cn';
import { formatMoment } from '@/lib/format';

const messagesPerPage = 40;

const AttachmentLink = ({ name, url }: Attachment) => (
  <a href={url} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-1 underline"><Paperclip className="size-4" aria-hidden />{name}</a>
);

const Bubble = ({ message, isOwn, showName }: { message: Message; isOwn: boolean; showName: boolean }) => (
  <li className={cn('max-w-[80%] rounded-xl px-4 py-2', isOwn ? 'ml-auto rounded-br-sm bg-rani-600 text-white' : 'mr-auto rounded-bl-sm bg-surface')}>
    {showName && <p className="text-sm font-semibold">{message.sender?.name}</p>}
    {message.content && <p className="break-words whitespace-pre-line">{message.content}</p>}
    {message.attachments.map((attachment) => <AttachmentLink key={attachment.url} {...attachment} />)}
    <p className={cn('text-right text-xs', isOwn ? 'text-white/85' : 'text-muted')}>{formatMoment(message.createdAt)}</p>
  </li>
);

const MessageList = ({ conversationId, latest, isGroup }: { conversationId: string; latest: Message[]; isGroup: boolean }) => {
  const user = useCurrentUser();
  const bottomRef = useRef<HTMLLIElement>(null);
  const [olderMessages, setOlderMessages] = useState<Message[]>([]);
  const [hasOlder, setHasOlder] = useState(latest.length >= messagesPerPage);
  const [loadOlderMessages] = useLoadOlderMessagesMutation();
  const { run, isBusy } = useAction();
  const latestIds = new Set(latest.map(({ id }) => id));
  const messages = [...olderMessages.filter(({ id }) => !latestIds.has(id)), ...latest];
  const newestId = latest.at(-1)?.id;
  useEffect(() => {
    void bottomRef.current?.scrollIntoView({ block: 'nearest' });
  }, [newestId]);
  const loadOlder = async () => {
    const page = await run(() => loadOlderMessages({ conversationId, before: messages[0].createdAt }).unwrap());
    if (!page) return;
    setOlderMessages([...page, ...olderMessages]);
    setHasOlder(page.length >= messagesPerPage);
  };
  return (
    <ol className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
      {hasOlder && <li className="text-center"><Button variant="ghost" size="small" isBusy={isBusy} onClick={() => void loadOlder()}>Show older messages</Button></li>}
      {messages.length === 0 && <li className="py-10 text-center text-muted">Say hello.</li>}
      {messages.map((message) => <Bubble key={message.id} message={message} isOwn={message.senderId === user?.id} showName={isGroup && message.senderId !== user?.id} />)}
      <li ref={bottomRef} aria-hidden />
    </ol>
  );
};

const Composer = ({ conversationId }: { conversationId: string }) => {
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [sendMessage] = useSendMessageMutation();
  const { run, isBusy } = useAction();
  const isEmpty = !content.trim() && attachments.length === 0;
  const send = async (submitEvent?: FormEvent) => {
    submitEvent?.preventDefault();
    if (isEmpty || !(await run(() => sendMessage({ conversationId, content, attachments }).unwrap()))) return;
    setContent('');
    setAttachments([]);
  };
  const sendOnEnter = (keyEvent: KeyboardEvent) => {
    if (keyEvent.key !== 'Enter' || keyEvent.shiftKey || keyEvent.nativeEvent.isComposing) return;
    keyEvent.preventDefault();
    void send();
  };
  return (
    <form className="border-t border-line p-3" onSubmit={(submitEvent) => void send(submitEvent)}>
      {attachments.length > 0 && (
        <ul className="mb-2 flex flex-wrap gap-2">
          {attachments.map(({ url, name }) => (
            <li key={url} className="flex items-center rounded-lg bg-surface pl-3 text-sm">{name}<IconButton label={`Remove ${name}`} icon={<X className="size-4" />} onClick={() => setAttachments(attachments.filter((file) => file.url !== url))} /></li>
          ))}
        </ul>
      )}
      <div className="flex items-end gap-2">
        <textarea aria-label="Message" rows={1} value={content} placeholder="Write a message" className="max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-line px-3 py-2 field-sizing-content" onChange={({ target }) => setContent(target.value)} onKeyDown={sendOnEnter} />
        {attachments.length < 5 && <FileUpload label="File" onUploaded={(file) => setAttachments([...attachments, file])} />}
        <Button type="submit" disabled={isEmpty} isBusy={isBusy} icon={<Send className="size-4" />}>Send</Button>
      </div>
    </form>
  );
};

export const ChatWindow = ({ conversationId, isGroup }: { conversationId: string; isGroup: boolean }) => (
  <>
    <QueryView query={useListMessagesQuery(conversationId, { refetchOnMountOrArgChange: true })}>
      {(messages) => <MessageList conversationId={conversationId} latest={messages} isGroup={isGroup} />}
    </QueryView>
    <Composer conversationId={conversationId} />
  </>
);
