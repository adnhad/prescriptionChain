import { createBrowserRouter } from "react-router";
import { Login } from "./pages/Login";
import { DoctorDashboard } from "./pages/doctor/Dashboard";
import { CreatePrescription } from "./pages/doctor/CreatePrescription";
import { PrescriptionConfirmation } from "./pages/doctor/PrescriptionConfirmation";
import { PharmacistDashboard } from "./pages/pharmacist/Dashboard";
import { VerifyPrescription } from "./pages/pharmacist/VerifyPrescription";
import { PatientLogin } from "./pages/patient/PatientLogin";
import { PatientDashboard } from "./pages/patient/Dashboard";
import { PrescriptionDetail } from "./pages/patient/PrescriptionDetail";
import { AdminLogin } from "./pages/admin/AdminLogin";
import { AdminDashboard } from "./pages/admin/Dashboard";
import { AuditLogs } from "./pages/admin/AuditLogs";
import { History } from "./pages/History";
import { Profile } from "./pages/Profile";
import { Layout } from "./components/Layout";
import { AdminLayout } from "./components/AdminLayout";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Login,
  },
  {
    path: "/patient/login",
    Component: PatientLogin,
  },
  {
    path: "/admin/login",
    Component: AdminLogin,
  },
  {
    path: "/doctor",
    Component: Layout,
    children: [
      { index: true, Component: DoctorDashboard },
      { path: "new-prescription", Component: CreatePrescription },
      { path: "prescription/:id", Component: PrescriptionConfirmation },
      { path: "history", Component: History },
      { path: "profile", Component: Profile },
    ],
  },
  {
    path: "/pharmacist",
    Component: Layout,
    children: [
      { index: true, Component: PharmacistDashboard },
      { path: "verify", Component: VerifyPrescription },
      { path: "history", Component: History },
      { path: "profile", Component: Profile },
    ],
  },
  {
    path: "/patient",
    Component: Layout,
    children: [
      { index: true, Component: PatientDashboard },
      { path: "prescription/:id", Component: PrescriptionDetail },
      { path: "prescriptions", Component: PatientDashboard },
      { path: "profile", Component: Profile },
    ],
  },
  {
    path: "/admin",
    Component: AdminLayout,
    children: [
      { index: true, Component: AdminDashboard },
      { path: "audit-logs", Component: AuditLogs },
    ],
  },
]);