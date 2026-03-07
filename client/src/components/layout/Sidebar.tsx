import { Link, useLocation } from "wouter";
import { BookOpen, Users, Calendar, GraduationCap, FileText, Home } from "lucide-react";
import { cn } from "../../lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Класове", icon: Home },
  { href: "/tests", label: "Тестове", icon: FileText },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-slate-300 hidden md:flex flex-col shadow-2xl">
      <div className="flex items-center gap-3 h-16 px-6 bg-slate-950 border-b border-slate-800">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary text-white shadow-lg shadow-primary/20">
          <GraduationCap className="h-5 w-5" />
        </div>
        <span className="text-lg font-bold text-white font-display tracking-wide">НЕИСПУО</span>
      </div>

      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-4 px-2">Главно меню</div>
        
        {NAV_ITEMS.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link key={item.href} href={item.href} className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group",
              isActive 
                ? "bg-primary text-white shadow-md shadow-primary/20" 
                : "hover:bg-slate-800 hover:text-white"
            )}>
              <item.icon className={cn(
                "h-5 w-5 transition-colors", 
                isActive ? "text-white" : "text-slate-400 group-hover:text-primary"
              )} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 px-3 py-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
          <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-primary to-blue-400 flex items-center justify-center text-white font-bold shadow-inner">
            У
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-white">Учителски Акаунт</span>
            <span className="text-xs text-slate-400">Система</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
