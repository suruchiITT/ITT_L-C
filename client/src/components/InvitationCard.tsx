/** The invitation as guests see it. Used by the planner's preview and by the guest page. */
export const InvitationCard = ({ heading, message, accentColor = '#a8124f' }: { heading: string; message: string; accentColor?: string }) => (
  <article className="overflow-hidden rounded-xl border border-line bg-panel text-center">
    <div style={{ backgroundColor: accentColor }}>
      <div className="toran" aria-hidden />
      <h2 className="px-8 pt-8 pb-10 font-display text-3xl leading-tight text-balance text-white">{heading}</h2>
    </div>
    <p className="px-6 py-8 text-lg leading-relaxed whitespace-pre-line sm:px-10">{message}</p>
  </article>
);
