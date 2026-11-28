import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, theme } from 'antd';
import AppRouter from '@/router';

export const App: React.FC = () => {
  useEffect(() => {
    // Đảm bảo cố định chế độ sáng (Light Mode) và dọn sạch class dark cũ nếu có
    if (typeof document !== 'undefined') {
      document.documentElement.classList.remove('dark');
      localStorage.removeItem('df_theme');
    }
  }, []);

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.defaultAlgorithm,
        token: {
          colorPrimary: '#0284c7',
          colorPrimaryHover: '#0369a1',
          colorSuccess: '#10b981',
          colorWarning: '#f59e0b',
          colorError: '#ef4444',
          colorBgLayout: '#f8fafc',
          colorBgContainer: '#ffffff',
          colorBorder: '#e2e8f0',
          colorBorderSecondary: '#f1f5f9',
          colorText: '#0f172a',
          colorTextSecondary: '#334155',
          colorTextTertiary: '#94a3b8',
          borderRadius: 8,
          borderRadiusLG: 12,
          boxShadowSecondary: '0 1px 3px rgba(15, 23, 42, 0.05)',
          fontFamily: "'Be Vietnam Pro', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        },
        components: {
          Table: {
            headerBg: '#f1f5f9',
            headerColor: '#64748b',
            rowHoverBg: '#f8fafc',
            borderColor: '#e2e8f0',
          },
          Menu: {
            itemSelectedBg: '#f0f9ff',
            itemSelectedColor: '#0284c7',
            itemHoverBg: '#f8fafc',
            itemColor: '#64748b',
          },
          Card: {
            borderRadiusLG: 12,
          },
          Modal: {
            borderRadiusLG: 12,
          },
        },
      }}
    >
      <BrowserRouter>
        <AppRouter />
      </BrowserRouter>
    </ConfigProvider>
  );
};

export default App;
