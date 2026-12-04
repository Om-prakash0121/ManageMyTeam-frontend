'use client';

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { AuthBackdrop3D } from '../../../modules/galaxy-3d/AuthBackdrop3D';
import {
  useForgotPasswordCheckEmail,
  useForgotPasswordReset,
  useForgotPasswordSendOtp,
  useForgotPasswordVerifyOtp,
} from '../../../shared/api/queries';
import { BrandLogo } from '../../../shared/components/ui/brand-logo';
import { Button } from '../../../shared/components/ui/button';

type Step = 'email' | 'otp' | 'reset' | 'done';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface EmailCheckState {
  checkedEmail: string;
  exists: boolean;
  isActive: boolean;
  message: string;
}

function getApiErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as {
    response?: {
      data?: {
        error?: {
          message?: string;
          code?: string;
          details?: { retryAfterSeconds?: number };
        };
      };
    };
  };
  return axiosErr?.response?.data?.error?.message ?? fallback;
}

function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const checkEmail = useForgotPasswordCheckEmail();
  const sendOtp = useForgotPasswordSendOtp();
  const verifyOtp = useForgotPasswordVerifyOtp();
  const resetPassword = useForgotPasswordReset();

  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [emailCheck, setEmailCheck] = useState<EmailCheckState | null>(null);
  const [checkingEmail, setCheckingEmail] = useState(false);

  const [otp, setOtp] = useState('');
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpExpiresAtMs, setOtpExpiresAtMs] = useState<number | null>(null);
  const [resendAvailableAtMs, setResendAvailableAtMs] = useState<number | null>(null);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(0);
  const [resendSecondsLeft, setResendSecondsLeft] = useState(0);

  const [resetToken, setResetToken] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const checkSeqRef = useRef(0);
  const checkEmailMutateRef = useRef(checkEmail.mutateAsync);
  checkEmailMutateRef.current = checkEmail.mutateAsync;

  const normalizedEmail = email.trim().toLowerCase();
  const isEmailFormatValid = EMAIL_PATTERN.test(normalizedEmail);

  // Real-time debounced check whether the entered email exists in the organization
  useEffect(() => {
    if (step !== 'email') return;

    const seq = ++checkSeqRef.current;

    if (!normalizedEmail || !isEmailFormatValid) {
      setCheckingEmail(false);
      setEmailCheck(null);
      return;
    }

    setCheckingEmail(true);
    const timer = window.setTimeout(async () => {
      try {
        const res = await checkEmailMutateRef.current({ email: normalizedEmail });
        if (checkSeqRef.current !== seq) return;
        setEmailCheck({
          checkedEmail: normalizedEmail,
          exists: res.exists,
          isActive: res.isActive,
          message: res.message,
        });
      } catch {
        if (checkSeqRef.current !== seq) return;
        setEmailCheck(null);
      } finally {
        if (checkSeqRef.current === seq) {
          setCheckingEmail(false);
        }
      }
    }, 320);

    return () => {
      window.clearTimeout(timer);
    };
  }, [normalizedEmail, isEmailFormatValid, step]);

  // Live 1-second tick for 5-minute OTP expiry and 1-minute resend cooldown
  useEffect(() => {
    if (step !== 'otp') return;

    const updateTimers = () => {
      const now = Date.now();
      setOtpSecondsLeft(
        otpExpiresAtMs ? Math.max(0, Math.ceil((otpExpiresAtMs - now) / 1000)) : 0,
      );
      setResendSecondsLeft(
        resendAvailableAtMs ? Math.max(0, Math.ceil((resendAvailableAtMs - now) / 1000)) : 0,
      );
    };

    updateTimers();
    const interval = window.setInterval(updateTimers, 1000);
    return () => window.clearInterval(interval);
  }, [step, otpExpiresAtMs, resendAvailableAtMs]);

  const canSendOtp =
    !checkingEmail &&
    !sendOtp.isPending &&
    isEmailFormatValid &&
    emailCheck?.checkedEmail === normalizedEmail &&
    emailCheck.exists &&
    emailCheck.isActive;

  const isPasswordLengthValid = newPassword.length >= 8;
  const hasConfirmInput = confirmPassword.length > 0;
  const doPasswordsMatch = newPassword === confirmPassword && hasConfirmInput;
  const canResetPassword =
    isPasswordLengthValid && doPasswordsMatch && Boolean(resetToken) && !resetPassword.isPending;

  const applyOtpResponse = (data: {
    otpToken: string;
    expiresInSeconds: number;
    resendAfterSeconds: number;
  }) => {
    const now = Date.now();
    setOtpToken(data.otpToken);
    setOtpExpiresAtMs(now + data.expiresInSeconds * 1000);
    setResendAvailableAtMs(now + data.resendAfterSeconds * 1000);
    setOtpSecondsLeft(data.expiresInSeconds);
    setResendSecondsLeft(data.resendAfterSeconds);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setErrorMsg(null);
    if (!canSendOtp) return;

    try {
      const res = await sendOtp.mutateAsync({
        email: normalizedEmail,
        previousOtpToken: otpToken ?? undefined,
      });
      applyOtpResponse(res);
      setOtp('');
      setStep('otp');
      toast.success(`6-digit OTP sent to ${normalizedEmail}`);
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not send verification OTP');
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleResendOtp = async () => {
    if (resendSecondsLeft > 0 || sendOtp.isPending) return;
    setErrorMsg(null);

    try {
      const res = await sendOtp.mutateAsync({
        email: normalizedEmail,
        previousOtpToken: otpToken ?? undefined,
      });
      applyOtpResponse(res);
      setOtp('');
      toast.success('A new 6-digit OTP has been sent to your email');
    } catch (err) {
      const retryAfter = (
        err as { response?: { data?: { error?: { details?: { retryAfterSeconds?: number } } } } }
      )?.response?.data?.error?.details?.retryAfterSeconds;
      if (typeof retryAfter === 'number' && retryAfter > 0) {
        setResendAvailableAtMs(Date.now() + retryAfter * 1000);
        setResendSecondsLeft(retryAfter);
      }
      const msg = getApiErrorMessage(err, 'Failed to resend OTP');
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!otpToken || otp.trim().length !== 6) return;

    try {
      const res = await verifyOtp.mutateAsync({
        email: normalizedEmail,
        otp: otp.trim(),
        otpToken,
      });
      setResetToken(res.resetToken);
      setNewPassword('');
      setConfirmPassword('');
      setStep('reset');
      toast.success('OTP verified. Set your new password.');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'OTP verification failed');
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!canResetPassword || !resetToken) return;

    try {
      await resetPassword.mutateAsync({
        email: normalizedEmail,
        resetToken,
        newPassword,
        confirmPassword,
      });
      setStep('done');
      toast.success('Password updated successfully!');
    } catch (err) {
      const msg = getApiErrorMessage(err, 'Could not reset password');
      setErrorMsg(msg);
      toast.error(msg);
    }
  };

  const handleChangeEmail = () => {
    setErrorMsg(null);
    setOtp('');
    setStep('email');
  };

  const stepMeta: Array<{ id: Step; num: string; label: string }> = [
    { id: 'email', num: '1', label: 'Verify Email' },
    { id: 'otp', num: '2', label: 'OTP Check' },
    { id: 'reset', num: '3', label: 'New Password' },
  ];

  const activeIndex = step === 'email' ? 0 : step === 'otp' ? 1 : 2;

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-8 overflow-hidden">
      <AuthBackdrop3D />

      <div className="relative z-10 w-full max-w-md mx-auto">
        <div className="relative overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-xl shadow-modal">
          <div className="h-1 w-full bg-gradient-to-r from-[#2563eb] via-[#0ea5e9] to-[#14b8a6]" />

          <div className="p-6 sm:p-7 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </Link>
              <BrandLogo variant="mark" size={28} />
            </div>

            <div className="space-y-1">
              <h1 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                Reset your password
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                Verify your account via email OTP and set a new workspace password
              </p>
            </div>

            {/* 3-Step Progress Strip */}
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg-elevated)] p-1.5">
              {stepMeta.map((item, idx) => {
                const isComplete = step === 'done' || idx < activeIndex;
                const isCurrent = step !== 'done' && idx === activeIndex;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${isCurrent
                      ? 'bg-brand-500/15 text-brand-400 border border-brand-500/30'
                      : isComplete
                        ? 'bg-emerald-500/10 text-emerald-400'
                        : 'text-[var(--text-muted)]'
                      }`}
                  >
                    {isComplete ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-current text-[10px]">
                        {item.num}
                      </span>
                    )}
                    <span className="truncate">{item.label}</span>
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400"
              >
                {errorMsg}
              </div>
            )}

            {/* STEP 1: Enter email & live existence check */}
            {step === 'email' && (
              <form onSubmit={handleSendOtp} className="space-y-4" suppressHydrationWarning>
                <div className="space-y-1.5">
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Work Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                    <input
                      id="forgot-email"
                      type="email"
                      placeholder="name@company.com"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setErrorMsg(null);
                      }}
                      required
                      autoFocus
                      autoComplete="email"
                      suppressHydrationWarning
                      className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                    />
                    <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                      {checkingEmail ? (
                        <Loader2 className="h-4 w-4 animate-spin text-brand-400" />
                      ) : emailCheck?.checkedEmail === normalizedEmail ? (
                        emailCheck.exists && emailCheck.isActive ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                        ) : emailCheck.exists ? (
                          <AlertCircle className="h-4 w-4 text-amber-400" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-400" />
                        )
                      ) : null}
                    </div>
                  </div>

                  {/* Real-time Account Verification Feedback */}
                  <div className="min-h-[20px]">
                    {checkingEmail && (
                      <p className="flex items-center gap-1.5 text-[11px] text-brand-400">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Checking account availability in real time...
                      </p>
                    )}
                    {!checkingEmail && emailCheck?.checkedEmail === normalizedEmail && (
                      <p
                        className={`flex items-center gap-1.5 text-[11px] ${emailCheck.exists && emailCheck.isActive
                          ? 'text-emerald-400'
                          : emailCheck.exists
                            ? 'text-amber-400'
                            : 'text-red-400'
                          }`}
                      >
                        {emailCheck.exists && emailCheck.isActive ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                        ) : emailCheck.exists ? (
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5 shrink-0" />
                        )}
                        <span>{emailCheck.message}</span>
                      </p>
                    )}
                    {!checkingEmail &&
                      normalizedEmail.length > 0 &&
                      !isEmailFormatValid && (
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Enter your full organization email to verify account existence.
                        </p>
                      )}
                  </div>
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full rounded-lg font-semibold"
                  size="md"
                  disabled={!canSendOtp}
                  loading={sendOtp.isPending}
                >
                  <span>Send Verification OTP</span>
                  {!sendOtp.isPending && <ArrowRight className="h-4 w-4" />}
                </Button>
              </form>
            )}

            {/* STEP 2: OTP verification + 5m expiry + 1m resend cooldown */}
            {step === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4" suppressHydrationWarning>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      OTP sent to
                    </div>
                    <div className="truncate font-medium text-[var(--text-primary)]">
                      {normalizedEmail}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleChangeEmail}
                    className="shrink-0 text-[11px] font-medium text-brand-400 hover:underline"
                  >
                    Change
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="forgot-otp"
                      className="block text-xs font-medium text-[var(--text-secondary)]"
                    >
                      6-Digit Verification OTP
                    </label>
                    <span
                      className={`inline-flex items-center gap-1 text-[11px] font-medium ${otpSecondsLeft > 60
                        ? 'text-emerald-400'
                        : otpSecondsLeft > 0
                          ? 'text-amber-400'
                          : 'text-red-400'
                        }`}
                    >
                      <Clock className="h-3 w-3" />
                      {otpSecondsLeft > 0
                        ? `Valid for ${formatSeconds(otpSecondsLeft)}`
                        : 'OTP expired'}
                    </span>
                  </div>

                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                    <input
                      id="forgot-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      placeholder="000000"
                      value={otp}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/\D/g, '').slice(0, 6);
                        setOtp(digits);
                        setErrorMsg(null);
                      }}
                      autoFocus
                      required
                      className="h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-3 text-center font-mono text-lg font-semibold tracking-[0.45em] text-[var(--text-primary)] placeholder:tracking-[0.45em] placeholder:text-[var(--text-muted)]/50 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--text-muted)]">Didn&apos;t receive the code?</span>
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={resendSecondsLeft > 0 || sendOtp.isPending}
                    className="inline-flex items-center gap-1.5 font-medium text-brand-400 hover:text-brand-300 disabled:text-[var(--text-muted)] disabled:cursor-not-allowed transition"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${sendOtp.isPending ? 'animate-spin' : ''}`}
                    />
                    {sendOtp.isPending
                      ? 'Sending OTP...'
                      : resendSecondsLeft > 0
                        ? `Resend OTP in ${resendSecondsLeft}s`
                        : 'Resend OTP'}
                  </button>
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full rounded-lg font-semibold"
                  size="md"
                  disabled={otp.length !== 6 || otpSecondsLeft === 0 || verifyOtp.isPending}
                  loading={verifyOtp.isPending}
                >
                  <span>Verify OTP</span>
                  {!verifyOtp.isPending && <ArrowRight className="h-4 w-4" />}
                </Button>
              </form>
            )}

            {/* STEP 3: New Password & Confirm Password with real-time match check */}
            {step === 'reset' && (
              <form onSubmit={handleResetPassword} className="space-y-4" suppressHydrationWarning>
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    OTP verified for <strong>{normalizedEmail}</strong>
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="new-password"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                    <input
                      id="new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      placeholder="At least 8 characters"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        setErrorMsg(null);
                      }}
                      autoComplete="new-password"
                      autoFocus
                      required
                      className="h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] pl-9 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20"
                    />
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
                      aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                    >
                      {showNewPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="confirm-password"
                    className="block text-xs font-medium text-[var(--text-secondary)]"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
                    <input
                      id="confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        setErrorMsg(null);
                      }}
                      autoComplete="new-password"
                      required
                      className={`h-10 w-full rounded-lg border bg-[var(--bg-elevated)] pl-9 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition focus:ring-2 ${hasConfirmInput
                        ? doPasswordsMatch
                          ? 'border-emerald-500/60 focus:border-emerald-500 focus:ring-emerald-500/20'
                          : 'border-red-500/60 focus:border-red-500 focus:ring-red-500/20'
                        : 'border-[var(--border)] focus:border-brand-500 focus:ring-brand-500/20'
                        }`}
                    />
                    <button
                      type="button"
                      suppressHydrationWarning
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] transition"
                      aria-label={
                        showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                      }
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Real-time password strength & match checks */}
                <div className="rounded-lg border border-[var(--border)] bg-[var(--bg-elevated)] px-3 py-2.5 space-y-1.5 text-[11px]">
                  <div
                    className={`flex items-center gap-1.5 ${isPasswordLengthValid ? 'text-emerald-400' : 'text-[var(--text-muted)]'
                      }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Minimum 8 characters</span>
                  </div>
                  <div
                    className={`flex items-center gap-1.5 ${!hasConfirmInput
                      ? 'text-[var(--text-muted)]'
                      : doPasswordsMatch
                        ? 'text-emerald-400'
                        : 'text-red-400'
                      }`}
                  >
                    {!hasConfirmInput ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : doPasswordsMatch ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span>
                      {!hasConfirmInput
                        ? 'Confirm password matches new password'
                        : doPasswordsMatch
                          ? 'Passwords match'
                          : 'Passwords do not match'}
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="h-10 w-full rounded-lg font-semibold"
                  size="md"
                  disabled={!canResetPassword}
                  loading={resetPassword.isPending}
                >
                  <span>Update Password</span>
                  {!resetPassword.isPending && <ArrowRight className="h-4 w-4" />}
                </Button>
              </form>
            )}

            {/* STEP 4: Completed */}
            {step === 'done' && (
              <div className="space-y-4 py-2 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15 text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Password Updated
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Your password for <strong className="text-[var(--text-primary)]">{normalizedEmail}</strong> has been saved. All previous sessions have been signed out.
                  </p>
                </div>
                <Button
                  type="button"
                  className="h-10 w-full rounded-lg font-semibold"
                  size="md"
                  onClick={() => router.replace('/login')}
                >
                  <span>Continue to Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="border-t border-[var(--border-muted)] pt-3.5 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
              {/* <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Signed JWT OTP Verification (5 min TTL)
              </span> */}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
