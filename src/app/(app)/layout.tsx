import { AppShell } from "@/components/shell";
import { getUserProfile } from "@/lib/api/athlete";
import { requireSession } from "@/lib/auth";

export default async function AuthedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = await requireSession();
  const profile = await getUserProfile(token);

  return <AppShell athleteName={profile.athlete.name}>{children}</AppShell>;
}
