import React from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface RuntimeBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class RuntimeBoundary extends React.Component<
  {children: React.ReactNode},
  RuntimeBoundaryState
> {
  state: RuntimeBoundaryState = {hasError: false, errorMessage: ''};

  static getDerivedStateFromError(error: Error): RuntimeBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'حدث خطأ غير معروف أثناء تشغيل الواجهة.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Recovery DZ runtime render error:', error, info.componentStack);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <main
          dir="rtl"
          lang="ar"
          style={{
            minHeight: '100vh',
            display: 'grid',
            placeItems: 'center',
            padding: '24px',
            boxSizing: 'border-box',
            background: '#f3f8f7',
            color: '#0c2b3c',
            fontFamily: 'system-ui, sans-serif',
          }}
        >
          <section
            style={{
              width: '100%',
              maxWidth: '560px',
              padding: '24px',
              border: '1px solid #dce8e7',
              borderRadius: '20px',
              background: '#fff',
              boxShadow: '0 12px 40px -24px rgba(9,48,55,.35)',
            }}
          >
            <h1 style={{marginTop: 0, color: '#0d6241'}}>تعذر تشغيل واجهة Recovery DZ</h1>
            <p>لم تعد الصفحة بيضاء؛ تم التقاط خطأ تشغيل الواجهة. أعد تحميل الصفحة، وإذا استمر الخطأ أرسل نص التفاصيل أدناه لفحصه.</p>
            <pre
              dir="ltr"
              style={{
                whiteSpace: 'pre-wrap',
                overflowWrap: 'anywhere',
                padding: '12px',
                borderRadius: '10px',
                background: '#f4f7f8',
                color: '#8b2c2c',
                fontSize: '13px',
              }}
            >
              {this.state.errorMessage}
            </pre>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                border: 0,
                borderRadius: '10px',
                padding: '12px 18px',
                background: '#0d6241',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              إعادة تحميل الصفحة
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Missing #root element in index.html');
}

createRoot(rootElement).render(
  <RuntimeBoundary>
    <App />
  </RuntimeBoundary>,
);
