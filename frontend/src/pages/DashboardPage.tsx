import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Col, Row, Typography } from 'antd';
import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  InboxOutlined,
  PlusOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill, { documentStatusToTone } from '@/components/Common/StatusPill';
import DocumentDetailModal from '@/components/Documents/DocumentDetailModal';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import { formatVietnameseNumber } from '@/lib/formatUtility';
import { DocumentStatus, DocumentStatusKey } from '@/lib/enum';
import {
  documentService,
  type DashboardStatsDto,
  type DocumentDetailDto,
  type DocumentDto,
  type PendingTaskDto,
} from '@/services/documentService';
import { useSessionStore } from '@/stores/useSessionStore';

const SparkBars: React.FC<{ color: string; heights: number[] }> = ({ color, heights }) => (
  <div className="mt-3 hidden h-7 items-end gap-1.5 sm:flex" aria-hidden="true">
    {heights.map((h, i) => (
      <span
        key={i}
        className="w-1.5 rounded-t-sm"
        style={{ height: `${h}%`, backgroundColor: color, opacity: 0.85 }}
      />
    ))}
  </div>
);

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const currentLogin = useSessionStore((s) => s.currentLogin);

  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<DashboardStatsDto | null>(null);
  const [pendingTasks, setPendingTasks] = useState<PendingTaskDto[]>([]);
  const [recentDocs, setRecentDocs] = useState<DocumentDto[]>([]);
  const [detailDoc, setDetailDoc] = useState<DocumentDetailDto | null>(null);

  const hasDocPermission = isGranted(PermissionNames.DocumentFlow_Documents);
  const canCreateDoc = isGranted(PermissionNames.DocumentFlow_Documents_Create);

  useEffect(() => {
    if (!hasDocPermission) return;
    setLoading(true);
    Promise.all([
      documentService.getDashboardStats(),
      documentService.getMyPendingTasks({ skipCount: 0, maxResultCount: 7 }),
      documentService.getList({ skipCount: 0, maxResultCount: 7 }),
    ])
      .then(([statsRes, tasksRes, docsRes]) => {
        setStats(statsRes);
        setPendingTasks(tasksRes.items);
        setRecentDocs(docsRes.items);
      })
      .catch(() => {
        // Non-blocking dashboard load
      })
      .finally(() => setLoading(false));
  }, [hasDocPermission]);

  const handleOpenDetail = async (documentId: string) => {
    const detail = await documentService.getDetail(documentId);
    setDetailDoc(detail);
  };

  const displayName =
    [currentLogin?.user?.surname, currentLogin?.user?.name].filter(Boolean).join(' ').trim() ||
    currentLogin?.user?.userName ||
    'Admin';

  return (
    <div className="space-y-4">
      {/* Ocean Modern Hero Banner */}
      <div className="relative overflow-hidden rounded-lg sm:rounded-xl bg-gradient-to-r from-sky-600 via-sky-700 to-blue-700 px-3.5 py-4 sm:px-6 sm:py-6 text-white shadow-sm">
        <div
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage: 'radial-gradient(#ffffff 1.5px, transparent 1.5px)',
            backgroundSize: '22px 22px',
          }}
        />
        <div className="relative flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <Typography.Title level={3} className="!mb-0.5 !text-white !text-lg sm:!text-2xl">
              {displayName}
            </Typography.Title>
          </div>
          {hasDocPermission && (
            <div className="flex flex-wrap items-center gap-2">
              {canCreateDoc && (
                <Button
                  icon={<PlusOutlined />}
                  onClick={() => navigate('/documents')}
                  className="!border-0 !bg-white !font-semibold !text-sky-700 shadow-sm hover:!bg-white/90"
                >
                  {L('Create')}
                </Button>
              )}
              <Button
                icon={<InboxOutlined />}
                onClick={() => navigate('/pending-tasks')}
                className="!border-white/35 !bg-white/15 !font-medium !text-white hover:!bg-white/25"
              >
                {L('PendingTasksTitle')}
                {(stats?.myPendingTaskCount ?? 0) > 0 && (
                  <span className="tabular-nums ml-1.5 rounded-full bg-white px-2 py-0.5 text-[11px] font-bold text-sky-700">
                    {stats?.myPendingTaskCount}
                  </span>
                )}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* 4 KPI Cards (StatCard) — Viền trái 4px, icon vuông bo góc, số to đậm */}
      {hasDocPermission && (
        <div className="grid grid-cols-2 gap-1.5 sm:gap-3 lg:grid-cols-4 lg:gap-4">
          <Card
            hoverable
            onClick={() => navigate('/pending-tasks')}
            className="!border-l-4 !border-l-amber-500 border-slate-200 bg-white shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 text-base">
                <InboxOutlined />
              </span>
              <span className="truncate text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{L('MyPendingCount')}</span>
            </div>
            <div className="tabular-nums mt-2 text-xl font-black text-slate-900 sm:mt-3 sm:text-2xl">
              {formatVietnameseNumber(stats?.myPendingTaskCount ?? 0)}
            </div>
            <SparkBars color="#F59E0B" heights={[40, 65, 50, 85, 60, 95, 70, 80, 100, 75]} />
          </Card>

          <Card
            hoverable
            onClick={() => navigate('/documents')}
            className="!border-l-4 !border-l-sky-500 border-slate-200 bg-white shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 text-base">
                <ClockCircleOutlined />
              </span>
              <span className="truncate text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{L('InProgressDocuments')}</span>
            </div>
            <div className="tabular-nums mt-2 text-xl font-black text-slate-900 sm:mt-3 sm:text-2xl">
              {formatVietnameseNumber(stats?.inProgressCount ?? 0)}
            </div>
            <SparkBars color="#0284C7" heights={[55, 70, 80, 65, 90, 75, 85, 60, 75, 88]} />
          </Card>

          <Card
            hoverable
            onClick={() => navigate('/documents')}
            className="!border-l-4 !border-l-red-500 border-slate-200 bg-white shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600 text-base">
                <RollbackOutlined />
              </span>
              <span className="truncate text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{L('ReturnedDocuments')}</span>
            </div>
            <div className="tabular-nums mt-2 text-xl font-black text-slate-900 sm:mt-3 sm:text-2xl">
              {formatVietnameseNumber(stats?.returnedCount ?? 0)}
            </div>
            <SparkBars color="#EF4444" heights={[35, 50, 45, 70, 55, 60, 80, 65, 50, 60]} />
          </Card>

          <Card
            hoverable
            onClick={() => navigate('/documents')}
            className="!border-l-4 !border-l-emerald-500 border-slate-200 bg-white shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 text-base">
                <CheckCircleOutlined />
              </span>
              <span className="truncate text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{L('ApprovedDocuments')}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-baseline gap-1.5 sm:mt-3">
              <span className="tabular-nums text-xl font-black text-slate-900 sm:text-2xl">
                {formatVietnameseNumber(stats?.approvedCount ?? 0)}
              </span>
              <span className="tabular-nums text-[11px] text-slate-500 sm:text-xs">
                ({L('RejectedDocuments')}: {formatVietnameseNumber(stats?.rejectedCount ?? 0)})
              </span>
            </div>
            <SparkBars color="#10B981" heights={[45, 60, 50, 75, 65, 55, 70, 85, 60, 75]} />
          </Card>
        </div>
      )}

      {/* 2 bảng 50-50 */}
      {hasDocPermission && (
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={12}>
            <Card
              title={L('RecentPendingTasks')}
              className="border-slate-200 bg-white shadow-xs"
              extra={
                <Button type="link" size="small" onClick={() => navigate('/pending-tasks')}>
                  {L('ViewAll')} <ArrowRightOutlined />
                </Button>
              }
            >
              <ResponsiveTableCardList<PendingTaskDto>
                rowKey="taskId"
                size="small"
                loading={loading}
                dataSource={pendingTasks}
                emptyDescription={L('NoPendingTasks')}
                rowClassName="cursor-pointer"
                onRow={(row) => ({
                  onClick: () => handleOpenDetail(row.documentId),
                })}
                columns={[
                  {
                    title: L('DocumentNo'),
                    dataIndex: 'documentNo',
                    key: 'documentNo',
                    width: 175,
                    render: (val: string) => (
                      <span className="tabular-nums inline-block whitespace-nowrap rounded border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-xs font-semibold text-sky-700">
                        {val || '—'}
                      </span>
                    ),
                  },
                  {
                    title: L('DocumentTitle'),
                    dataIndex: 'documentTitle',
                    key: 'documentTitle',
                    render: (val: string) => <span className="font-semibold text-slate-900">{val}</span>,
                  },
                  {
                    title: L('StepName'),
                    dataIndex: 'stepName',
                    key: 'stepName',
                    render: (val: string) => <StatusPill tone="inProgress">{val}</StatusPill>,
                  },
                ]}
                renderMobileCard={(row) => (
                  <MobileTouchCard
                    code={row.documentNo || '—'}
                    statusNode={<StatusPill tone="inProgress">{row.stepName}</StatusPill>}
                    title={row.documentTitle}
                    subTitle={[row.templateName, row.creatorOuName].filter(Boolean).join(' • ')}
                    metric={new Date(row.assignedTime).toLocaleTimeString('vi-VN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    metricSub={new Date(row.assignedTime).toLocaleDateString('vi-VN')}
                    onClick={() => handleOpenDetail(row.documentId)}
                  />
                )}
              />
            </Card>
          </Col>

          <Col xs={24} xl={12}>
            <Card
              title={L('RecentDocuments')}
              className="border-slate-200 bg-white shadow-xs"
              extra={
                <Button type="link" size="small" onClick={() => navigate('/documents')}>
                  {L('ViewAll')} <ArrowRightOutlined />
                </Button>
              }
            >
              <ResponsiveTableCardList<DocumentDto>
                rowKey="id"
                size="small"
                loading={loading}
                dataSource={recentDocs}
                rowClassName="cursor-pointer"
                onRow={(row) => ({
                  onClick: () => handleOpenDetail(row.id),
                })}
                columns={[
                  {
                    title: L('DocumentNo'),
                    dataIndex: 'documentNo',
                    key: 'documentNo',
                    width: 175,
                    render: (val: string) =>
                      val ? (
                        <span className="tabular-nums inline-block whitespace-nowrap rounded border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-xs font-semibold text-sky-700">
                          {val}
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      ),
                  },
                  {
                    title: L('DocumentTitle'),
                    dataIndex: 'title',
                    key: 'title',
                    render: (val: string) => (
                      <span className="font-semibold text-slate-900">{val}</span>
                    ),
                  },
                  {
                    title: L('Status'),
                    dataIndex: 'status',
                    key: 'status',
                    width: 135,
                    render: (status: DocumentStatus) => {
                      const meta = DocumentStatusKey[status];
                      return (
                        <StatusPill tone={documentStatusToTone(status)}>{L(meta.key)}</StatusPill>
                      );
                    },
                  },
                ]}
                renderMobileCard={(row) => {
                  const meta = DocumentStatusKey[row.status];
                  return (
                    <MobileTouchCard
                      code={row.documentNo || '—'}
                      statusNode={
                        <StatusPill tone={documentStatusToTone(row.status)}>
                          {L(meta.key)}
                        </StatusPill>
                      }
                      title={row.title}
                      subTitle={[row.templateName, row.currentStepName].filter(Boolean).join(' • ')}
                      metricSub={new Date(row.creationTime).toLocaleDateString('vi-VN')}
                      onClick={() => handleOpenDetail(row.id)}
                    />
                  );
                }}
              />
            </Card>
          </Col>
        </Row>
      )}

      <DocumentDetailModal
        open={!!detailDoc}
        document={detailDoc}
        onCancel={() => setDetailDoc(null)}
      />
    </div>
  );
};

export default DashboardPage;
