import { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { PageHeader } from "@/shared/components/PageHeader";
import { http } from "@/shared/api/axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authQueryKeys } from "@/features/auth/api/me";

export function ProfilePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"general" | "security" | "danger">("general");

  return (
    <section className="flex flex-col gap-8 max-w-4xl mx-auto w-full">
      <PageHeader
        title="Profile Settings"
        description="Manage your personal information, security preferences, and account settings."
      />
      
      <div className="flex flex-col md:flex-row gap-8">
        {/* Sidebar Tabs */}
        <div className="w-full md:w-64 flex flex-col gap-2">
          <TabButton 
            active={activeTab === "general"} 
            onClick={() => setActiveTab("general")}
          >
            General Profile
          </TabButton>
          <TabButton 
            active={activeTab === "security"} 
            onClick={() => setActiveTab("security")}
          >
            Security
          </TabButton>
          <TabButton 
            active={activeTab === "danger"} 
            onClick={() => setActiveTab("danger")}
            danger
          >
            Danger Zone
          </TabButton>
        </div>

        {/* Tab Content */}
        <div className="flex-1 rounded-xl border bg-card shadow-sm p-6">
          {activeTab === "general" && <GeneralTab user={user} />}
          {activeTab === "security" && <SecurityTab />}
          {activeTab === "danger" && <DangerTab user={user} />}
        </div>
      </div>
    </section>
  );
}

function TabButton({ active, onClick, children, danger = false }: { active: boolean; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={`text-left px-4 py-2 rounded-md transition-colors text-sm font-medium ${
        active 
          ? danger ? "bg-destructive/10 text-destructive" : "bg-primary text-primary-foreground" 
          : "hover:bg-muted text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

function GeneralTab({ user }: { user: any }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState(user?.name || "");
  const [surname, setSurname] = useState(user?.surname || "");
  const [message, setMessage] = useState("");

  const updateMutation = useMutation({
    mutationFn: async (data: { name: string; surname: string }) => {
      const res = await http.patch("/users/me", data);
      return res.data;
    },
    onSuccess: () => {
      setMessage("Profile updated successfully!");
      queryClient.invalidateQueries({ queryKey: authQueryKeys.me() });
      setTimeout(() => setMessage(""), 3000);
    },
    onError: () => setMessage("Failed to update profile.")
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="text-lg font-semibold">General Information</h3>
        <p className="text-sm text-muted-foreground">Update your basic profile details.</p>
      </div>

      <div className="flex flex-col gap-4 max-w-md">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">First Name</label>
          <input 
            type="text" 
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Last Name</label>
          <input 
            type="text" 
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={surname}
            onChange={(e) => setSurname(e.target.value)}
          />
        </div>

        <button 
          className="mt-2 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
          onClick={() => updateMutation.mutate({ name, surname })}
          disabled={updateMutation.isPending}
        >
          {updateMutation.isPending ? "Saving..." : "Save Changes"}
        </button>
        {message && <p className="text-sm text-green-600">{message}</p>}
      </div>
    </div>
  );
}

function SecurityTab() {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");

  const passMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await http.post("/users/me/change-password", data);
      return res.data;
    },
    onSuccess: () => {
      setMessage("Password updated successfully!");
      setOldPassword("");
      setNewPassword("");
      setTimeout(() => setMessage(""), 3000);
    },
    onError: () => setMessage("Failed to update password. Check old password.")
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="text-lg font-semibold">Security</h3>
        <p className="text-sm text-muted-foreground">Manage your password to keep your account secure.</p>
      </div>

      <div className="flex flex-col gap-4 max-w-md">
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">Current Password</label>
          <input 
            type="password" 
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={oldPassword}
            onChange={(e) => setOldPassword(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label className="text-sm font-medium">New Password</label>
          <input 
            type="password" 
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>

        <button 
          className="mt-2 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
          onClick={() => passMutation.mutate({ old_password: oldPassword, new_password: newPassword })}
          disabled={passMutation.isPending || !oldPassword || !newPassword}
        >
          {passMutation.isPending ? "Updating..." : "Update Password"}
        </button>
        {message && <p className="text-sm text-primary">{message}</p>}
      </div>
    </div>
  );
}

function DangerTab({ user }: { user: any }) {
  const { logout } = useAuth();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const deleteMutation = useMutation({
    mutationFn: async (data: { email: string }) => {
      const res = await http.delete("/users/me", { data });
      return res.data;
    },
    onSuccess: () => {
      logout();
    },
    onError: () => setMessage("Failed to delete account. Incorrect email?")
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="text-lg font-semibold text-destructive">Danger Zone</h3>
        <p className="text-sm text-muted-foreground">Permanently delete your account and all associated data.</p>
      </div>

      <div className="flex flex-col gap-4 max-w-md border border-destructive/20 bg-destructive/5 rounded-lg p-4">
        <p className="text-sm">To confirm deletion, please type your email address: <strong>{user?.email}</strong></p>
        <input 
          type="email" 
          placeholder="Confirm your email"
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-destructive focus-visible:ring-offset-2"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button 
          className="mt-2 inline-flex h-10 items-center justify-center rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground shadow-sm hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50"
          onClick={() => deleteMutation.mutate({ email })}
          disabled={deleteMutation.isPending || email !== user?.email}
        >
          {deleteMutation.isPending ? "Deleting..." : "Delete Account"}
        </button>
        {message && <p className="text-sm text-destructive">{message}</p>}
      </div>
    </div>
  );
}
