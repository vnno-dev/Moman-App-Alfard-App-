import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, ShieldCheck, Wallet } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { OtpInput } from '../components/ui/OtpInput';
import { useAppStore } from '../stores/useAppStore';

const MODE_CONFIG = {
  login: {
    title: 'Verifikasi 2 Langkah',
    subtitle: 'Masukkan 6 digit kode OTP yang dikirim ke email Anda untuk menyelesaikan login.',
    submitLabel: 'Verifikasi & Masuk',
    backTo: '/login',
    backLabel: 'Kembali ke halaman Masuk',
  },
  register: {
    title: 'Verifikasi Email Pendaftaran',
    subtitle: 'Masukkan 6 digit kode OTP dari email untuk mengaktifkan akun baru Anda.',
    submitLabel: 'Verifikasi & Aktifkan Akun',
    backTo: '/register',
    backLabel: 'Kembali ke halaman Daftar',
  },
  reset: {
    title: 'Verifikasi Reset Kata Sandi',
    subtitle: 'Masukkan 6 digit kode OTP dari email untuk mengatur kata sandi baru.',
    submitLabel: 'Verifikasi & Simpan Sandi',
    backTo: '/reset-password',
    backLabel: 'Kembali ke Lupa Kata Sandi',
  },
};

function maskEmail(email) {
  if (!email || !email.includes('@')) return email || '';
  const [local, domain] = email.split('@');
  const visible = local.slice(0, 2);
  return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export function OtpPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useAppStore((s) => s.showToast);

  const state = location.state;
  const mode = state?.mode;
  const email = state?.email;
  const isAuthorizedFlow = Boolean(
    state?.otpPending && email && mode && MODE_CONFIG[mode]
  );

  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [countdown, setCountdown] = useState(60);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isAuthorizedFlow || countdown <= 0) return undefined;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [isAuthorizedFlow, countdown]);

  // Halaman OTP tidak bisa diakses langsung tanpa melalui proses Login, Register, atau Lupa Sandi
  if (!isAuthorizedFlow) {
    return <Navigate to="/login" replace />;
  }

  const config = MODE_CONFIG[mode];

  const handleResend = async () => {
    if (countdown > 0) return;
    setError('');
    setOtp('');
    setCountdown(60);
    showToast('Mengirim ulang kode OTP ke email (menunggu integrasi backend).', 'warning');
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');

    if (otp.length !== 6) {
      setError('Masukkan lengkap 6 digit kode OTP.');
      return;
    }
    if (mode === 'reset' && newPassword.length < 8) {
      setError('Kata sandi baru minimal 8 karakter.');
      return;
    }

    setLoading(true);
    try {
      // Titik verifikasi ke backend OTP (AWS Notify / SNS / SMTP).
      // Jika OTP salah atau gagal terkirim, proses login/register tidak dilanjutkan.
      setError(
        'Verifikasi OTP gagal: endpoint backend OTP belum terhubung ke layanan pengiriman email.'
      );
    } finally {
      setLoading(false);
    }
  };

  const formattedTimer = `00:${String(countdown).padStart(2, '0')}`;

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
                <h1 className="text-base font-semibold text-ink">{config.title}</h1>
                <p className="text-xs text-ink-muted">{config.subtitle}</p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-md border border-danger-line border-l-4 border-l-danger bg-danger-soft px-3 py-2 text-xs text-danger"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleVerify} className="space-y-4">
              <div className="flex items-center gap-2.5 rounded-lg border border-line-muted bg-canvas px-3 py-2.5">
                <Mail className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-[11px] text-ink-muted">Kode OTP dikirim ke email</p>
                  <p className="truncate text-xs font-semibold text-ink">
                    {maskEmail(email)}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-secondary">Kode OTP 6 Digit</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                    <ShieldCheck className="h-3.5 w-3.5 text-income" aria-hidden="true" />
                    Berlaku 5 menit
                  </span>
                </div>
                <OtpInput
                  value={otp}
                  onChange={(val) => {
                    setOtp(val);
                    if (error) setError('');
                  }}
                  disabled={loading}
                />
              </div>

              {mode === 'reset' && (
                <Input
                  id="otp-new-password"
                  label="Kata Sandi Baru"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 8 karakter"
                />
              )}

              <Button
                type="submit"
                size="lg"
                loading={loading}
                disabled={otp.length !== 6}
                className="w-full"
              >
                {config.submitLabel}
              </Button>

              <div className="text-center text-xs text-ink-secondary">
                {countdown > 0 ? (
                  <span className="tabular-nums text-ink-muted">
                    Kirim ulang kode dalam {formattedTimer}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={handleResend}
                    className="font-medium text-brand-link hover:underline"
                  >
                    Kirim ulang kode OTP
                  </button>
                )}
              </div>
            </form>

            <p className="mt-4 border-t border-line-muted pt-4 text-center text-xs text-ink-secondary">
              <button
                type="button"
                onClick={() => navigate(config.backTo, { replace: true })}
                className="inline-flex items-center gap-1 font-medium text-brand-link hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{config.backLabel}</span>
              </button>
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
