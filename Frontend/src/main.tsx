import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider } from './contexts/AuthContext';
import { hydrate } from './services/storage';

const container = document.getElementById('root');
const root = createRoot(container!);

const boot = async () => {
  try {
    await hydrate();
  } catch (err) {
    console.warn('[main] Falha ao hidratar o storage', err);
  }
  root.render(
    <React.StrictMode>
      <AuthProvider>
        <App />
      </AuthProvider>
    </React.StrictMode>
  );
};

boot();