import { lazy, Suspense } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import CaseStudies from "./pages/CaseStudies.tsx";
import Newsletter from "./pages/Newsletter.tsx";
import FreeAudit from "./pages/FreeAudit.tsx";
import Pricing from "./pages/Pricing.tsx";
import SeoPackagesPrint from "./pages/SeoPackagesPrint.tsx";
import LocalSeoDashboard from "./pages/LocalSeoDashboard.tsx";
import About from "./pages/About.tsx";
import PortalLogin from "./pages/portal/PortalLogin.tsx";
import PortalDashboard from "./pages/portal/PortalDashboard.tsx";
import Contact from "./pages/Contact.tsx";
import Explainer from "./pages/Explainer.tsx";
import RileyAlertFlorida from "./pages/RileyAlertFlorida.tsx";
import NotFound from "./pages/NotFound.tsx";

const MonthlyPortal = lazy(() => import("./monthly/MonthlyPortal"));
const MonthlyCallback = lazy(() => import("./monthly/MonthlyCallback"));
const BluePipeOS = lazy(() => import("./os/BluePipeOS"));

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/case-studies" element={<CaseStudies />} />
          <Route path="/newsletter" element={<Newsletter />} />
          <Route path="/free-audit" element={<FreeAudit />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/seo-packages-print" element={<SeoPackagesPrint />} />
          <Route path="/reports/caseyville-il" element={<LocalSeoDashboard />} />
          <Route path="/local-seo-dashboard" element={<LocalSeoDashboard />} />
          <Route path="/about" element={<About />} />
          <Route path="/os" element={<Suspense fallback={null}><BluePipeOS /></Suspense>} />
          <Route path="/portal/monthly" element={<Suspense fallback={null}><MonthlyPortal /></Suspense>} />
          <Route path="/portal/callback" element={<Suspense fallback={null}><MonthlyCallback /></Suspense>} />
          <Route path="/portal" element={<PortalLogin />} />
          <Route path="/portal/dashboard" element={<PortalDashboard />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/explainer" element={<Explainer />} />
          <Route path="/riley-alert-florida" element={<RileyAlertFlorida />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
