import { useState } from "react";
import { AppSidebar } from "./AppSidebar";
import { AnimatePresence, motion } from "framer-motion";
import { HelpCircle, Menu, BookOpen } from "lucide-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const year = new Date().getFullYear();

  return (
    <div className="min-h-screen bg-[#f0f2f5]">
      {/* НЕИСПУО Top Navbar */}
      <header className="fixed top-0 left-0 right-0 h-14 bg-[#1a3a6a] flex items-center justify-between px-4 z-50 shadow-md">
        <div className="flex items-center gap-2">
          <button
            className="md:hidden text-white mr-1 p-1 hover:bg-white/10 rounded"
            onClick={() => setMobileOpen(true)}
            data-testid="button-mobile-menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="w-7 h-7 bg-white/15 rounded flex items-center justify-center">
            <BookOpen className="w-4 h-4 text-white" />
          </div>
          <span className="text-white font-bold text-lg tracking-wide">НЕИСПУО</span>
          <span className="text-white/55 text-sm ml-1 hidden sm:inline">{year}</span>
        </div>

        <div className="hidden md:flex items-center gap-2 text-white/85 text-sm font-medium">
          <span>🏛</span>
          <span>СУ „Константин Петканов"</span>
        </div>

        <div className="flex items-center gap-3">
          <button className="text-white/65 hover:text-white transition-colors" title="Помощ">
            <HelpCircle className="w-5 h-5" />
          </button>
          <div className="w-8 h-8 rounded-full bg-white/20 border border-white/30 flex items-center justify-center text-white text-xs font-bold cursor-pointer hover:bg-white/30 transition-colors">
            У
          </div>
        </div>
      </header>

      <div className="flex pt-14 min-h-screen">
        {/* Desktop sidebar */}
        <aside className="hidden md:block fixed left-0 top-14 bottom-0 w-48 bg-white border-r border-gray-200 overflow-y-auto z-40">
          <AppSidebar />
        </aside>

        {/* Mobile overlay */}
        <AnimatePresence>
          {mobileOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setMobileOpen(false)}
                className="md:hidden fixed inset-0 bg-black/40 z-40 top-14"
              />
              <motion.aside
                initial={{ x: -192 }}
                animate={{ x: 0 }}
                exit={{ x: -192 }}
                transition={{ type: "tween", duration: 0.2 }}
                className="md:hidden fixed left-0 top-14 bottom-0 w-48 bg-white border-r border-gray-200 overflow-y-auto z-50"
              >
                <AppSidebar onLinkClick={() => setMobileOpen(false)} />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <main className="flex-1 md:ml-48 min-h-[calc(100vh-56px)] overflow-y-auto">
          <div className="p-4 md:p-6 max-w-6xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
