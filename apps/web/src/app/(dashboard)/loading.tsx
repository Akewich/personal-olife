import { Skeleton } from '@/components/ui/skeleton';
export default function Loading() {
  return (
    <div role="status" className="grid gap-6">
      <span className="sr-only">กำลังโหลดข้อมูล…</span>
      <Skeleton className="h-11 w-48" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-32 rounded-2xl first:col-span-2 sm:first:col-span-1" />
        ))}
      </div>
      <Skeleton className="h-11" />
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-16" />
      ))}
    </div>
  );
}
