import { redirect } from "next/navigation";
import { AuthenticatedShell } from "@/components/app-shell/authenticated-shell";
import { getCurrentSession } from "@/lib/auth/services/session";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();

  if (!session) {
    redirect("/login");
  }

  if (session.destination === "/wizard") {
    redirect("/wizard");
  }

  if (session.destination === "/registro") {
    redirect("/registro");
  }

  return (
    <AuthenticatedShell
      user={{ email: session.user.email, image: session.user.image }}
    >
      {children}
    </AuthenticatedShell>
  );
}
