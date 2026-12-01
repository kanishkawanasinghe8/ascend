/** Shown instantly while a screen's data arrives, shaped like the cards it replaces. */
export default function Loading() {
  const block = "animate-pulse rounded-card border border-white/8 bg-white/[0.04] motion-reduce:animate-none";
  return (
    <div role="status" aria-label="Loading">
      <div className="mb-5 h-9 w-48 animate-pulse rounded-full bg-white/[0.06] motion-reduce:animate-none" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className={`${block} col-span-2 h-64 lg:row-span-2 lg:h-auto`} />
        <div className={`${block} h-36`} />
        <div className={`${block} h-36`} />
        <div className={`${block} h-36`} />
        <div className={`${block} h-36`} />
        <div className={`${block} col-span-2 h-44`} />
        <div className={`${block} col-span-2 h-44`} />
      </div>
    </div>
  );
}
