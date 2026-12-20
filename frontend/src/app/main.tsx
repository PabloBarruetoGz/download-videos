import React from 'react';
import ReactDOM from 'react-dom/client';
import { ErrorBoundary } from '@/observability/ErrorBoundary';
import { installGlobalReporting } from '@/observability/telemetry';
import { App } from './App';
import '@/styles/global.css';

installGlobalReporting();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <ErrorBoundary><App /></ErrorBoundary>
  </React.StrictMode>,
);
