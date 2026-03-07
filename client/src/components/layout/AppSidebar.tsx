import { Link, useLocation } from "wouter";
import { GraduationCap, Users, Calendar, Settings, Home, BookOpen, UserCircle2 } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
} from "@/components/ui/sidebar";

const mainItems = [
  { title: "Начало", url: "/", icon: Home },
  { title: "Ученици", url: "/students", icon: Users },
  { title: "Тестове", url: "/tests", icon: Calendar },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar className="border-r shadow-sm">
      <SidebarHeader className="p-4 border-b">
        <div className="flex items-center gap-3 px-2 py-1">
          <div className="bg-primary/10 p-2 rounded-xl text-primary">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <h1 className="font-display font-bold text-lg leading-tight text-foreground">
              НЕИСПУО
            </h1>
            <p className="text-xs text-muted-foreground font-medium">Електронен Дневник</p>
          </div>
        </div>
      </SidebarHeader>
      
      <SidebarContent className="px-2 py-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs tracking-wider uppercase text-muted-foreground font-semibold mb-2">
            Главно Меню
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-2">
              {mainItems.map((item) => {
                const isActive = location === item.url || (item.url !== "/" && location.startsWith(item.url));
                
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton 
                      asChild 
                      isActive={isActive}
                      className={`
                        rounded-xl transition-all duration-200 py-3
                        ${isActive 
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:bg-primary/90 hover:text-primary-foreground" 
                          : "text-foreground hover:bg-secondary hover:text-foreground"
                        }
                      `}
                    >
                      <Link href={item.url} className="flex items-center gap-3 font-medium">
                        <item.icon className={`h-5 w-5 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
