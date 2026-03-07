import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { UserCircle2 } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  const style = {
    "--sidebar-width": "18rem",
    "--sidebar-width-icon": "4rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex min-h-screen w-full bg-background/50">
        <AppSidebar />
        <div className="flex flex-col flex-1 w-full overflow-hidden">
          <header className="h-16 flex items-center justify-between px-6 bg-card border-b shadow-sm z-10 shrink-0">
            <div className="flex items-center gap-4">
              <SidebarTrigger className="text-muted-foreground hover:text-foreground transition-colors" />
              <div className="h-4 w-[1px] bg-border hidden md:block"></div>
              <h2 className="text-sm font-medium text-muted-foreground hidden md:block">
                Учебна 2023/2024 Година
              </h2>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-3 bg-secondary/50 py-1.5 px-3 rounded-full border border-border/50">
                <UserCircle2 className="h-5 w-5 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">Иван Иванов (Учител)</span>
              </div>
            </div>
          </header>
          
          <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
            <div className="mx-auto max-w-7xl">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
