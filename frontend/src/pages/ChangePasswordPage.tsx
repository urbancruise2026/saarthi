import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { InlineLoader } from "@/components/Loading";
import axiosInstance from "@/utils/axiosInstance";
import { useAppDispatch, useAppSelector } from "@/hooks/useRedux";
import { logoutEmployeeThunk } from "@/redux/features/userSlice";

const PasswordInput = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  error,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string;
}) => {
  const [show, setShow] = useState(false);

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={show ? "text" : "password"}
          autoComplete="new-password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={error ? "border-red-500 pr-10" : "pr-10"}
        />
        <button
          type="button"
          onClick={() => setShow((p) => !p)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
};

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.user.currentEmployee);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const newErrors: typeof errors = {};

    if (!newPassword) {
      newErrors.newPassword = "New password is required";
    } else if (newPassword.length < 6) {
      newErrors.newPassword = "Password must be at least 6 characters";
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setLoading(true);
      await axiosInstance.post("user/change-password", {
        newPassword,
        confirmPassword,
      });
      await dispatch(logoutEmployeeThunk()).unwrap();
      toast.success("Password changed. Please login with your new password.");
      navigate("/login", { replace: true });
    } catch (err: any) {
      toast.error(
        err.response?.data?.message || err?.message || "Something went wrong",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await dispatch(logoutEmployeeThunk()).unwrap();
      navigate("/login", { replace: true });
    } catch {
      toast.error("Logout failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 px-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-5 rounded-xl border border-border bg-card p-6 shadow-sm"
      >
        <div className="space-y-1">
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            <Lock className="w-5 h-5 text-purple-600" />
            Change Password
          </h1>
          <p className="text-sm text-muted-foreground">
            {user?.passwordExpired
              ? "Your password has expired. Set a new one to continue."
              : "Set a new password for your account."}
          </p>
        </div>

        <PasswordInput
          id="newPassword"
          label="New Password"
          value={newPassword}
          onChange={(v) => {
            setNewPassword(v);
            setErrors((p) => ({ ...p, newPassword: "" }));
          }}
          placeholder="Enter new password (min 6 characters)"
          error={errors.newPassword}
        />

        <PasswordInput
          id="confirmPassword"
          label="Confirm Password"
          value={confirmPassword}
          onChange={(v) => {
            setConfirmPassword(v);
            setErrors((p) => ({ ...p, confirmPassword: "" }));
          }}
          placeholder="Re-enter new password"
          error={errors.confirmPassword}
        />

        <Button
          type="submit"
          disabled={loading}
          className="w-full bg-purple-600 hover:bg-purple-700"
        >
          {loading ? (
            <InlineLoader size="sm" color="white" />
          ) : (
            "Update Password"
          )}
        </Button>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={handleLogout}
          disabled={loading}
        >
          Logout
        </Button>

        {!user?.passwordExpired && (
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={() => navigate(-1)}
            disabled={loading}
          >
            Cancel
          </Button>
        )}
      </form>
    </div>
  );
}
