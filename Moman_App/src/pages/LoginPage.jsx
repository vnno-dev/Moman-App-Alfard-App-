import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { Wallet } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { authClient } from '../lib/authClient';
import { syncManager } from '../services/syncManager';
import { useAppStore } from '../stores/useAppStore';
import { useAuthStore } from '../stores/useAuthStore';

const loginSchema = z.object({
  email: z.string().trim().email('Masukkan alamat email yang valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
});

export function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);
  const setUser = useAuthStore((s) => s.setUser);
  const [serverError, setServerError] = useState('');
  const errorRef = useRef(null);

  useEffect(() => {
    if (serverError) errorRef.current?.focus();
  }, [serverError]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const result = await authClient.signIn.email({
        email: values.email,
        password: values.password,
      });

      if (result?.error) {
        setServerError(
          result.error.message || 'Email atau kata sandi salah. Silakan coba lagi.'
        );
        return;
      }

      if (result?.data?.twoFactorRedirect) {
        navigate('/otp', {
          replace: true,
          state: { otpPending: true, mode: 'login', email: values.email },
        });
        return;
      }

      const sessionRes = await authClient.getSession();
      if (sessionRes?.data?.user) {
        setUser(sessionRes.data.user);
        await syncManager.syncAfterAuth();
        queryClient.invalidateQueries();
        showToast(`Berhasil masuk sebagai ${sessionRes.data.user.name}.`);
        navigate('/catat', { replace: true });
      } else {
        setServerError(
          'Login berhasil tetapi sesi tidak tersimpan. Pastikan alamat server dan browser menggunakan origin yang sama.'
        );
      }
    } catch (err) {
      setServerError(
        err?.message ||
          'Tidak dapat terhubung ke server. Periksa koneksi atau konfigurasi API.'
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-8">
      <div className="w-full max-w-sm space-y-4">
        <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-[0_1px_3px_rgba(23,32,42,0.06)]">
          <div className="h-1.5 bg-brand" />
          <div className="p-6">
            <div className="mb-5 flex items-center gap-2.5 border-b border-line-muted pb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
                <Wallet className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-base font-semibold text-ink">Masuk ke Moman</h1>
                <p className="text-xs text-ink-muted">
                  Sinkronkan buku kas Anda di semua perangkat
                </p>
              </div>
            </div>

            {serverError && (
              <div
                ref={errorRef}
                tabIndex={-1}
                role="alert"
                className="mb-4 rounded-md border border-danger-line border-l-4 border-l-danger bg-danger-soft px-3 py-2 text-xs text-danger focus:outline-none"
              >
                {serverError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
              <Input
                id="login-email"
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="nama@email.com"
                error={errors.email?.message}
                {...register('email')}
              />

              <Input
                id="login-password"
                label="Kata Sandi"
                type="password"
                autoComplete="current-password"
                placeholder="Minimal 8 karakter"
                error={errors.password?.message}
                {...register('password')}
              />

              <div className="flex justify-end text-xs">
                <Link
                  to="/reset-password"
                  className="font-medium text-brand-link hover:underline"
                >
                  Lupa kata sandi?
                </Link>
              </div>

              <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
                Masuk
              </Button>
            </form>

            <p className="mt-4 border-t border-line-muted pt-4 text-center text-xs text-ink-secondary">
              Belum punya akun?{' '}
              <Link to="/register" className="font-medium text-brand-link hover:underline">
                Buat akun baru
              </Link>
            </p>
          </div>
        </div>

        <p className="text-center text-xs">
          <Link to="/catat" className="text-ink-secondary hover:text-ink hover:underline">
            Lanjut tanpa akun (mode tamu)
          </Link>
        </p>
      </div>
    </div>
  );
}
