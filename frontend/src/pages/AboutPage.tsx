import React from 'react';
import { Card, Descriptions, Tag, Typography } from 'antd';
import { useSessionStore } from '@/stores/useSessionStore';

export const AboutPage: React.FC = () => {
  const currentLogin = useSessionStore((s) => s.currentLogin);

  return (
    <Card className="rounded-xl border-slate-200 shadow-sm">
      <Typography.Title level={4} className="!mb-2">
        About DocumentFlow
      </Typography.Title>
      <Typography.Paragraph className="text-slate-600">
        Enterprise Document &amp; Dynamic Approval Workflow Management System built on ASP.NET Boilerplate (.NET 9) and React + Vite + Ant Design + Tailwind CSS + Zustand.
      </Typography.Paragraph>

      <Descriptions bordered column={1} size="small" className="mt-4">
        <Descriptions.Item label="Backend Version">
          <Tag color="indigo">{currentLogin?.application?.version || '1.0.0'}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label="Frontend Stack">
          React 18 + Vite + TypeScript + Ant Design v5 + Tailwind CSS + Zustand
        </Descriptions.Item>
        <Descriptions.Item label="Current User">
          {currentLogin?.user ? `${currentLogin.user.name} ${currentLogin.user.surname} (${currentLogin.user.userName})` : 'Guest'}
        </Descriptions.Item>
        <Descriptions.Item label="Tenant">
          {currentLogin?.tenant ? currentLogin.tenant.tenancyName : 'Host'}
        </Descriptions.Item>
      </Descriptions>
    </Card>
  );
};

export default AboutPage;
