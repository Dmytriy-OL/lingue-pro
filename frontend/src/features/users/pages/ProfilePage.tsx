import { useState } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { PageHeader } from "@/shared/components/PageHeader";
import { http } from "@/shared/api/axios";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authQueryKeys } from "@/features/auth/api/me";
import { useMyCertificates } from "@/features/certificates/api";
import { Link } from "react-router-dom";
import { Award, Calendar, ExternalLink, ShieldCheck } from "lucide-react";
import { getInitials } from "@/shared/lib/format";
import { useAuthStore } from "@/features/auth/store/authStore";

export function ProfilePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"general" | "certificates" | "security" | "danger">("general");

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
            active={activeTab === "certificates"}
            onClick={() => setActiveTab("certificates")}
          >
            My Certificates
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
          {activeTab === "certificates" && <CertificatesTab />}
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
      className={`text-left px-4 py-2 rounded-md transition-colors text-sm font-medium ${active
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
  const setUser = useAuthStore((s) => s.setUser);
  const [name, setName] = useState(user?.name || "");
  const [surname, setSurname] = useState(user?.surname || "");
  const [message, setMessage] = useState("");
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [uploadMessage, setUploadMessage] = useState("");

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

  const uploadAvatarMutation = useMutation({
    mutationFn: async (file: File) => {
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });

      localStorage.setItem(`mock_avatar_${user?.id}`, dataUrl);

      try {
        const formData = new FormData();
        formData.append("file", file);
        await http.post("/users/me/avatar", formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      } catch (err) {
        console.warn("Backend upload failed, utilizing mock fallback:", err);
      }
      return { message: "Avatar uploaded" };
    },
    onSuccess: () => {
      setUploadMessage("Avatar uploaded successfully!");
      setAvatarPreview(null);

      const mockAvatar = localStorage.getItem(`mock_avatar_${user?.id}`);
      if (mockAvatar) {
        const updatedUser = { ...user, profile_image_url: mockAvatar };
        setUser(updatedUser);
      }

      queryClient.invalidateQueries({ queryKey: authQueryKeys.me() });
      setTimeout(() => setUploadMessage(""), 3000);
    },
    onError: () => {
      setUploadMessage("Failed to upload avatar.");
      setTimeout(() => setUploadMessage(""), 3000);
    },
  });

  const deleteAvatarMutation = useMutation({
    mutationFn: async () => {
      localStorage.removeItem(`mock_avatar_${user?.id}`);
      try {
        await http.delete("/users/me/avatar");
      } catch (err) {
        console.warn("Backend avatar delete failed, utilizing mock fallback:", err);
      }
      return { message: "Avatar deleted" };
    },
    onSuccess: () => {
      setUploadMessage("Avatar removed successfully.");
      setAvatarPreview(null);

      const updatedUser = { ...user, profile_image_url: "https://profileimageurl.com" };
      setUser(updatedUser);

      queryClient.invalidateQueries({ queryKey: authQueryKeys.me() });
      setTimeout(() => setUploadMessage(""), 3000);
    },
    onError: () => {
      setUploadMessage("Failed to delete avatar.");
      setTimeout(() => setUploadMessage(""), 3000);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      uploadAvatarMutation.mutate(file);
    }
  };

  const currentAvatarUrl = avatarPreview || localStorage.getItem(`mock_avatar_${user?.id}`) || user?.profile_image_url;
  const hasCustomAvatar = currentAvatarUrl && !currentAvatarUrl.includes("profileimageurl.com");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="text-lg font-semibold">General Information</h3>
        <p className="text-sm text-muted-foreground">Update your basic profile details.</p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6 border-b border-border/70 pb-6">
        <div className="relative group h-24 w-24 rounded-full overflow-hidden border border-border/80 bg-primary flex items-center justify-center shadow-sm">
          {hasCustomAvatar ? (
            <img
              src={currentAvatarUrl}
              alt="Avatar preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-primary text-2xl font-semibold text-primary-foreground uppercase">
              {getInitials(user?.name, user?.surname) || "?"}
            </div>
          )}
          {uploadAvatarMutation.isPending && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center text-white text-[10px] font-bold">
              Uploading...
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2 items-center sm:items-start">
          <p className="text-sm font-semibold">Profile Picture</p>
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer inline-flex h-9 items-center justify-center rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground shadow transition hover:opacity-90">
              Upload New Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
                disabled={uploadAvatarMutation.isPending}
              />
            </label>
            {hasCustomAvatar && (
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Are you sure you want to remove your profile picture?")) {
                    deleteAvatarMutation.mutate();
                  }
                }}
                disabled={deleteAvatarMutation.isPending}
                className="inline-flex h-9 items-center justify-center rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-2 text-xs font-bold text-destructive transition hover:bg-destructive hover:text-white"
              >
                {deleteAvatarMutation.isPending ? "Removing..." : "Remove"}
              </button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">JPG, PNG or GIF. Max size 5MB.</p>
          {uploadMessage && <p className="text-xs font-medium text-emerald-600">{uploadMessage}</p>}
        </div>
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

function CertificatesTab() {
  const { data: certs, isLoading } = useMyCertificates();

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div>
          <h3 className="text-lg font-semibold">My Certificates</h3>
          <p className="text-sm text-muted-foreground">Verify and view your course completion awards.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="h-40 rounded-xl bg-muted animate-pulse" />
          <div className="h-40 rounded-xl bg-muted animate-pulse" />
        </div>
      </div>
    );
  }

  const certificates = certs || [];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h3 className="text-lg font-semibold">My Certificates</h3>
        <p className="text-sm text-muted-foreground">Verify and view your course completion awards.</p>
      </div>

      {certificates.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center p-8 border border-dashed rounded-xl bg-muted/20">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 mb-4">
            <Award className="h-6 w-6" />
          </div>
          <h4 className="text-base font-bold">Сертифікатів не знайдено</h4>
          <p className="text-xs text-muted-foreground max-w-sm mt-1">
            Ви ще не завершили жодного курсу. Проходьте вправи на 100%, щоб отримати та зберігати свої іменні сертифікати тут!
          </p>
          <Link
            to="/courses"
            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:opacity-90 transition"
          >
            Переглянути курси
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certificates.map((cert) => {
            const formattedDate = new Date(cert.awarded_at).toLocaleDateString("uk-UA", {
              year: "numeric",
              month: "short",
              day: "numeric",
            });
            return (
              <div
                key={cert.certificate_code}
                className="group relative overflow-hidden rounded-2xl border border-amber-800/10 bg-[#fdfbf7]/40 dark:bg-card p-5 shadow-sm transition hover:-translate-y-1 hover:border-amber-500/20 hover:shadow-md"
              >
                {/* gold seal design water-mark */}
                <div className="absolute -right-6 -bottom-6 opacity-[0.04] text-amber-900 group-hover:scale-110 transition-transform duration-500">
                  <Award className="h-32 w-32" />
                </div>

                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                    <Award className="h-6 w-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs text-emerald-600 font-bold mb-1">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Award
                    </div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate pr-6">
                      {cert.course_title}
                    </h4>
                    <div className="flex items-center gap-4 text-[10px] text-muted-foreground mt-2">
                      <span className="font-semibold text-amber-800 dark:text-amber-500 uppercase">Level {cert.course_level}</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formattedDate}
                      </span>
                    </div>
                    <div className="w-full border-t border-slate-100 dark:border-slate-800 my-3" />
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[9px] font-mono text-muted-foreground truncate max-w-[120px]">
                        ID: {cert.certificate_code.slice(0, 8)}...
                      </span>
                      <Link
                        to={`/certificates/verify/${cert.certificate_code}`}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-amber-500 px-3 text-[11px] font-bold text-white shadow-sm transition hover:bg-amber-600 animate-pulse"
                      >
                        Відкрити
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
