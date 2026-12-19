import { useState } from 'react';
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
  email: z.string().email('Masukkan alamat email yang valid'),
  password: z.string().min(8, 'Kata sandi minimal 8 karakter'),
});

export function LoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const showToast = useAppStore((s) => s.showToast);
  const setUser = useAuthStore((s) => s.setUser);
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values) => {
    setServerError('');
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

    const sessionRes = await authClient.getSession();
    if (sessionRes?.data?.user) {
      setUser(sessionRes.data.user);
      await syncManager.syncAfterAuth();
      queryClient.invalidateQueries();
      showToast(`Berhasil masuk sebagai ${sessionRes.data.user.name}.`);
      navigate('/catat', { replace: true });
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6F8] px-4 py-8">
      <div className="w-full max-w-sm space-y-4">
        <div className="rounded-lg border border-[#D5DCE4] bg-white p-6">
          <div className="mb-5 flex items-center gap-2.5 border-b border-[#E6EBF0] pb-4">
            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#1E3A5F] text-white">
              <Wallet className="h-4 w-4" strokeWidth={2} />
            </div>
            <div>
              <h1 className="text-base font-semibold text-[#17202A]">Masuk ke Moman</h1>
              <p className="text-xs text-[#64748B]">Catatan keuangan pribadi</p>
            </div>
          </div>

          {serverError && (
            <div className="mb-4 rounded-md border border-[#E5A4A4] border-l-4 border-l-[#991B1B] bg-[#FDECEC] px-3 py-2 text-xs text-[#991B1B]">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <Input
              id="login-email"
              label="Email"
              type="email"
              placeholder="nama@email.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              id="login-password"
              label="Kata Sandi"
              type="password"
              placeholder="Minimal 8 karakter"
              error={errors.password?.message}
              {...register('password')}
            />

            <div className="flex justify-end">
              <Link
                to="/reset-password"
                className="text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Lupa kata sandi?
              </Link>
            </div>

            <Button type="submit" size="lg" loading={isSubmitting} className="w-full">
              Masuk
            </Button>
          </form>

          <p className="mt-4 border-t border-[#E6EBF0] pt-4 text-center text-xs text-[#475569]">
            Belum punya akun?{' '}
            <Link to="/register" className="font-medium text-[#1D4ED8] hover:underline">
              Buat akun baru
            </Link>
          </p>
        </div>

        <p className="text-center text-xs">
          <Link to="/catat" className="text-[#475569] hover:text-[#17202A] hover:underline">
            Kembali ke halaman Catat
          </Link>
        </p>
      </div>
    </div>
  );
}
