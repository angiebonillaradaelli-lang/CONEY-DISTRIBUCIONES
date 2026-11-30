import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  isQuotaError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '', isQuotaError: false };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let parsedMsg = error.message || 'Ocurrió un error inesperado.';
    let isQuotaError = false;
    try {
      const json = JSON.parse(error.message) as { error?: string };
      if (json && typeof json.error === 'string') {
        parsedMsg = json.error;
      }
    } catch {
      // Not a structured JSON error
    }
    if (parsedMsg.toLowerCase().includes('quota exceeded')) {
      isQuotaError = true;
    }
    return {
      hasError: true,
      message: parsedMsg,
      isQuotaError,
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600 shrink-0">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {this.state.isQuotaError
                    ? 'Límite diario de Firestore alcanzado'
                    : 'Error de sincronización con la base de datos'}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {this.state.isQuotaError
                    ? 'Se alcanzó la cuota gratuita diaria de operaciones en Firestore. El límite se restablecerá mañana.'
                    : 'No se pudo completar la operación en la nube. Verifica tu conexión, permisos de cuenta o recarga la página.'}
                </p>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs font-mono text-slate-600 break-words">
              {this.state.message}
            </div>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-orange-600 text-white text-sm font-medium hover:bg-orange-700 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Recargar aplicación</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
