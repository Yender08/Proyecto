import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { requireAdminPage } from "@/lib/requireAuth";
import UsersManager from "./UsersManager";

export const dynamic = "force-dynamic";

export default async function AdminUsuariosPage() {
  await requireAdminPage();

  const users = await prisma.user.findMany({
    orderBy: [{ role: "asc" }, { name: "asc" }],
    include: {
      activity: { where: { action: "LOGIN" }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  return (
    <UsersManager
      users={users.map((u) => {
        const login = u.activity[0];
        return {
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          active: u.active,
          lastLogin: login && {
            date: formatDateTime(login.createdAt),
            place: [login.location, login.ip].filter(Boolean).join(" · "),
          },
        };
      })}
    />
  );
}
