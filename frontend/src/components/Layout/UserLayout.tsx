import React from 'react';
import { Outlet } from 'react-router-dom';
import { FileDoneOutlined } from '@ant-design/icons';

export const UserLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30">
          <FileDoneOutlined className="text-2xl" />
        </div>
        <div>
          <h1 className="m-0 text-2xl font-bold tracking-tight text-white">DocumentFlow</h1>
          <p className="m-0 text-xs text-indigo-200">Enterprise Document &amp; Approval Platform</p>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md">
        <Outlet />
      </div>

      <p className="mt-8 text-center text-xs text-slate-400">
        DocumentFlow &copy; {new Date().getFullYear()} — ASP.NET Boilerplate + React Vite
      </p>
    </div>
  );
};

export default UserLayout;
