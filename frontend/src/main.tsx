import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App';
import '@/index.css';
import { deepExtend, getAbp, setDefaultLocalizationCookie } from '@/lib/abpUtility';
import { abpUserConfigurationService } from '@/services/abpServices';

setDefaultLocalizationCookie();

async function bootstrap() {
  try {
    const config = await abpUserConfigurationService.getAll();
    const abp = getAbp();
    if (abp && config) {
      deepExtend(abp, config);
    }
  } catch (err) {
    console.error('Failed to load AbpUserConfiguration:', err);
  }

  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

bootstrap();
