import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/requireAuth";
import AdminSidebar from "@/components/AdminSidebar";
import AdminMobileTopBar from "@/components/AdminMobileTopBar";

export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <AdminMobileTopBar name={session.name} role={session.role} />
      <AdminSidebar name={session.name} role={session.role} />
      <main className="min-w-0 flex-1 overflow-x-clip">{children}</main>
    </div>
  );
}
