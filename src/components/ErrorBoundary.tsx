import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Terjadi gangguan teknis saat memuat halaman.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (parsed?.error?.includes('Missing or insufficient permissions')) {
        readable = `Akses ditolak oleh aturan keamanan database pada operasi ${parsed.operationType || 'data'}. Pastikan akun Google Anda sudah terverifikasi dan memiliki hak akses.`;
      } else if (parsed?.error) {
        readable = parsed.error;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error): void {
    console.error('Uncaught application error:', error);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] px-6 py-12">
          <div className="w-full max-w-md rounded-xl border border-[#DCE2DE] bg-white p-8">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg border border-[#F1D6C9] bg-[#FDF5F2] text-[#A8421B]">
              <AlertCircle className="h-5 w-5" />
            </div>
            <h1 className="font-display-serif text-xl font-semibold text-[#14231D]">
              Tidak dapat memuat data
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#495952]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0E5A3E] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#0A4630]"
            >
              <RefreshCw className="h-4 w-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
