import { FormEvent, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Copy,
  KeyRound,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { CONEY_LOGO_PATH } from '../data/initialData';
import {
  auth,
  googleProvider,
  sendEmailVerification,
  signInWithPopup,
  signOut,
} from '../firebase';
import { CorporateSession } from '../hooks/useCommercialStore';

interface AuthGateViewProps {
  user: User | null;
  onUserReloaded: () => void;
  onCorporateLogin: (session: CorporateSession) => void;
}

interface CorporateStatus {
  configured: boolean;
  defaultSuggestedEmail: string;
  configuredEmailHint: string | null;
}

export function AuthGateView({
  user,
  onUserReloaded,
  onCorporateLogin,
}: AuthGateViewProps) {
  const [statusLoading, setStatusLoading] = useState(true);
  const [corpStatus, setCorpStatus] = useState<CorporateStatus>({
    configured: false,
    defaultSuggestedEmail: 'ventas@jugueteriasconey.pe',
    configuredEmailHint: null,
  });

  const [displayName, setDisplayName] = useState('Jugueterías Coney · Chiclayo');
  const [email, setEmail] = useState('ventas@jugueteriasconey.pe');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const shareUrl =
    typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/corporate-auth/status');
        if (res.ok) {
          const data = (await res.json()) as CorporateStatus;
          if (!cancelled) {
            setCorpStatus(data);
            setEmail(
              data.configuredEmailHint ||
                data.defaultSuggestedEmail ||
                'ventas@jugueteriasconey.pe'
            );
          }
        }
      } catch {
        // Keep defaults
      } finally {
        if (!cancelled) setStatusLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleCopyShareUrl = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  // If a Firebase email/password user happened to sign in without verifying, keep verification UI
  if (user && !user.emailVerified) {
    const handleCheckVerified = async () => {
      setLoading(true);
      setErrorMsg(null);
      setInfoMsg(null);
      try {
        await user.reload();
        if (auth.currentUser?.emailVerified) {
          await auth.currentUser.getIdToken(true);
          onUserReloaded();
        } else {
          setErrorMsg(
            'Tu correo aún figura como no verificado. Revisa tu bandeja de entrada o usa el acceso corporativo.'
          );
        }
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'Error al verificar correo.'
        );
      } finally {
        setLoading(false);
      }
    };

    const handleResendVerification = async () => {
      setLoading(true);
      setErrorMsg(null);
      setInfoMsg(null);
      try {
        await sendEmailVerification(user);
        setInfoMsg(
          `Enviamos un nuevo enlace de verificación a ${user.email}.`
        );
      } catch (err) {
        setErrorMsg(
          err instanceof Error ? err.message : 'No se pudo reenviar el correo.'
        );
      } finally {
        setLoading(false);
      }
    };

    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3.5">
            <div className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 bg-white p-1 flex items-center justify-center">
              <img
                src={CONEY_LOGO_PATH}
                alt="Logo Jugueterías Coney"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-slate-900">
                Verifica tu correo electrónico
              </h1>
              <p className="text-xs text-slate-500">
                Jugueterías Coney · Chiclayo
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-1.5 text-sm text-amber-900">
            <p className="font-medium">
              Cuenta: <span className="font-mono">{user.email}</span>
            </p>
            <p className="text-xs text-amber-800 leading-relaxed">
              Esta cuenta requiere confirmar el enlace enviado al correo, o
              puedes volver para ingresar con tu correo corporativo ficticio.
            </p>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-700 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={handleCheckVerified}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 disabled:opacity-60 transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Ya verifiqué mi correo · Continuar</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleResendVerification}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              <Mail className="h-4 w-4 text-slate-400" />
              <span>Reenviar enlace de verificación</span>
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => signOut(auth)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Volver al acceso corporativo</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleCorporateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMsg('Ingresa un correo corporativo válido (ej. ventas@jugueteriasconey.pe).');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = corpStatus.configured
        ? '/api/corporate-auth/login'
        : '/api/corporate-auth/setup';

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          displayName: displayName.trim(),
        }),
      });

      const data = (await res.json()) as {
        token?: string;
        user?: { email: string; displayName: string };
        error?: string;
      };

      if (!res.ok || !data.token || !data.user) {
        setErrorMsg(data.error || 'No se pudo iniciar sesión.');
        if (res.status === 409) {
          setCorpStatus((prev) => ({ ...prev, configured: true }));
        }
        return;
      }

      onCorporateLogin({
        token: data.token,
        email: data.user.email,
        displayName: data.user.displayName,
      });
    } catch {
      setErrorMsg('Error de conexión con el servidor. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: string }).code)
          : '';
      if (code === 'auth/popup-blocked') {
        setErrorMsg(
          'Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes o ingresa con tu correo corporativo arriba.'
        );
      } else if (code !== 'auth/popup-closed-by-user') {
        setErrorMsg(
          err instanceof Error ? err.message : 'No se pudo ingresar con Google.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 rounded-xl border border-slate-200 bg-white p-1.5 flex items-center justify-center">
              <img
                src={CONEY_LOGO_PATH}
                alt="Logo Jugueterías Coney - 11 años en Chiclayo"
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-orange-700">
                11 años en Chiclayo · Mayor y Menor
              </p>
              <h1 className="font-display text-xl font-bold text-slate-900">
                Jugueterías Coney
              </h1>
              <p className="text-xs text-slate-500">
                Acceso corporativo con correo y contraseña
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-orange-50/80 border border-orange-200 p-3.5 flex items-start gap-2.5 text-xs text-orange-950">
            <Building2 className="h-4 w-4 text-orange-700 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-semibold">
                {statusLoading
                  ? 'Verificando acceso corporativo...'
                  : corpStatus.configured
                    ? 'Acceso Corporativo Configurado'
                    : 'Configuración Inicial: Correo Corporativo Ficticio'}
              </p>
              <p className="text-orange-900/80 leading-relaxed">
                {corpStatus.configured
                  ? `Ingresa con el correo corporativo (${corpStatus.configuredEmailHint ?? 'ventas@jugueteriasconey.pe'}) y tu contraseña.`
                  : 'Define el correo corporativo ficticio (ej. ventas@jugueteriasconey.pe) y la contraseña de ingreso. No requiere verificación en bandeja de correo.'}
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-700 flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleCorporateSubmit} className="space-y-4">
            {!corpStatus.configured && (
              <div>
                <label
                  htmlFor="corp-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Nombre de tienda o responsable
                </label>
                <input
                  id="corp-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={120}
                  placeholder="Jugueterías Coney · Chiclayo"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/15"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="corp-email"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Correo corporativo
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="corp-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={254}
                  placeholder="ventas@jugueteriasconey.pe"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/15"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="corp-password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                {corpStatus.configured
                  ? 'Contraseña corporativa'
                  : 'Crear contraseña corporativa (mín. 6 caracteres)'}
              </label>
              <div className="relative">
                <KeyRound className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="corp-password"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-orange-600 focus:ring-2 focus:ring-orange-600/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || statusLoading}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 active:bg-orange-800 disabled:opacity-60 transition-colors"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {loading
                  ? 'Ingresando...'
                  : corpStatus.configured
                    ? 'Ingresar con correo corporativo'
                    : 'Guardar correo corporativo e ingresar'}
              </span>
            </button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-white px-2.5 text-slate-400">
                o sincronización con Google Cloud
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleLogin}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            <span>Continuar con Google</span>
          </button>
        </div>

        {shareUrl && (
          <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">
                Enlace de acceso del aplicativo
              </p>
              <p className="text-xs font-mono text-slate-700 truncate">
                {shareUrl}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 shrink-0"
            >
              {copiedLink ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Copiado</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
