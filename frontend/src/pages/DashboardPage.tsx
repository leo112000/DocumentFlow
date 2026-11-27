import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Col, Row, Statistic, Tag, Typography } from 'antd';
import {
  ApartmentOutlined,
  AppstoreOutlined,
  ArrowRightOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  FileTextOutlined,
  InboxOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import { documentService, type DashboardStatsDto } from '@/services/documentService';
import { useRoleStore } from '@/stores/useRoleStore';
import { useOrganizationUnitStore } from '@/stores/useOrganizationUnitStore';
import { useSessionStore } from '@/stores/useSessionStore';
import { useTenantStore } from '@/stores/useTenantStore';
import { useUserStore } from '@/stores/useUserStore';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const currentLogin = useSessionStore((s) => s.currentLogin);
  const { users, fetchUsers } = useUserStore();
  const { roles, fetchRoles } = useRoleStore();
  const { units, fetchUnits } = useOrganizationUnitStore();
  const { tenants, fetchTenants } = useTenantStore();
  const [docStats, setDocStats] = useState<DashboardStatsDto | null>(null);

  useEffect(() => {
    if (isGranted(PermissionNames.DocumentFlow_Documents)) {
      documentService
        .getDashboardStats()
        .then(setDocStats)
        .catch(() => {
          // Non-blocking dashboard stats
        });
    }
    if (isGranted(PermissionNames.Pages_Users)) {
      fetchUsers({ skipCount: 0, maxResultCount: 1 });
    }
    if (isGranted(PermissionNames.Pages_Roles)) {
      fetchRoles({ skipCount: 0, maxResultCount: 1 });
    }
    if (isGranted(PermissionNames.Pages_OrganizationUnits)) {
      fetchUnits();
    }
    if (isGranted(PermissionNames.Pages_Tenants)) {
      fetchTenants({ skipCount: 0, maxResultCount: 1 });
    }
  }, [fetchRoles, fetchTenants, fetchUnits, fetchUsers]);

  return (
    <div className="space-y-6">
      <div className="df-card flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div>
          <Typography.Title level={3} className="!mb-1 !text-[#1C1917]">
            Welcome back, {currentLogin?.user?.name || 'Admin'}
          </Typography.Title>
          <Typography.Text className="text-sm text-[#57534E]">
            DocumentFlow — Enterprise Document &amp; Dynamic Approval Workflow Platform
          </Typography.Text>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D1FAE5] bg-[#ECFDF5] px-2.5 py-1 text-xs font-medium text-[#065F46]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#059669]" />
            System Online
          </span>
          {isGranted(PermissionNames.DocumentFlow_Documents) && (
            <Button type="primary" onClick={() => navigate('/documents')}>
              {L('DocumentListTitle')}
            </Button>
          )}
        </div>
      </div>

      {isGranted(PermissionNames.DocumentFlow_Documents) && (
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              onClick={() => navigate('/pending-tasks')}
              className="rounded-xl border-slate-200 shadow-sm transition hover:border-indigo-300"
            >
              <Statistic
                title={<span className="font-medium text-slate-500">{L('MyPendingCount')}</span>}
                value={docStats?.myPendingTaskCount ?? 0}
                prefix={<InboxOutlined className="mr-1 text-amber-600" />}
              />
              <div className="mt-3 flex items-center text-xs font-medium text-amber-600">
                {L('PendingTasksTitle')} <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              onClick={() => navigate('/documents')}
              className="rounded-xl border-slate-200 shadow-sm transition hover:border-indigo-300"
            >
              <Statistic
                title={<span className="font-medium text-slate-500">{L('TotalDocuments')}</span>}
                value={docStats?.totalDocuments ?? 0}
                prefix={<FileTextOutlined className="mr-1 text-indigo-600" />}
              />
              <div className="mt-3 flex items-center text-xs font-medium text-indigo-600">
                {L('DocumentListTitle')} <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              onClick={() => navigate('/documents')}
              className="rounded-xl border-slate-200 shadow-sm transition hover:border-indigo-300"
            >
              <Statistic
                title={<span className="font-medium text-slate-500">{L('InProgressDocuments')}</span>}
                value={docStats?.inProgressCount ?? 0}
                prefix={<ClockCircleOutlined className="mr-1 text-blue-600" />}
              />
              <div className="mt-3 flex items-center text-xs font-medium text-blue-600">
                {L('DocumentListTitle')} <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              onClick={() => navigate('/documents')}
              className="rounded-xl border-slate-200 shadow-sm transition hover:border-indigo-300"
            >
              <Statistic
                title={<span className="font-medium text-slate-500">{L('ApprovedDocuments')}</span>}
                value={docStats?.approvedCount ?? 0}
                prefix={<CheckCircleOutlined className="mr-1 text-emerald-600" />}
              />
              <div className="mt-3 flex items-center text-xs font-medium text-emerald-600">
                {L('RejectedDocuments')}: {docStats?.rejectedCount ?? 0}{' '}
                <CloseCircleOutlined className="ml-1 text-rose-500" />
              </div>
            </Card>
          </Col>
        </Row>
      )}

      <Row gutter={[16, 16]}>
        {isGranted(PermissionNames.Pages_Users) && (
          <Col xs={24} sm={12} lg={8}>
            <Card
              hoverable
              onClick={() => navigate('/users')}
              className="rounded-xl border-slate-200 shadow-sm transition hover:border-indigo-300"
            >
              <Statistic
                title={<span className="font-medium text-slate-500">Total Users</span>}
                value={users.totalCount}
                prefix={<TeamOutlined className="mr-1 text-indigo-600" />}
              />
              <div className="mt-3 flex items-center text-xs font-medium text-indigo-600">
                Manage Users <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>
        )}

        {isGranted(PermissionNames.Pages_Roles) && (
          <Col xs={24} sm={12} lg={8}>
            <Card
              hoverable
              onClick={() => navigate('/roles')}
              className="rounded-xl border-slate-200 shadow-sm transition hover:border-indigo-300"
            >
              <Statistic
                title={<span className="font-medium text-slate-500">Roles &amp; Permissions</span>}
                value={roles.totalCount}
                prefix={<SafetyCertificateOutlined className="mr-1 text-emerald-600" />}
              />
              <div className="mt-3 flex items-center text-xs font-medium text-emerald-600">
                Manage Roles <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>
        )}

        {isGranted(PermissionNames.Pages_OrganizationUnits) && (
          <Col xs={24} sm={12} lg={8}>
            <Card
              hoverable
              onClick={() => navigate('/organization-units')}
              className="rounded-xl border-slate-200 shadow-sm transition hover:border-indigo-300"
            >
              <Statistic
                title={<span className="font-medium text-slate-500">Organization Units</span>}
                value={units.length}
                prefix={<ApartmentOutlined className="mr-1 text-indigo-600" />}
              />
              <div className="mt-3 flex items-center text-xs font-medium text-indigo-600">
                Manage Department Tree <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>
        )}

        {isGranted(PermissionNames.Pages_Tenants) && (
          <Col xs={24} sm={12} lg={8}>
            <Card
              hoverable
              onClick={() => navigate('/tenants')}
              className="rounded-xl border-slate-200 shadow-sm transition hover:border-indigo-300"
            >
              <Statistic
                title={<span className="font-medium text-slate-500">Active Tenants</span>}
                value={tenants.totalCount}
                prefix={<AppstoreOutlined className="mr-1 text-amber-600" />}
              />
              <div className="mt-3 flex items-center text-xs font-medium text-amber-600">
                Manage Tenants <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>
        )}
      </Row>

      <Card title="Platform Architecture" className="rounded-xl border-slate-200 shadow-sm">
        <Row gutter={[16, 16]}>
          <Col xs={24} md={8}>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <ApartmentOutlined className="mb-2 text-xl text-indigo-600" />
              <div className="font-semibold text-slate-800">Organization &amp; RBAC</div>
              <p className="mt-1 text-xs text-slate-500">
                Users, Roles, Permissions &amp; Multi-Tenancy connected directly to ASP.NET Boilerplate.
              </p>
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <FileTextOutlined className="mb-2 text-xl text-emerald-600" />
              <div className="font-semibold text-slate-800">Dynamic Forms (Next)</div>
              <p className="mt-1 text-xs text-slate-500">
                Ready for configurable form schemas, conditional visibility, and version pinning.
              </p>
            </div>
          </Col>
          <Col xs={24} md={8}>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
              <SafetyCertificateOutlined className="mb-2 text-xl text-amber-600" />
              <div className="font-semibold text-slate-800">Approval Engine (Next)</div>
              <p className="mt-1 text-xs text-slate-500">
                Sequential, parallel, and conditional branching workflows with audit history.
              </p>
            </div>
          </Col>
        </Row>
        <div className="mt-4 flex justify-end">
          <Button type="default" onClick={() => navigate('/about')}>
            View System Info
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default DashboardPage;
