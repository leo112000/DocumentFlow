import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Modal, Space, Tooltip, message } from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill from '@/components/Common/StatusPill';
import DocumentDetailModal from '@/components/Documents/DocumentDetailModal';
import { L, Lf } from '@/lib/abpUtility';
import {
  documentService,
  type DocumentDetailDto,
  type PendingTaskDto,
} from '@/services/documentService';

type ActionMode = 'approve' | 'return' | 'reject';

export const PendingTasksPage: React.FC = () => {
  const [items, setItems] = useState<PendingTaskDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<DocumentDetailDto | null>(null);

  const [actionTask, setActionTask] = useState<PendingTaskDto | null>(null);
  const [actionMode, setActionMode] = useState<ActionMode>('approve');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchTasks = useCallback(async (p = page) => {
    setLoading(true);
    try {
      const res = await documentService.getMyPendingTasks({
        skipCount: (p - 1) * 10,
        maxResultCount: 10,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleOpenDetail = async (docId: string) => {
    const detail = await documentService.getDetail(docId);
    setSelectedDetail(detail);
    setDetailOpen(true);
  };

  const openActionModal = (task: PendingTaskDto, mode: ActionMode) => {
    setActionTask(task);
    setActionMode(mode);
    setComment('');
  };

  const handleExecuteAction = async () => {
    if (!actionTask) return;
    if ((actionMode === 'return' || actionMode === 'reject') && !comment.trim()) {
      message.error(L('CommentRequired'));
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        taskId: actionTask.taskId,
        comment: comment.trim(),
        rowVersion: actionTask.taskRowVersion,
      };

      if (actionMode === 'approve') {
        await documentService.approveTask(payload);
      } else if (actionMode === 'return') {
        await documentService.returnTask(payload);
      } else {
        await documentService.rejectTask(payload);
      }

      message.success(L('SavedSuccessfully'));
      setActionTask(null);
      fetchTasks();
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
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
          <span className="text-[#94A3B8]">—</span>
        ),
    },
    {
      title: L('DocumentTitle'),
      dataIndex: 'documentTitle',
      key: 'documentTitle',
      ellipsis: true,
      render: (val: string) => <span className="font-medium text-slate-800">{val}</span>,
    },
    {
      title: L('TemplateName'),
      dataIndex: 'templateName',
      key: 'templateName',
      width: 160,
      ellipsis: true,
    },
    {
      title: L('StepName'),
      dataIndex: 'stepName',
      key: 'stepName',
      width: 200,
      ellipsis: true,
      render: (val: string, row: PendingTaskDto) => (
        <Space wrap size={[0, 4]}>
          <StatusPill tone="inProgress">{val}</StatusPill>
          {row.originalUserName && (
            <StatusPill tone="delegated">{Lf('OnBehalfOf', row.originalUserName)}</StatusPill>
          )}
        </Space>
      ),
    },
    {
      title: L('CreatorOu'),
      dataIndex: 'creatorOuName',
      key: 'creatorOuName',
      width: 160,
      ellipsis: true,
      render: (val: string) => val || <span className="text-slate-400">—</span>,
    },
    {
      title: L('AssignedTime'),
      dataIndex: 'assignedTime',
      key: 'assignedTime',
      width: 155,
      render: (val: string) => (
        <span className="tabular-nums text-xs text-[#475569]">{new Date(val).toLocaleString()}</span>
      ),
    },
    {
      title: L('Actions'),
      key: 'actions',
      align: 'right' as const,
      width: 150,
      render: (_: unknown, row: PendingTaskDto) => (
        <Space size={4}>
          <Tooltip title={L('View')}>
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleOpenDetail(row.documentId)}
            />
          </Tooltip>
          <Tooltip title={L('Approve')}>
            <Button
              size="small"
              type="primary"
              icon={<CheckOutlined />}
              onClick={() => openActionModal(row, 'approve')}
            />
          </Tooltip>
          <Tooltip title={L('Return')}>
            <Button
              size="small"
              icon={<RollbackOutlined />}
              onClick={() => openActionModal(row, 'return')}
            />
          </Tooltip>
          <Tooltip title={L('Reject')}>
            <Button
              size="small"
              danger
              icon={<CloseOutlined />}
              onClick={() => openActionModal(row, 'reject')}
            />
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <Card title={L('PendingTasksTitle')}>
      <ResponsiveTableCardList<PendingTaskDto>
        rowKey="taskId"
        loading={loading}
        dataSource={items}
        columns={columns}
        pagination={{
          current: page,
          pageSize: 10,
          total: totalCount,
          onChange: (p) => setPage(p),
        }}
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
            actionNode={
              <>
                <Button
                  size="small"
                  type="primary"
                  icon={<CheckOutlined />}
                  onClick={() => openActionModal(row, 'approve')}
                  className="min-h-[34px]"
                >
                  {L('Approve')}
                </Button>
                <Button
                  size="small"
                  icon={<RollbackOutlined />}
                  onClick={() => openActionModal(row, 'return')}
                  className="min-h-[34px]"
                >
                  {L('Return')}
                </Button>
                <Button
                  size="small"
                  danger
                  icon={<CloseOutlined />}
                  onClick={() => openActionModal(row, 'reject')}
                  className="min-h-[34px]"
                >
                  {L('Reject')}
                </Button>
              </>
            }
          />
        )}
      />

      <DocumentDetailModal
        open={detailOpen}
        document={selectedDetail}
        onCancel={() => setDetailOpen(false)}
      />

      <Modal
        open={!!actionTask}
        title={
          actionMode === 'approve'
            ? L('Approve')
            : actionMode === 'return'
              ? L('Return')
              : L('Reject')
        }
        okText={L('Confirm')}
        cancelText={L('Cancel')}
        confirmLoading={submitting}
        okButtonProps={{ danger: actionMode === 'reject' }}
        onCancel={() => setActionTask(null)}
        onOk={handleExecuteAction}
        destroyOnClose
      >
        <div className="mb-2 font-medium">{actionTask?.documentTitle}</div>
        <Input.TextArea
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={L('Comment')}
          maxLength={2000}
        />
      </Modal>
    </Card>
  );
};

export default PendingTasksPage;
