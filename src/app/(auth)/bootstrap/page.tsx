'use client';

import { CompanyRole, Seniority } from '@/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import toast from 'react-hot-toast';
import { AuthBackdrop3D } from '../../../modules/galaxy-3d/AuthBackdrop3D';
import { useBootstrapAdmin } from '../../../shared/api/queries';
import { BrandLogo } from '../../../shared/components/ui/brand-logo';
import { Button } from '../../../shared/components/ui/button';
import { Input } from '../../../shared/components/ui/input';

export default function BootstrapPage() {
  const router = useRouter();
  const bootstrap = useBootstrapAdmin();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyRole, setCompanyRole] = useState<CompanyRole>(CompanyRole.SUPER_ADMIN);
  const [department, setDepartment] = useState('Engineering');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await bootstrap.mutateAsync({
        fullName,
        email,
        password,
        companyRole,
        department,
        seniority: Seniority.PRINCIPAL,
        dailyCapacityHours: 8,
        avatarColor: '#6366f1',
      });
      toast.success('Super Admin created! Sign in now.');
      router.replace('/login');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: { message?: string } } } })?.response?.data
        ?.error?.message;
      toast.error(msg ?? 'Bootstrap failed');
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4 overflow-hidden">
      <AuthBackdrop3D />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)]/95 backdrop-blur-xl shadow-modal">
        <div className="h-1 w-full bg-gradient-to-r from-[#2563eb] via-[#0ea5e9] to-[#14b8a6]" />
        <div className="p-6 sm:p-7">
          <div className="mb-6 flex flex-col items-center text-center">
            <BrandLogo variant="full" size={48} className="mb-3" />
            <h1 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
              Bootstrap Super Admin
            </h1>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Initialize the root organizational workspace and credentials
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" suppressHydrationWarning>
          <Input
            label="Full Name"
            placeholder="Ada Lovelace"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Input
            label="Admin Email Address"
            type="email"
            placeholder="admin@company.dev"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <Input
            label="Root Password (min 8 chars)"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Role</label>
              <select
                value={companyRole}
                onChange={(e) => setCompanyRole(e.target.value as CompanyRole)}
                suppressHydrationWarning
                className="w-full rounded-md border border-[var(--border)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none focus:border-brand-500"
              >
                {Object.values(CompanyRole).map((r) => (
                  <option key={r} value={r}>
                    {r.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            />
          </div>

          <Button type="submit" className="w-full" size="md" loading={bootstrap.isPending}>
            Initialize Workspace
          </Button>
        </form>

        <div className="mt-4 text-center text-xs text-[var(--text-muted)]">
          Already initialized?{' '}
          <Link href="/login" className="font-medium text-brand-400 hover:underline">
            Back to Sign In
          </Link>
        </div>
        </div>
      </div>
    </div>
  );
}
