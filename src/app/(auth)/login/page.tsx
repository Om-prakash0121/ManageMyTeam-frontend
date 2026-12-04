'use client';

import {
  Activity,
  ArrowRight,
  Eye,
  EyeOff,
  FolderKanban,
  Lock,
  Mail,
  ShieldCheck,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { AuthBackdrop3D } from '../../../modules/galaxy-3d/AuthBackdrop3D';
import { useBootstrapStatus, useLogin } from '../../../shared/api/queries';
import { BrandLogo } from '../../../shared/components/ui/brand-logo';
import { Button } from '../../../shared/components/ui/button';

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const { data: bootstrapStatus } = useBootstrapStatus();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await login.mutateAsync({ email, password });
      toast.success('Signed in to ManageMyTeam');
      router.replace('/dashboard');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data?.error
          ?.message ?? 'Invalid email or password';
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10 overflow-hidden">
      <AuthBackdrop3D />

      <div className="relative z-10 w-full max-w-5xl grid gap-10 lg:grid-cols-12 items-center">
        {/* Left Brand & Value Showcase (Desktop) */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-center pr-4 space-y-7">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo variant="mark" size={42} />
              <div>
                <div className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
                  ManageMy<span className="text-[#14b8a6]">Team</span>
                </div>
                <div className="text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                  Enterprise Delivery Workspace
                </div>
              </div>
            </div>

            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] leading-[1.2]">
              Coordinate squads, projects, and daily execution in one place.
            </h1>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed max-w-md">
              Built for engineering organizations to form project teams, manage daily workload, and track end-to-end delivery telemetry with strict role governance.
            </p>
          </div>

          <div className="space-y-3 max-w-md">
            {[
              {
                icon: UsersRound,
                title: 'Role-Scoped Squad Formation',
                desc: 'Manager assignment, capacity planning, and repository onboarding.',
              },
              {
                icon: FolderKanban,
                title: 'Focused Project & Task Delivery',
                desc: 'Project-scoped boards keeping every engineer focused on assigned work.',
              },
              {
                icon: Activity,
                title: 'End-to-End Telemetry & RBAC',
                desc: 'Session login/logout logs, daily progress rollups, and dynamic role permissions.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg-surface)]/70 backdrop-blur-sm p-3.5"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-500/20 bg-brand-500/10 text-brand-400">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] mt-0.5 leading-snug">
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Sign-In Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-xl shadow-modal">
            {/* Subtle Cobalt -> Teal brand top accent bar */}
            <div className="h-1 w-full bg-gradient-to-r from-[#2563eb] via-[#0ea5e9] to-[#14b8a6]" />

            <div className="p-6 sm:p-8 space-y-6">
              {/* Mobile shows full lockup; desktop keeps concise heading without duplicating wordmark */}
              <div className="lg:hidden flex justify-center">
                <BrandLogo variant="lockup" size={34} />
              </div>

              <div className="space-y-1 text-center lg:text-left">
                <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                  Sign in to your workspace
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Enter your organization email and password to continue
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4" suppressHydrationWarning>
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                    <input
                      id="login-email"
                      type="email"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      autoComplete="email"
                      suppressHydrationWarning
                      className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      Password
                    </label>
                    <Link
                      href="/forgot-password"
                      className="text-xs font-medium text-brand-400 hover:text-brand-300 hover:underline transition"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      suppressHydrationWarning
                      className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                    />
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full rounded-lg font-semibold shadow-sm"
                  size="md"
                  loading={login.isPending}
                >
                  <span>Sign In</span>
                  {!login.isPending && <ArrowRight className="h-4 w-4" />}
                </Button>
              </form>

              <div className="border-t border-[var(--border-muted)] pt-4 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  RBAC &amp; Session Telemetry Active
                </span>
                {bootstrapStatus && !bootstrapStatus.initialized && (
                  <Link href="/bootstrap" className="font-medium text-brand-400 hover:underline">
                    Setup Workspace →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
