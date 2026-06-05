import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "./components/layout/Layout";

// Import pages
import Dashboard from "./pages/dashboard";
import ClassDetails from "./pages/classes/[id]";
import StudentProfile from "./pages/students/[id]";
import TestsPage from "./pages/tests";
import SchedulePage from "./pages/schedule";

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard}/>
        <Route path="/classes/:id" component={ClassDetails}/>
        <Route path="/students/:id" component={StudentProfile}/>
        <Route path="/tests" component={TestsPage}/>
        <Route path="/schedule" component={SchedulePage}/>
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
