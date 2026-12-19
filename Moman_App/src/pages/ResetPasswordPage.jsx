import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { authClient } from '../lib/authClient';
import { useAppStore } from '../stores/useAppStore';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const showToast = useAppStore((s) => s.showToast);

  const tokenFromUrl = searchParams.get('token') || '';
  const [step, setStep] = useState(tokenFromUrl ? 'confirm' : 'request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [requestSent, setRequestSent] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Masukkan email akun Anda.');
      return;
    }

    setLoading(true);
    try {
      const resetFn = authClient.forgetPassword || authClient.requestPasswordReset;
      const res = await resetFn({
        email: email.trim(),
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (res?.error) {
        setError(res.error.message || 'Gagal mengirim permintaan reset kata sandi.');
      } else {
        setRequestSent(true);
        setStep('confirm');
        showToast('Token reset kata sandi dikirim ke log server.');
      }
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat meminta reset password.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setError('');

    if (!token.trim()) {
      setError('Masukkan token reset dari email atau log server.');
      return;
    }
    if (newPassword.length < 8) {
      setError('Kata sandi baru minimal 8 karakter.');
      return;
    }

    setLoading(true);
    try {
      const res = await authClient.resetPassword({
        newPassword,
        token: token.trim(),
      });
      if (res?.error) {
        setError(res.error.message || 'Token tidak valid atau sudah kedaluwarsa.');
      } else {
        showToast('Kata sandi berhasil diperbarui.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Gagal memperbarui kata sandi.');
    } finally {
      setLoading(false);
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
              <h1 className="text-base font-semibold text-[#17202A]">Reset Kata Sandi</h1>
              <p className="text-xs text-[#64748B]">Pulihkan akses akun Moman</p>
            </div>
          </div>

          {requestSent && (
            <div className="mb-4 rounded-md border border-[#B8DFC0] border-l-4 border-l-[#166534] bg-[#ECF7EE] px-3 py-2 text-xs text-[#166534]">
              Permintaan terkirim. Pada mode localhost, salin token atau buka tautan yang
              tercetak di log server backend.
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-md border border-[#E5A4A4] border-l-4 border-l-[#991B1B] bg-[#FDECEC] px-3 py-2 text-xs text-[#991B1B]">
              {error}
            </div>
          )}

          {step === 'request' ? (
            <form onSubmit={handleRequestReset} className="space-y-3.5">
              <Input
                id="reset-email"
                label="Email Terdaftar"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
              />
              <Button type="submit" size="lg" loading={loading} className="w-full">
                Kirim Tautan Reset
              </Button>
              <button
                type="button"
                onClick={() => setStep('confirm')}
                className="w-full text-center text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Sudah punya token reset
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirmReset} className="space-y-3.5">
              <Input
                id="reset-token"
                label="Token Reset Password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Tempel token reset"
              />
              <Input
                id="reset-new-password"
                label="Kata Sandi Baru"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 8 karakter"
              />
              <Button type="submit" size="lg" loading={loading} className="w-full">
                Simpan Kata Sandi Baru
              </Button>
              <button
                type="button"
                onClick={() => setStep('request')}
                className="w-full text-center text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Minta token ulang
              </button>
            </form>
          )}

          <p className="mt-4 border-t border-[#E6EBF0] pt-4 text-center text-xs text-[#475569]">
            <Link to="/login" className="font-medium text-[#1D4ED8] hover:underline">
              Kembali ke halaman Masuk
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
