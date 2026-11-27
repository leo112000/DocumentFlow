import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Col, Empty, Row, Skeleton, Statistic, Table, Typography } from 'antd';
import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  InboxOutlined,
  PlusOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import StatusPill, { documentStatusToTone } from '@/components/Common/StatusPill';
import DocumentDetailModal from '@/components/Documents/DocumentDetailModal';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import { DocumentStatus, DocumentStatusKey } from '@/lib/enum';
import {
  documentService,
  type DashboardStatsDto,
  type DocumentDetailDto,
  type DocumentDto,
  type PendingTaskDto,
} from '@/services/documentService';
import { useSessionStore } from '@/stores/useSessionStore';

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
      documentService.getMyPendingTasks({ skipCount: 0, maxResultCount: 5 }),
      documentService.getList({ skipCount: 0, maxResultCount: 5 }),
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
      {/* Tầng 1: Header gọn + 2 nút hành động nhanh */}
      <div className="df-card flex flex-col justify-between gap-4 px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <Typography.Title level={4} className="!mb-0.5 !text-[#1C1917]">
            {displayName}
          </Typography.Title>
          <Typography.Text className="text-xs text-[#57534E]">
            {L('DashboardSubtitle')}
          </Typography.Text>
        </div>
        {hasDocPermission && (
          <div className="flex flex-wrap items-center gap-2">
            {canCreateDoc && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => navigate('/documents')}
              >
                {L('CreateDocument')}
              </Button>
            )}
            <Button
              icon={<InboxOutlined />}
              onClick={() => navigate('/pending-tasks')}
            >
              {L('PendingTasksTitle')}
              {(stats?.myPendingTaskCount ?? 0) > 0 && (
                <span className="tabular-nums ml-1.5 rounded-full bg-[#E6F2F2] px-2 py-0.5 text-[11px] font-semibold text-[#0F5C5C]">
                  {stats?.myPendingTaskCount}
                </span>
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Tầng 2: 4 KPI cốt lõi */}
      {hasDocPermission && (
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              onClick={() => navigate('/pending-tasks')}
              className="border-[#E5E5E0]"
            >
              <Statistic
                title={<span className="text-xs font-medium text-[#57534E]">{L('MyPendingCount')}</span>}
                value={stats?.myPendingTaskCount ?? 0}
                valueStyle={{ color: '#0F5C5C', fontVariantNumeric: 'tabular-nums' }}
                prefix={<InboxOutlined className="mr-1 text-[#0F5C5C]" />}
              />
              <div className="mt-2 flex items-center text-xs font-medium text-[#0F5C5C]">
                {L('PendingTasksTitle')} <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              onClick={() => navigate('/documents')}
              className="border-[#E5E5E0]"
            >
              <Statistic
                title={<span className="text-xs font-medium text-[#57534E]">{L('InProgressDocuments')}</span>}
                value={stats?.inProgressCount ?? 0}
                valueStyle={{ color: '#1E40AF', fontVariantNumeric: 'tabular-nums' }}
                prefix={<ClockCircleOutlined className="mr-1 text-[#2563EB]" />}
              />
              <div className="mt-2 flex items-center text-xs font-medium text-[#57534E]">
                {L('DocumentListTitle')} <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              onClick={() => navigate('/documents')}
              className="border-[#E5E5E0]"
            >
              <Statistic
                title={<span className="text-xs font-medium text-[#57534E]">{L('ReturnedDocuments')}</span>}
                value={stats?.returnedCount ?? 0}
                valueStyle={{ color: '#92400E', fontVariantNumeric: 'tabular-nums' }}
                prefix={<RollbackOutlined className="mr-1 text-[#D97706]" />}
              />
              <div className="mt-2 flex items-center text-xs font-medium text-[#57534E]">
                {L('DocumentListTitle')} <ArrowRightOutlined className="ml-1" />
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card
              hoverable
              onClick={() => navigate('/documents')}
              className="border-[#E5E5E0]"
            >
              <Statistic
                title={<span className="text-xs font-medium text-[#57534E]">{L('ApprovedDocuments')}</span>}
                value={stats?.approvedCount ?? 0}
                valueStyle={{ color: '#065F46', fontVariantNumeric: 'tabular-nums' }}
                prefix={<CheckCircleOutlined className="mr-1 text-[#059669]" />}
              />
              <div className="tabular-nums mt-2 text-xs text-[#57534E]">
                {L('RejectedDocuments')}: {stats?.rejectedCount ?? 0}
              </div>
            </Card>
          </Col>
        </Row>
      )}

      {/* Tầng 3: 2 cột dữ liệu tác nghiệp trực tiếp */}
      {hasDocPermission && (
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={14}>
            <Card
              title={L('RecentPendingTasks')}
              className="border-[#E5E5E0]"
              extra={
                <Button type="link" size="small" onClick={() => navigate('/pending-tasks')}>
                  {L('ViewAll')} <ArrowRightOutlined />
                </Button>
              }
            >
              {loading ? (
                <Skeleton active paragraph={{ rows: 4 }} />
              ) : (
                <Table
                  rowKey="taskId"
                  size="small"
                  pagination={false}
                  dataSource={pendingTasks}
                  locale={{
                    emptyText: (
                      <Empty
                        image={Empty.PRESENTED_IMAGE_SIMPLE}
                        description={L('NoPendingTasks')}
                      />
                    ),
                  }}
                  columns={[
                    {
                      title: L('DocumentNo'),
                      dataIndex: 'documentNo',
                      key: 'documentNo',
                      width: 145,
                      render: (val: string) => (
                        <span className="tabular-nums rounded border border-[#E5E5E0] bg-[#F5F5F4] px-2 py-0.5 text-xs font-semibold text-[#1C1917]">
                          {val || '—'}
                        </span>
                      ),
                    },
                    {
                      title: L('DocumentTitle'),
                      dataIndex: 'documentTitle',
                      key: 'documentTitle',
                      render: (val: string) => <span className="font-medium text-[#1C1917]">{val}</span>,
                    },
                    {
                      title: L('StepName'),
                      dataIndex: 'stepName',
                      key: 'stepName',
                      render: (val: string) => <StatusPill tone="inProgress">{val}</StatusPill>,
                    },
                    {
                      title: '',
                      key: 'actions',
                      width: 56,
                      align: 'right' as const,
                      render: (_: unknown, row: PendingTaskDto) => (
                        <Button
                          size="small"
                          icon={<EyeOutlined />}
                          onClick={() => handleOpenDetail(row.documentId)}
                        />
                      ),
                    },
                  ]}
                />
              )}
            </Card>
          </Col>

          <Col xs={24} xl={10}>
            <Card
              title={L('RecentDocuments')}
              className="border-[#E5E5E0]"
              extra={
                <Button type="link" size="small" onClick={() => navigate('/documents')}>
                  {L('ViewAll')} <ArrowRightOutlined />
                </Button>
              }
            >
              {loading ? (
                <Skeleton active paragraph={{ rows: 4 }} />
              ) : (
                <Table
                  rowKey="id"
                  size="small"
                  pagination={false}
                  dataSource={recentDocs}
                  columns={[
                    {
                      title: L('DocumentNo'),
                      dataIndex: 'documentNo',
                      key: 'documentNo',
                      width: 140,
                      render: (val: string) =>
                        val ? (
                          <span className="tabular-nums rounded border border-[#E5E5E0] bg-[#F5F5F4] px-2 py-0.5 text-xs font-semibold text-[#1C1917]">
                            {val}
                          </span>
                        ) : (
                          <span className="text-[#A8A29E]">—</span>
                        ),
                    },
                    {
                      title: L('DocumentTitle'),
                      dataIndex: 'title',
                      key: 'title',
                      render: (val: string) => (
                        <span className="font-medium text-[#1C1917]">{val}</span>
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
                    {
                      title: '',
                      key: 'actions',
                      width: 56,
                      align: 'right' as const,
                      render: (_: unknown, row: DocumentDto) => (
                        <Button
                          size="small"
                          icon={<EyeOutlined />}
                          onClick={() => handleOpenDetail(row.id)}
                        />
                      ),
                    },
                  ]}
                />
              )}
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
