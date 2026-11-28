import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Events from "./pages/Events";
import EventDetail from "./pages/EventDetail";
import MyRegistrations from "./pages/MyRegistrations";
import Bookmarks from "./pages/Bookmarks";
import About from "./pages/About";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/admin/Dashboard";
import AdminEvents from "./pages/admin/Events";
import AdminUsers from "./pages/admin/Users";
import AdminRegistrations from "./pages/admin/Registrations";
import AdminSettings from "./pages/admin/Settings";
import AdminCheckIn from "./pages/admin/CheckIn";
import AdminCoupons from "./pages/admin/Coupons";
import AdminQuestions from "./pages/admin/Questions";
import SupplierDashboard from "./pages/supplier/Dashboard";
import SupplierProperties from "./pages/supplier/Properties";
import SupplierBulkUpload from "./pages/supplier/BulkUpload";
import SupplierBookings from "./pages/supplier/Bookings";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/:id" element={<EventDetail />} />
            <Route path="/my-registrations" element={<MyRegistrations />} />
            <Route path="/bookmarks" element={<Bookmarks />} />
            <Route path="/about" element={<About />} />
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/events" element={<AdminEvents />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/registrations" element={<AdminRegistrations />} />
            <Route path="/admin/check-in" element={<AdminCheckIn />} />
            <Route path="/admin/coupons" element={<AdminCoupons />} />
            <Route path="/admin/questions" element={<AdminQuestions />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            {/* Supplier Routes */}
            <Route path="/supplier" element={<SupplierDashboard />} />
            <Route path="/supplier/properties" element={<SupplierProperties />} />
            <Route path="/supplier/bulk-upload" element={<SupplierBulkUpload />} />
            <Route path="/supplier/bookings" element={<SupplierBookings />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
