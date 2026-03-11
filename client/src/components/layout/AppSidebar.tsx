import { Link, useLocation } from "wouter";
import { CalendarCheck, Home, GraduationCap } from "lucide-react";
import { cn } from "@/components/ui/core";

interface AppSidebarProps {
  onLinkClick?: () => void;
}

export function AppSidebar({ onLinkClick }: AppSidebarProps) {
  const [location] = useLocation();

  const links = [
    { href: "/", label: "Дневник (Класове)", icon: Home },
    { href: "/tests", label: "Тестове", icon: CalendarCheck },
  ];

  return (
    <aside className="w-72 bg-white border-r border-slate-200 h-screen sticky top-0 flex flex-col shadow-sm z-10">
      <div className="p-6 flex items-center gap-3 border-b border-slate-100">
        <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center text-primary">
          <GraduationCap className="w-6 h-6" />
        </div>
        <div>
          <h1 className="font-bold text-lg text-slate-900 leading-tight">Е-Дневник</h1>
          <p className="text-xs text-slate-500 font-medium">НЕИСПУО Система</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {links.map((link) => {
          const isActive = location === link.href || (link.href !== '/' && location.startsWith(link.href));
          return (
            <Link key={link.href} href={link.href} onClick={onLinkClick} className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium text-sm group",
              isActive
                ? "bg-primary text-white shadow-md shadow-primary/25"
                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
            )}>
              <link.icon className={cn("w-5 h-5 transition-transform duration-200 group-hover:scale-110", isActive ? "text-white" : "text-slate-400 group-hover:text-primary")} />
              {link.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100 bg-slate-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-primary to-blue-400 flex items-center justify-center text-white font-bold shadow-sm">
            У
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Учителски Акаунт</p>
            <p className="text-xs text-slate-500">Система активна</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
