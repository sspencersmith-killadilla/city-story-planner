export function CommonWireLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <img src="/commonwire-logo.svg" alt="" width={24} height={24} className="size-6 shrink-0" />
      <span className="font-heading font-bold text-foreground">CommonWire</span>
    </span>
  );
}
