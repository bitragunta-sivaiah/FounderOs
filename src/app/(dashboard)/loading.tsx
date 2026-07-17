import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl grid grid-cols-2 gap-4 lg:grid-cols-4">
      {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-32" />)}
    </div>
  );
}
