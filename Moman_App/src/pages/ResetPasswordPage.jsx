import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Wallet } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { OtpInput } from '../components/ui/OtpInput';
import { authClient } from '../lib/authClient';
import { useAppStore } from '../stores/useAppStore';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const showToast = useAppStore((s) => s.showToast);

  const tokenFromUrl = searchParams.get('token') || '';
  const [step, setStep] = useState(tokenFromUrl ? 'confirm' : 'request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState(tokenFromUrl);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [requestSent, setRequestSent] = useState(false);

  const handleRequestReset = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !email.includes('@')) {
      setError('Masukkan alamat email akun yang valid.');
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
        showToast('Permintaan reset kata sandi dikirim ke email.');
      }
    } catch (err) {
      setError(err?.message || 'Terjadi kesalahan saat meminta reset kata sandi.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmReset = async (e) => {
    e.preventDefault();
    setError('');

    if (!otp.trim()) {
      setError('Masukkan kode OTP 6 digit dari email Anda.');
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
        token: otp.trim(),
      });
      if (res?.error) {
        setError(res.error.message || 'Kode OTP tidak valid atau sudah kedaluwarsa.');
      } else {
        showToast('Kata sandi berhasil diperbarui.');
        navigate('/login', { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Gagal memperbarui kata sandi.');
    } finally {
      setLoading(false);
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
                <h1 className="text-base font-semibold text-ink">Lupa Kata Sandi</h1>
                <p className="text-xs text-ink-muted">
                  Masukkan email untuk menerima kode OTP reset sandi
                </p>
              </div>
            </div>

            {requestSent && (
              <div
                role="status"
                className="mb-4 rounded-md border border-income-line border-l-4 border-l-income bg-income-soft px-3 py-2 text-xs text-income"
              >
                Kode verifikasi telah dikirim ke email Anda. Periksa kotak masuk atau folder spam.
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-md border border-danger-line border-l-4 border-l-danger bg-danger-soft px-3 py-2 text-xs text-danger"
              >
                {error}
              </div>
            )}

            {step === 'request' ? (
              <form onSubmit={handleRequestReset} className="space-y-3.5">
                <Input
                  id="reset-email"
                  label="Email Terdaftar"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                />
                <Button type="submit" size="lg" loading={loading} className="w-full">
                  Kirim Kode OTP ke Email
                </Button>
                <button
                  type="button"
                  onClick={() => setStep('confirm')}
                  className="w-full text-center text-xs font-medium text-brand-link hover:underline"
                >
                  Sudah punya kode OTP
                </button>
              </form>
            ) : (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-ink-secondary">
                    Kode OTP 6 Digit
                  </span>
                  <OtpInput
                    value={otp}
                    onChange={setOtp}
                    disabled={loading}
                  />
                </div>
                <Input
                  id="reset-new-password"
                  label="Kata Sandi Baru"
                  type="password"
                  autoComplete="new-password"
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
                  className="w-full text-center text-xs font-medium text-brand-link hover:underline"
                >
                  Kirim ulang kode OTP
                </button>
              </form>
            )}

            <p className="mt-4 border-t border-line-muted pt-4 text-center text-xs text-ink-secondary">
              <Link to="/login" className="font-medium text-brand-link hover:underline">
                Kembali ke halaman Masuk
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
