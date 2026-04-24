import {
  Activity,
  Calendar,
  ChevronRight,
  Gauge,
  Sparkles,
  UserRound,
  Waves,
} from "lucide-react";

export const appNav = [
  { href: "/dashboard", label: "Dashboard", icon: Gauge, mobile: true },
  { href: "/activities", label: "Activities", icon: Activity, mobile: true },
  { href: "/activities/calendar", label: "Calendar", icon: Calendar, mobile: true },
  { href: "/analytics", label: "Analytics", icon: Waves, mobile: false },
  { href: "/workouts", label: "Workouts", icon: Sparkles, mobile: true },
  { href: "/plan", label: "Plan", icon: ChevronRight, mobile: false },
  { href: "/account/profile", label: "Account", icon: UserRound, mobile: true },
] as const;
