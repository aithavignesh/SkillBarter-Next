"use client";

import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { usePwa } from "../../context/PwaContext";
import { AppPageShell } from "../../components/ui/AppPageShell";
import { api } from "../../services/api";
import { ShieldCheck, Lock, AlertCircle, CheckCircle2, Smartphone, Download } from "lucide-react";

export default function SettingsPage() {
  const { user, setUser } = useAuth();
  const { canInstallNatively, isIos, isStandalone, isInstalled, triggerInstall, swRegistered } = usePwa();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isProfilePublic, setIsProfilePublic] = useState(user?.isProfilePublic ?? true);
  const [locationVisibility, setLocationVisibility] = useState(user?.locationVisibility ?? true);
  const [privacySaving, setPrivacySaving] = useState(false);
  const [privacyError, setPrivacyError] = useState<string | null>(null);
  const [privacySuccess, setPrivacySuccess] = useState(false);

  useEffect(() => {
    if (!user) return;
    setIsProfilePublic(user.isProfilePublic ?? true);
    setLocationVisibility(user.locationVisibility ?? true);
  }, [user]);

  const handlePrivacySave = async () => {
    setPrivacySaving(true);
    setPrivacyError(null);
    setPrivacySuccess(false);
    try {
      const result = await api.users.updateProfile({ isProfilePublic, locationVisibility });
      setUser(result.user);
      setPrivacySuccess(true);
    } catch (err: unknown) {
      setPrivacyError(err instanceof Error ? err.message : "Unable to update privacy settings.");
    } finally {
      setPrivacySaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    try {
      await api.auth.changePassword(currentPassword, newPassword);
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to change password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppPageShell title="Account Settings" eyebrow="Preferences" description="Manage your account security, privacy settings, and app installation." icon={<ShieldCheck className="h-4 w-4" />}>
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Account Info Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">Account Status</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <span className="text-slate-400 block">Email Address</span>
            <span className="font-bold text-slate-900 mt-1 block">{user?.email}</span>
            <span className="inline-flex items-center gap-1 mt-2 text-emerald-600 font-semibold">
              <CheckCircle2 className="h-3 w-3" />
              {user?.isEmailVerified ? "Verified Account" : "Pending Verification"}
            </span>
          </div>

          <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <span className="text-slate-400 block">Account Role</span>
            <span className="font-bold text-slate-900 mt-1 block uppercase">{user?.role}</span>
            <span className="text-slate-400 block mt-2">
              Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "2026"}
            </span>
          </div>
        </div>
      </div>

      {/* Privacy controls */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 shadow-sm" aria-labelledby="privacy-settings-heading">
        <div>
          <h2 id="privacy-settings-heading" className="text-base font-bold text-slate-900">Privacy settings</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">Control whether members can discover your profile and see your saved location. Your email address and phone number are never shown on public profiles.</p>
        </div>
        {privacyError && <p className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">{privacyError}</p>}
        {privacySuccess && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700" role="status">Privacy settings saved.</p>}
        <div className="space-y-5">
          <label htmlFor="profile-visibility" className="flex items-start gap-3 text-sm text-slate-700">
            <input
              id="profile-visibility"
              type="checkbox"
              checked={isProfilePublic}
              onChange={(event) => setIsProfilePublic(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-red-600 focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            />
            <span>
              <span className="block font-semibold text-slate-900">Show my profile in discovery</span>
              <span className="mt-1 block text-sm text-slate-500">{isProfilePublic ? "Other members can discover and open your profile." : "Your profile is hidden from member discovery and other members cannot open it."}</span>
            </span>
          </label>
          <label htmlFor="location-visibility" className="flex items-start gap-3 text-sm text-slate-700">
            <input
              id="location-visibility"
              type="checkbox"
              checked={locationVisibility}
              onChange={(event) => setLocationVisibility(event.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 rounded border-slate-300 text-red-600 focus:ring-2 focus:ring-red-600 focus:ring-offset-2"
            />
            <span>
              <span className="block font-semibold text-slate-900">Show my saved location to other members</span>
              <span className="mt-1 block text-sm text-slate-500">{locationVisibility ? "Your saved location can appear on your public profile and in member discovery." : "Your saved location is hidden from public profiles and member discovery. You can still see it on your own account."}</span>
            </span>
          </label>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handlePrivacySave}
              disabled={privacySaving || !user}
              className="min-h-11 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-500 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
            >
              {privacySaving ? "Saving..." : "Save privacy settings"}
            </button>
          </div>
        </div>
      </section>

      {/* Change Password Card */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <Lock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">Change Password</h2>
            <p className="text-xs text-slate-500">Update your security password.</p>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-4 text-xs text-rose-700 border border-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-xs text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <p>Your password has been successfully updated!</p>
          </div>
        )}

        <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
          <div>
            <label htmlFor="settings-current-password" className="block text-xs font-semibold uppercase text-slate-700 mb-1">
              Current Password
            </label>
            <input
              id="settings-current-password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label htmlFor="settings-new-password" className="block text-xs font-semibold uppercase text-slate-700 mb-1">
              New Password
            </label>
            <input
              id="settings-new-password"
              type="password"
              required
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-xl border border-slate-300 p-2.5 text-sm"
              placeholder="At least 8 chars, 1 uppercase, 1 number"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#d31d24] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#b71920] disabled:opacity-50"
          >
            {loading ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>

      {/* App & PWA Installation Status */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 space-y-4 shadow-sm" aria-labelledby="pwa-settings-heading">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-[#d31d24]">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id="pwa-settings-heading" className="text-base font-bold text-slate-900">Install SkillBarter App</h2>
            <p className="text-xs text-slate-500">
              {isStandalone || isInstalled
                ? "You are running SkillBarter as an installed app."
                : "Install SkillBarter directly to your home screen without visiting an app store."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-xs">
          <div>
            <p className="font-semibold text-slate-900">
              Status: {isStandalone || isInstalled ? "Installed (Standalone)" : "Web Browser"}
            </p>
            <p className="mt-1 text-slate-500">
              Offline &amp; Update Engine: {swRegistered ? "Active" : "Browser-managed"}
            </p>
          </div>
          {!isStandalone && !isInstalled && (canInstallNatively || isIos) && (
            <button
              type="button"
              onClick={() => void triggerInstall()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#d31d24] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71920]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              {isIos ? "View iOS Install Steps" : "Install App"}
            </button>
          )}
        </div>
      </section>
    </div>
    </AppPageShell>
  );
}