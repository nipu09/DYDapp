import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  UserRound,
  Mail,
  Phone,
  Camera,
  Globe,
  Lock,
  Save,
  Pencil,
  AtSign,
  RefreshCw,
} from "lucide-react";

import Sidebar from "../components/ui/Sidebar";
import useAsync from "../hooks/useAsync";
import {
  getCurrentUser,
  updateProfile,
  updateAvatar,
  changePassword,
} from "../api/auth";

const inputClass =
  "h-12 w-full rounded-xl border border-white/10 bg-ink px-4 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-lime/50 disabled:cursor-not-allowed disabled:text-white/50";

const labelClass = "mb-2 flex items-center gap-2 text-xs font-bold text-white/50";

function Field({ icon: Icon, label, children, hint }) {
  return (
    <label className="block">
      <span className={labelClass}>
        <Icon size={14} />
        {label}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-white/30">{hint}</span>}
    </label>
  );
}

const MyProfile = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const profileQuery = useAsync(async () => (await getCurrentUser()).data, []);
  const profile = profileQuery.data;

  const [form, setForm] = useState({ fullName: "", phoneNumber: "", timezone: "" });
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState("");

  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [changing, setChanging] = useState(false);

  // Copy the saved profile into the form whenever it loads or changes
  useEffect(() => {
    if (!profile) return;

    setForm({
      fullName: profile.fullName ?? "",
      phoneNumber: profile.phoneNumber ?? "",
      timezone: profile.timezone ?? "",
    });
    setAvatarUrl(profile.avatar ?? "");
  }, [profile]);

  // All timezones the browser knows, plus the saved one in case it isn't listed
  const timezones = useMemo(() => {
    let list = [];

    try {
      list = Intl.supportedValuesOf("timeZone");
    } catch {
      list = [];
    }

    return form.timezone && !list.includes(form.timezone)
      ? [form.timezone, ...list]
      : list;
  }, [form.timezone]);

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleCancel = () => {
    setForm({
      fullName: profile?.fullName ?? "",
      phoneNumber: profile?.phoneNumber ?? "",
      timezone: profile?.timezone ?? "",
    });
    setIsEditing(false);
  };

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form.fullName.trim()) {
      toast.error("Please enter your name");
      return;
    }

    try {
      setSaving(true);

      await updateProfile({
        fullName: form.fullName.trim(),
        phoneNumber: form.phoneNumber.trim(),
        timezone: form.timezone,
      });

      toast.success("Profile updated");
      setIsEditing(false);
      profileQuery.retry();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update your profile");
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];

    // Allow picking the same file again later
    e.target.value = "";

    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Please choose an image of 2 MB or smaller");
      return;
    }

    try {
      setUploading(true);

      const response = await updateAvatar(file);

      setAvatarUrl(response.data?.avatar ?? "");
      toast.success("Photo updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not upload your photo");
    } finally {
      setUploading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (passwords.next.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }

    if (passwords.next !== passwords.confirm) {
      toast.error("New passwords do not match");
      return;
    }

    try {
      setChanging(true);

      await changePassword({
        oldPassword: passwords.current,
        newPassword: passwords.next,
      });

      // The server signs you out everywhere after a password change
      toast.success("Password changed. Please log in again.");
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not change your password");
    } finally {
      setChanging(false);
    }
  };

  const initial = (profile?.username || "U").charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-ink">
      <Sidebar />

      <main className="min-h-screen min-w-0 px-4 pb-8 pt-24 sm:px-6 lg:ml-[260px] lg:p-8">
        <div className="mx-auto max-w-5xl space-y-8">
          {/* HEADER */}
          <div>
            <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              My Profile<span className="text-lime">.</span>
            </h1>

            <p className="mt-2 text-sm text-white/40">
              Manage your personal information and account details.
            </p>
          </div>

          {profileQuery.error && !profile && (
            <div role="alert" className="rounded-3xl bg-panel p-6 text-sm text-white/60">
              {profileQuery.error}{" "}
              <button
                type="button"
                onClick={profileQuery.retry}
                className="font-bold text-lime underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          )}

          {profileQuery.loading && !profile && (
            <div className="h-72 animate-pulse rounded-3xl bg-panel" />
          )}

          {profile && (
            <>
              {/* PROFILE CARD */}
              <form
                onSubmit={handleSave}
                className="rounded-3xl border border-white/5 bg-panel p-6 sm:p-8"
              >
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                  {/* AVATAR */}
                  <div className="flex items-center gap-5">
                    <div className="relative">
                      <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-grape font-display text-4xl font-extrabold text-ink">
                        {avatarUrl ? (
                          <img
                            src={avatarUrl}
                            alt={profile.username}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          initial
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        aria-label="Change profile photo"
                        className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-lime text-ink shadow-lg transition hover:scale-105 disabled:opacity-60"
                      >
                        {uploading ? (
                          <RefreshCw size={16} className="animate-spin" />
                        ) : (
                          <Camera size={16} />
                        )}
                      </button>

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp,image/gif"
                        onChange={handleAvatarChange}
                        className="hidden"
                      />
                    </div>

                    <div>
                      <h2 className="font-display text-xl font-bold text-white">
                        {profile.fullName}
                      </h2>
                      <p className="text-sm text-white/40">@{profile.username}</p>
                    </div>
                  </div>

                  {/* ACTIONS */}
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className="flex items-center justify-center gap-2 rounded-xl bg-lime px-5 py-3 text-sm font-extrabold text-ink shadow-[3px_3px_0px_#C575F8] transition hover:-translate-y-1"
                    >
                      <Pencil size={17} />
                      Edit Profile
                    </button>
                  ) : (
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={handleCancel}
                        disabled={saving}
                        className="rounded-xl border border-white/10 px-5 py-3 text-sm font-bold text-white/60 hover:bg-white/5"
                      >
                        Cancel
                      </button>

                      <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center gap-2 rounded-xl bg-lime px-5 py-3 text-sm font-extrabold text-ink shadow-[3px_3px_0px_#C575F8] disabled:opacity-60"
                      >
                        {saving ? (
                          <RefreshCw size={17} className="animate-spin" />
                        ) : (
                          <Save size={17} />
                        )}
                        {saving ? "Saving..." : "Save"}
                      </button>
                    </div>
                  )}
                </div>

                {/* FIELDS */}
                <div className="mt-8 grid gap-5 sm:grid-cols-2">
                  <Field icon={UserRound} label="Full name">
                    <input
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      disabled={!isEditing}
                      className={inputClass}
                    />
                  </Field>

                  <Field icon={AtSign} label="Username" hint="Usernames can't be changed.">
                    <input value={profile.username} disabled className={inputClass} />
                  </Field>

                  <Field icon={Mail} label="Email" hint="Emails can't be changed.">
                    <input value={profile.email} disabled className={inputClass} />
                  </Field>

                  <Field icon={Phone} label="Phone number">
                    <input
                      name="phoneNumber"
                      value={form.phoneNumber}
                      onChange={handleChange}
                      disabled={!isEditing}
                      placeholder="Optional"
                      inputMode="tel"
                      className={inputClass}
                    />
                  </Field>

                  <div className="sm:col-span-2">
                    <Field
                      icon={Globe}
                      label="Timezone"
                      hint="Decides when your day starts and ends for streaks."
                    >
                      <select
                        name="timezone"
                        value={form.timezone}
                        onChange={handleChange}
                        disabled={!isEditing}
                        className={inputClass}
                      >
                        {timezones.map((zone) => (
                          <option key={zone} value={zone}>
                            {zone}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                </div>
              </form>

              {/* PASSWORD CARD */}
              <form
                onSubmit={handlePasswordSubmit}
                className="rounded-3xl border border-white/5 bg-panel p-6 sm:p-8"
              >
                <div className="mb-6 flex items-center gap-3">
                  <div className="rounded-xl bg-grape/10 p-2.5 text-grape">
                    <Lock size={20} />
                  </div>

                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      Change password
                    </h2>
                    <p className="text-xs text-white/40">
                      You'll be signed out on every device afterwards.
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-3">
                  <Field icon={Lock} label="Current password">
                    <input
                      type="password"
                      autoComplete="current-password"
                      value={passwords.current}
                      onChange={(e) =>
                        setPasswords((p) => ({ ...p, current: e.target.value }))
                      }
                      required
                      className={inputClass}
                    />
                  </Field>

                  <Field icon={Lock} label="New password" hint="At least 8 characters.">
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={passwords.next}
                      onChange={(e) =>
                        setPasswords((p) => ({ ...p, next: e.target.value }))
                      }
                      required
                      minLength={8}
                      className={inputClass}
                    />
                  </Field>

                  <Field icon={Lock} label="Confirm new password">
                    <input
                      type="password"
                      autoComplete="new-password"
                      value={passwords.confirm}
                      onChange={(e) =>
                        setPasswords((p) => ({ ...p, confirm: e.target.value }))
                      }
                      required
                      className={inputClass}
                    />
                  </Field>
                </div>

                <button
                  type="submit"
                  disabled={changing}
                  className="mt-6 flex items-center gap-2 rounded-xl bg-grape px-5 py-3 text-sm font-extrabold text-ink transition hover:brightness-110 disabled:opacity-60"
                >
                  {changing && <RefreshCw size={16} className="animate-spin" />}
                  {changing ? "Updating..." : "Update password"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default MyProfile;
