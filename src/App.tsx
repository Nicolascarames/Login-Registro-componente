import { useState } from "react";
import { createAuthKitClient } from "./kit/lib/supabaseClient";
import { authKitConfig } from "./kit/config/kit.config.example";
import { KitProvider } from "./kit/context/KitProvider";
import { useAuth } from "./kit/hooks/useAuth";
import { AuthCard } from "./kit/components/AuthCard";
import { ProfilePage } from "./kit/components/ProfilePage";
import { ProfileModal } from "./kit/components/ProfileModal";
import { ProfileDrawer } from "./kit/components/ProfileDrawer";
import { AdminPanel } from "./kit/components/AdminPanel";
import { RoleGate } from "./kit/components/RoleGate";

const client = createAuthKitClient(authKitConfig.supabase);

type View = "profile-page" | "profile-modal" | "profile-drawer" | "admin";
const VIEWS: View[] = ["profile-page", "profile-modal", "profile-drawer", "admin"];

function PreviewSwitcher() {
  const { user, loading, signOut } = useAuth();
  const [view, setView] = useState<View>("profile-page");

  if (loading) {
    return <div className="grid min-h-screen place-items-center text-white/50">Loading…</div>;
  }

  if (!user) {
    return <AuthCard />;
  }

  return (
    <div>
      <nav className="flex flex-wrap gap-2 border-b border-white/10 bg-black p-4">
        {VIEWS.map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`rounded-lg px-3 py-1.5 text-sm ${
              view === v ? "bg-white text-black" : "bg-surface text-white/70"
            }`}
          >
            {v}
          </button>
        ))}
        <button
          onClick={() => signOut()}
          className="ml-auto rounded-lg bg-surface px-3 py-1.5 text-sm text-white/70"
        >
          Sign out
        </button>
      </nav>

      {view === "profile-page" && <ProfilePage />}
      {view === "profile-modal" && <ProfileModal onClose={() => setView("profile-page")} />}
      {view === "profile-drawer" && <ProfileDrawer onClose={() => setView("profile-page")} />}
      {view === "admin" && (
        <RoleGate minRole="admin" fallback={<p className="p-6 text-white/50">Admins only.</p>}>
          <AdminPanel />
        </RoleGate>
      )}
    </div>
  );
}

export default function App() {
  return (
    <KitProvider config={authKitConfig} client={client}>
      <PreviewSwitcher />
    </KitProvider>
  );
}
