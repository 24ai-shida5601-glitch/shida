import {
  LayoutDashboard,
  CalendarPlus,
  CalendarCheck,
  FileText,
  ClipboardList,
  Users,
  Bot,
  Activity,
  Clock,
  Bell,
  Receipt,
  UserCircle,
  Stethoscope,
  UserCheck,
  ListOrdered,
  BarChart3,
  Settings,
  Building2,
} from "lucide-react";
import { NavItem } from "./DashboardShell";

export const patientNav: NavItem[] = [
  { label: "Dashboard", href: "/patient/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Book Appointment", href: "/patient/book-appointment", icon: <CalendarPlus className="h-4 w-4" /> },
  { label: "My Appointments", href: "/patient/my-appointments", icon: <CalendarCheck className="h-4 w-4" /> },
  { label: "AI Assistant", href: "/patient/ai-assistant", icon: <Bot className="h-4 w-4" /> },
  { label: "Symptom Triage", href: "/patient/symptom-triage", icon: <Activity className="h-4 w-4" /> },
  { label: "Waiting Time", href: "/patient/waiting-time", icon: <Clock className="h-4 w-4" /> },
  { label: "Medical History", href: "/patient/medical-history", icon: <FileText className="h-4 w-4" /> },
  { label: "Visit Summaries", href: "/patient/visit-summaries", icon: <ClipboardList className="h-4 w-4" /> },
  { label: "Family", href: "/patient/family", icon: <Users className="h-4 w-4" /> },
  { label: "Reminders", href: "/patient/reminders", icon: <Bell className="h-4 w-4" /> },
  { label: "Bill Explainer", href: "/patient/bill-explainer", icon: <Receipt className="h-4 w-4" /> },
  { label: "Profile", href: "/patient/profile", icon: <UserCircle className="h-4 w-4" /> },
];

export const doctorNav: NavItem[] = [
  { label: "Dashboard", href: "/doctor/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Appointments", href: "/doctor/appointments", icon: <CalendarCheck className="h-4 w-4" /> },
  { label: "Patients", href: "/doctor/patients", icon: <Users className="h-4 w-4" /> },
  { label: "Availability", href: "/doctor/availability", icon: <Clock className="h-4 w-4" /> },
  { label: "Consultation", href: "/doctor/consultation", icon: <Stethoscope className="h-4 w-4" /> },
  { label: "Prescriptions", href: "/doctor/prescriptions", icon: <FileText className="h-4 w-4" /> },
  { label: "Follow-ups", href: "/doctor/follow-ups", icon: <Bell className="h-4 w-4" /> },
];

export const receptionistNav: NavItem[] = [
  { label: "Dashboard", href: "/receptionist/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Appointments", href: "/receptionist/appointments", icon: <CalendarCheck className="h-4 w-4" /> },
  { label: "Check-in", href: "/receptionist/check-in", icon: <UserCheck className="h-4 w-4" /> },
  { label: "Queue", href: "/receptionist/queue", icon: <ListOrdered className="h-4 w-4" /> },
  { label: "Waitlist", href: "/receptionist/waitlist", icon: <Clock className="h-4 w-4" /> },
  { label: "Patients", href: "/receptionist/patients", icon: <Users className="h-4 w-4" /> },
];

export const adminNav: NavItem[] = [
  { label: "Dashboard", href: "/admin/dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: "Doctors", href: "/admin/doctors", icon: <Stethoscope className="h-4 w-4" /> },
  { label: "Patients", href: "/admin/patients", icon: <Users className="h-4 w-4" /> },
  { label: "Receptionists", href: "/admin/receptionists", icon: <UserCheck className="h-4 w-4" /> },
  { label: "Departments", href: "/admin/departments", icon: <Building2 className="h-4 w-4" /> },
  { label: "Appointments", href: "/admin/appointments", icon: <CalendarCheck className="h-4 w-4" /> },
  { label: "AI Analytics", href: "/admin/analytics", icon: <BarChart3 className="h-4 w-4" /> },
  { label: "AI Model Performance", href: "/admin/ml-evaluation", icon: <Activity className="h-4 w-4" /> },
  { label: "Settings", href: "/admin/settings", icon: <Settings className="h-4 w-4" /> },
];
