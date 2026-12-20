import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { useStore } from './store/store';
import './index.css';

// Sample data is generated relative to today. If the saved copy is from an
// earlier month, rebuild it so the "current period" and deadlines stay live.
const s = useStore.getState();
const month = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;
if (month(new Date(s.seededAt)) !== month(new Date())) s.resetDemo();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
