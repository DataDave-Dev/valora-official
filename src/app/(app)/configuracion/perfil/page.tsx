import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/services/session";
import { loadUserProfile } from "@/lib/auth/services/profile";
import { ProfileFormContainer } from "./profile-form-container";

export default async function ConfiguracionPerfilPage() {
  const session = await getCurrentSession();
  if (!session) redirect("/login");

  const profile = await loadUserProfile(session.user.id);
  if (!profile) redirect("/login");

  return <ProfileFormContainer initial={profile} />;
}
