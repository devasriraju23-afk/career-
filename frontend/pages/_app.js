import '../styles/globals.css';
import { AuthProvider } from '../components/AuthContext';
import { Toaster } from 'react-hot-toast';

export default function App({ Component, pageProps }) {
  return (
    <AuthProvider>
      <Component {...pageProps} />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1a1a2e',
            color: '#f1f1f5',
            border: '1px solid rgba(99,102,241,0.3)',
            borderRadius: '12px',
            fontFamily: 'var(--font-body)',
            fontSize: '14px',
          },
          success: {
            iconTheme: { primary: '#6366f1', secondary: '#0a0a14' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#0a0a14' },
          },
        }}
      />
    </AuthProvider>
  );
}
