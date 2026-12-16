import { Route, Routes } from 'react-router';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import AdminLayout from '../layouts/AdminLayout';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';
import { USER_ROLES } from '../constants/roles';
import { ROUTES } from '../constants/routes';

import Landing from '../pages/public/Landing';
import About from '../pages/public/About';
import Login from '../pages/public/Login';
import Register from '../pages/public/Register';
import ForgotPassword from '../pages/public/ForgotPassword';
import NotFound from '../pages/public/NotFound';

import Dashboard from '../pages/dashboard/Dashboard';
import Inventory from '../pages/inventory/Inventory';
import AddPart from '../pages/inventory/AddPart';
import EditPart from '../pages/inventory/EditPart';
import UploadInventory from '../pages/inventory/UploadInventory';
import Discover from '../pages/discovery/Discover';
import PartDetailsPage from '../pages/discovery/PartDetailsPage';
import SupplierMapPage from '../pages/discovery/SupplierMapPage';
import Requests from '../pages/requests/Requests';
import CreateRequest from '../pages/requests/CreateRequest';
import RequestDetails from '../pages/requests/RequestDetails';
import Notifications from '../pages/account/Notifications';
import Profile from '../pages/account/Profile';

import AdminDashboard from '../pages/admin/AdminDashboard';
import AdminOrganizations from '../pages/admin/AdminOrganizations';
import AdminInventory from '../pages/admin/AdminInventory';
import AdminRequests from '../pages/admin/AdminRequests';
import AdminReports from '../pages/admin/AdminReports';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.HOME} element={<Landing />} />
        <Route path={ROUTES.ABOUT} element={<About />} />
        <Route path={ROUTES.LOGIN} element={<Login />} />
        <Route path={ROUTES.REGISTER} element={<Register />} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPassword />} />
      </Route>

      {/* Protected Organization Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={[USER_ROLES.ORGANIZATION]} />}>
          <Route element={<DashboardLayout />}>
            <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
            <Route path={ROUTES.INVENTORY} element={<Inventory />} />
            <Route path={ROUTES.INVENTORY_ADD} element={<AddPart />} />
            <Route path={ROUTES.INVENTORY_EDIT} element={<EditPart />} />
            <Route path={ROUTES.INVENTORY_UPLOAD} element={<UploadInventory />} />
            <Route path={ROUTES.DISCOVER} element={<Discover />} />
            <Route path={ROUTES.PART_DETAILS} element={<PartDetailsPage />} />
            <Route path={ROUTES.SUPPLIER_MAP} element={<SupplierMapPage />} />
            <Route path={ROUTES.REQUESTS} element={<Requests />} />
            <Route path={ROUTES.REQUEST_CREATE} element={<CreateRequest />} />
            <Route path={ROUTES.REQUEST_DETAILS} element={<RequestDetails />} />
            <Route path={ROUTES.NOTIFICATIONS} element={<Notifications />} />
            <Route path={ROUTES.PROFILE} element={<Profile />} />
          </Route>
        </Route>

        {/* Admin-Only Routes */}
        <Route element={<RoleRoute allowedRoles={[USER_ROLES.ADMIN]} />}>
          <Route element={<AdminLayout />}>
            <Route path={ROUTES.ADMIN_DASHBOARD} element={<AdminDashboard />} />
            <Route path={ROUTES.ADMIN_ORGANIZATIONS} element={<AdminOrganizations />} />
            <Route path={ROUTES.ADMIN_INVENTORY} element={<AdminInventory />} />
            <Route path={ROUTES.ADMIN_REQUESTS} element={<AdminRequests />} />
            <Route path={ROUTES.ADMIN_REPORTS} element={<AdminReports />} />
          </Route>
        </Route>
      </Route>

      {/* 404 Catch-all */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
