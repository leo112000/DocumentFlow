import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Result } from 'antd';

export const ExceptionPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const type = searchParams.get('type') || '404';

  const statusMap: Record<string, { status: '403' | '404' | '500'; title: string; subTitle: string }> = {
    '401': {
      status: '403',
      title: '401 Unauthorized',
      subTitle: 'Sorry, you are not authorized to access this page.',
    },
    '404': {
      status: '404',
      title: '404 Not Found',
      subTitle: 'Sorry, the page you visited does not exist.',
    },
    '500': {
      status: '500',
      title: '500 Server Error',
      subTitle: 'Sorry, something went wrong on the server.',
    },
  };

  const info = statusMap[type] || statusMap['404'];

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Result
        status={info.status}
        title={info.title}
        subTitle={info.subTitle}
        extra={
          <Button type="primary" onClick={() => navigate('/dashboard')}>
            Back to Dashboard
          </Button>
        }
      />
    </div>
  );
};

export default ExceptionPage;
