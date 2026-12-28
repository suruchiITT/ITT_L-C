export const Logo = ({ className = '' }: { className?: string }) => (
  <span className={`inline-flex items-center gap-2.5 font-display text-2xl leading-none ${className}`}>
    <img src="/favicon.svg" alt="" className="size-8" />
    EventCraft
  </span>
);
