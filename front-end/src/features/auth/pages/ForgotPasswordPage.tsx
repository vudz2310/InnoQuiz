import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { KeyRound, ArrowLeft } from "lucide-react";
import { Button, Input } from "../../../components/ui";
import logo from "../../../assets/images/logo_quiz.png";
import { authApi } from "../../../services/api/Auth.api";

export default function ForgotPasswordPage() {
  const [mode, setMode] = useState<"request" | "reset" | "done">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (mode === "reset" && password !== confirmPassword) {
      setError("Xác nhận mật khẩu không khớp.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "request") {
        const result = await authApi.forgotPassword(email);
        setMessage(result.message);
        setMode("reset");
      } else {
        const result = await authApi.resetPassword(token.trim(), password);
        setMessage(result.message);
        setToken("");
        setPassword("");
        setConfirmPassword("");
        setMode("done");
      }
    } catch (cause) {
      const apiError = cause as { response?: { data?: { message?: string } } };
      setError(
        apiError.response?.data?.message ||
          "Không thể xử lý yêu cầu. Vui lòng thử lại.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center px-4 py-10">
      <section
        aria-labelledby="recovery-title"
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-3 text-slate-900 dark:text-white"
        >
          <img
            src={logo}
            alt=""
            className="h-10 w-10 rounded-xl object-contain"
          />
          <span className="text-xl font-bold">
            Inno{" "}
            <span className="text-indigo-600 dark:text-indigo-400">Quiz</span>
          </span>
        </Link>
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950">
          <KeyRound
            className="h-6 w-6 text-indigo-600 dark:text-indigo-400"
            aria-hidden="true"
          />
        </div>
        <h1
          id="recovery-title"
          className="text-2xl font-bold text-slate-900 dark:text-white"
        >
          {mode === "done" ? "Đã đổi mật khẩu" : "Khôi phục mật khẩu"}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {mode === "request"
            ? "Nhập email đã xác minh của bạn để nhận mã khôi phục."
            : mode === "reset"
              ? "Dán mã khôi phục trong email và nhập mật khẩu mới. Mã chỉ dùng một lần, trong vòng 15 phút."
              : "Các phiên đăng nhập cũ đã được đăng xuất để bảo vệ tài khoản."}
        </p>
        {message && (
          <p
            role="status"
            className="text-sm text-emerald-700 dark:text-emerald-400"
          >
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        {mode !== "done" && (
          <form onSubmit={submit} className="space-y-4">
            {mode === "request" ? (
              <Input
                label="Email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={busy}
              />
            ) : (
              <>
                <Input
                  label="Mã khôi phục"
                  autoComplete="one-time-code"
                  required
                  minLength={64}
                  maxLength={64}
                  value={token}
                  onChange={(event) => setToken(event.target.value.trim())}
                  disabled={busy}
                  spellCheck={false}
                />
                <Input
                  label="Mật khẩu mới"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={busy}
                />
                <Input
                  label="Xác nhận mật khẩu mới"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  maxLength={72}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  disabled={busy}
                />
              </>
            )}
            <Button type="submit" fullWidth disabled={busy}>
              {busy
                ? "Đang xử lý..."
                : mode === "request"
                  ? "Gửi mã khôi phục"
                  : "Đặt lại mật khẩu"}
            </Button>
            <button
              type="button"
              disabled={busy}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 disabled:opacity-50"
              onClick={() => {
                setMode(mode === "request" ? "reset" : "request");
                setError("");
                setMessage("");
              }}
            >
              {mode === "request"
                ? "Tôi đã có mã khôi phục"
                : "Gửi lại mã / đổi email"}
            </button>
          </form>
        )}
        <Link
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400"
          to="/login"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại đăng nhập
        </Link>
      </section>
    </main>
  );
}
