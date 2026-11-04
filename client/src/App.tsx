import { useState } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "./components/layout/Layout";
import LoginPage, { getSession, clearSession, type Session } from "./pages/login";
import MyGradesPage from "./pages/my-grades";

import Dashboard from "./pages/dashboard";
import ClassDetails from "./pages/classes/[id]";
import StudentProfile from "./pages/students/[id]";
import TestsPage from "./pages/tests";
import SchedulePage from "./pages/schedule";
import PromoteClassesPage from "./pages/promote-classes";
import RepairSubjectDataPage from "./pages/repair-subject-data";

function Router() {
  const [session, setSession] = useState<Session | null>(getSession);

  function logout() {
    clearSession();
    setSession(null);
  }

  // Не е влязъл
  if (!session) {
    return <LoginPage onLogin={setSession} />;
  }

  // Ученик — само четене на собствени данни
  if (session.role === "student") {
    return <MyGradesPage session={session} onLogout={logout} />;
  }

  // Учител — пълен достъп
  return (
    <Layout teacherName={session.name} onLogout={logout}>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/classes/:id" component={ClassDetails} />
        <Route path="/students/:id" component={StudentProfile} />
        <Route path="/tests" component={TestsPage} />
        <Route path="/schedule" component={SchedulePage} />
        <Route path="/promote-classes" component={PromoteClassesPage} />
        <Route path="/repair-subject-data" component={RepairSubjectDataPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
