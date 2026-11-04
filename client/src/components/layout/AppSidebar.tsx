import { useState } from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Calendar, Users, BookOpen, ChevronDown, ChevronRight, GraduationCap, ArrowUp, Database } from "lucide-react";
import { cn } from "@/components/ui/core";
import { useClasses } from "@/hooks/use-classes";

interface AppSidebarProps {
  onLinkClick?: () => void;
}

export function AppSidebar({ onLinkClick }: AppSidebarProps) {
  const [location] = useLocation();
  const { data: classes } = useClasses();
  const [diariesOpen, setDiariesOpen] = useState(true);

  const isClassActive = (classId: number) => location === `/classes/${classId}`;
  const isDiarySection = location.startsWith("/classes/");

  return (
    <nav className="py-1 select-none">
      <SidebarItem
        href="/"
        icon={LayoutDashboard}
        label="Инф. табло"
        active={location === "/"}
        onLinkClick={onLinkClick}
      />
      <SidebarItem
        href="/schedule"
        icon={Calendar}
        label="Моето разписание"
        active={location === "/schedule"}
        onLinkClick={onLinkClick}
      />
      <SidebarItem
        href="/promote-classes"
        icon={ArrowUp}
        label="Повиши клас"
        active={location === "/promote-classes"}
        onLinkClick={onLinkClick}
      />
      <SidebarItem
        href="/repair-subject-data"
        icon={Database}
        label="Възстанови данни"
        active={location === "/repair-subject-data"}
        onLinkClick={onLinkClick}
      />
      <SidebarItem
        href="/my-classes"
        icon={Users}
        label="Моите часове"
        active={location === "/my-classes"}
        onLinkClick={onLinkClick}
      />

      {/* Дневници expandable */}
      <button
        onClick={() => setDiariesOpen(!diariesOpen)}
        className={cn(
          "w-full flex items-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors border-l-2",
          isDiarySection
            ? "text-[#1a3a6a] bg-blue-50 border-[#1a3a6a]"
            : "text-gray-700 hover:bg-gray-50 border-transparent"
        )}
        data-testid="button-diaries-toggle"
      >
        <BookOpen
          className={cn(
            "w-4 h-4 shrink-0",
            isDiarySection ? "text-[#1a3a6a]" : "text-gray-400"
          )}
        />
        <span className="flex-1 text-left">Дневници</span>
        {diariesOpen ? (
          <ChevronDown className="w-3 h-3 text-gray-400" />
        ) : (
          <ChevronRight className="w-3 h-3 text-gray-400" />
        )}
      </button>

      {diariesOpen && (
        <div>
          {classes && classes.length > 0 ? (
            classes.map((cls) => (
              <Link
                key={cls.id}
                href={`/classes/${cls.id}`}
                onClick={onLinkClick}
                data-testid={`link-class-${cls.id}`}
                className={cn(
                  "flex items-center gap-2 pl-7 pr-3 py-2 text-sm transition-colors border-l-2 ml-0",
                  isClassActive(cls.id)
                    ? "text-[#1a3a6a] bg-blue-50 font-semibold border-[#1a3a6a]"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900 border-transparent"
                )}
              >
                <GraduationCap className="w-3 h-3 shrink-0 text-gray-400" />
                <span className="truncate">{cls.name}</span>
              </Link>
            ))
          ) : (
            <p className="pl-7 pr-3 py-2 text-xs text-gray-400 italic">Няма класове</p>
          )}
        </div>
      )}
    </nav>
  );
}

function SidebarItem({
  href,
  icon: Icon,
  label,
  active,
  onLinkClick,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  onLinkClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onLinkClick}
      className={cn(
        "flex items-center gap-2 px-3 py-2.5 text-sm font-medium transition-colors border-l-2",
        active
          ? "text-[#1a3a6a] bg-blue-50 border-[#1a3a6a]"
          : "text-gray-700 hover:bg-gray-50 border-transparent"
      )}
    >
      <Icon
        className={cn(
          "w-4 h-4 shrink-0",
          active ? "text-[#1a3a6a]" : "text-gray-400"
        )}
      />
      <span>{label}</span>
    </Link>
  );
}
