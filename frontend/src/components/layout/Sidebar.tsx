import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  ShoppingCart,
  Network,
  UsersRound,
  Wrench,
  TableOfContents,
  UserCog
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore, hasRole } from "@/store/authStore";

const navItems = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, roles: null },
  {
    to: "/employees",
    label: "Karyawan",
    icon: Users,
    roles: ["superadmin", "admin_hrd", "admin_cabang"] as const,
  },
  {
    to: "/branches",
    label: "Cabang",
    icon: Building2,
    roles: ["superadmin", "admin_hrd"] as const,
  },
  {
    to: "/positions",
    label: "Jabatan",
    icon: UsersRound,
    roles: ["superadmin", "admin_hrd"] as const,
  },
  {
    to: "/items",
    label: "Barang",
    icon: Wrench,
    roles: ["superadmin", "admin_hrd"] as const,
  },
  {
    to: "/vendors",
    label: "Supplier",
    icon: TableOfContents,
    roles: ["superadmin", "admin_hrd"] as const,
  },
  {
    to: "/purchase-orders",
    label: "Purchase Order",
    icon: ShoppingCart,
    roles: [
      "superadmin",
      "admin_cabang",
      "admin_purchasing",
      "staff_purchasing",
    ] as const,
  },
  {
    to: "/users",
    label: "Manajemen User",
    icon: UserCog,
    roles: ["superadmin"] as const,
  },
];

export function Sidebar() {
  const user = useAuthStore((s) => s.user);

  return (
    <aside className="hidden w-64 shrink-0 border-r bg-card md:flex md:flex-col">
      <div className="flex h-16 items-center gap-2 border-b px-6">
        <Network className="h-5 w-5 text-primary" />
        <span className="text-lg font-semibold tracking-tight">HRIS</span>
      </div>

      <nav className="flex-1 space-y-1 p-4">
        {navItems
          .filter((item) => !item.roles || hasRole(user, ...item.roles))
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                )
              }
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </NavLink>
          ))}
      </nav>

      <div className="border-t p-4 text-xs text-muted-foreground">
        HRIS Frontend Template
      </div>
    </aside>
  );
}
