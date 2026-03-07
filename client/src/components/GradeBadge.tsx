import { Badge } from "@/components/ui/badge";

export function GradeBadge({ value }: { value: number }) {
  let colorClass = "bg-slate-100 text-slate-700 hover:bg-slate-200 border-slate-200";
  
  if (value === 6) colorClass = "bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border-emerald-200";
  if (value === 5) colorClass = "bg-blue-100 text-blue-800 hover:bg-blue-200 border-blue-200";
  if (value === 4) colorClass = "bg-amber-100 text-amber-800 hover:bg-amber-200 border-amber-200";
  if (value === 3) colorClass = "bg-orange-100 text-orange-800 hover:bg-orange-200 border-orange-200";
  if (value === 2) colorClass = "bg-red-100 text-red-800 hover:bg-red-200 border-red-200";

  return (
    <Badge variant="outline" className={`font-bold text-sm px-2.5 py-0.5 shadow-sm ${colorClass}`}>
      {value.toFixed(2)}
    </Badge>
  );
}
