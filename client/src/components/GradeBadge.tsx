import { cn } from "../lib/utils";

export function GradeBadge({ value }: { value: number }) {
  let colorClass = "bg-slate-100 text-slate-700 border-slate-200";
  let label = "Неизв.";

  if (value >= 5.5) {
    colorClass = "bg-green-100 text-green-800 border-green-200";
    label = "Отличен";
  } else if (value >= 4.5) {
    colorClass = "bg-blue-100 text-blue-800 border-blue-200";
    label = "Мн. добър";
  } else if (value >= 3.5) {
    colorClass = "bg-yellow-100 text-yellow-800 border-yellow-300";
    label = "Добър";
  } else if (value >= 2.5) {
    colorClass = "bg-orange-100 text-orange-800 border-orange-200";
    label = "Среден";
  } else if (value >= 2) {
    colorClass = "bg-red-100 text-red-800 border-red-200";
    label = "Слаб";
  }

  return (
    <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border shadow-sm", colorClass)}>
      {value.toFixed(2)}
      <span className="font-medium opacity-80 uppercase tracking-wider text-[10px] ml-1">{label}</span>
    </span>
  );
}
