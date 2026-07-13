import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/backend/services/session";

export default async function PostAuthPage(): Promise<never> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  redirect(session.destination);
}
