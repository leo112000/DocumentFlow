import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Modal, Space, Table, Tag, Tooltip, message } from 'antd';
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  RollbackOutlined,
} from '@ant-design/icons';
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
      render: (val: string) => <Tag color="blue">{val || '—'}</Tag>,
    },
    {
      title: L('DocumentTitle'),
      dataIndex: 'documentTitle',
      key: 'documentTitle',
      render: (val: string) => <span className="font-medium">{val}</span>,
    },
    {
      title: L('TemplateName'),
      dataIndex: 'templateName',
      key: 'templateName',
    },
    {
      title: L('StepName'),
      dataIndex: 'stepName',
      key: 'stepName',
      render: (val: string, row: PendingTaskDto) => (
        <Space>
          <Tag color="processing">{val}</Tag>
          {row.originalUserName && (
            <Tag color="purple">{Lf('OnBehalfOf', row.originalUserName)}</Tag>
          )}
        </Space>
      ),
    },
    {
      title: L('CreatorOu'),
      dataIndex: 'creatorOuName',
      key: 'creatorOuName',
    },
    {
      title: L('AssignedTime'),
      dataIndex: 'assignedTime',
      key: 'assignedTime',
      render: (val: string) => new Date(val).toLocaleString(),
    },
    {
      title: L('Actions'),
      key: 'actions',
      align: 'right' as const,
      render: (_: unknown, row: PendingTaskDto) => (
        <Space>
          <Tooltip title={L('View')}>
            <Button
              size="small"
              icon={<EyeOutlined />}
              onClick={() => handleOpenDetail(row.documentId)}
            />
          </Tooltip>
          <Button
            size="small"
            type="primary"
            icon={<CheckOutlined />}
            onClick={() => openActionModal(row, 'approve')}
          >
            {L('Approve')}
          </Button>
          <Button
            size="small"
            icon={<RollbackOutlined />}
            onClick={() => openActionModal(row, 'return')}
          >
            {L('Return')}
          </Button>
          <Button
            size="small"
            danger
            icon={<CloseOutlined />}
            onClick={() => openActionModal(row, 'reject')}
          >
            {L('Reject')}
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <Card title={L('PendingTasksTitle')}>
      <Table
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
