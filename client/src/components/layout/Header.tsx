import { Bell, Search, Menu } from "lucide-react";

export function Header() {
  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between bg-white/80 backdrop-blur-md px-4 sm:px-6 shadow-sm border-b border-slate-200/60 md:pl-70">
      <div className="flex items-center gap-4">
        <button className="md:hidden p-2 text-slate-500 hover:bg-slate-100 rounded-lg">
          <Menu className="h-5 w-5" />
        </button>
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Търсене на ученик..." 
            className="h-9 w-64 rounded-full bg-slate-100 pl-9 pr-4 text-sm outline-none focus:ring-2 focus:ring-primary/50 transition-all focus:bg-white focus:w-72"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="relative p-2 text-slate-500 hover:bg-slate-100 rounded-full transition-colors">
          <Bell className="h-5 w-5" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-destructive border-2 border-white"></span>
        </button>
      </div>
    </header>
  );
}
