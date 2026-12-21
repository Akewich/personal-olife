import {Skeleton} from '@/components/ui/skeleton';
export default function Loading(){
  return <div role="status" aria-label="กำลังโหลด" className="grid gap-5">
    <Skeleton className="h-10 w-48"/><Skeleton className="h-12"/><Skeleton className="h-12"/>
  </div>;
}
