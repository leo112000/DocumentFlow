import React from 'react';
import { Button, Modal, Space, Table, Tag, Tooltip } from 'antd';
import { CopyOutlined, EditOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { L, Lf } from '@/lib/abpUtility';
import { TemplateVersionStatus, TemplateVersionStatusKey } from '@/lib/enum';
import type { DocumentTemplateDetailDto, TemplateVersionDto } from '@/services/documentTemplateService';

interface TemplateVersionHistoryModalProps {
  open: boolean;
  template: DocumentTemplateDetailDto | null;
  creatingDraft: boolean;
  onCancel: () => void;
  onOpenDesigner: (versionId: string) => void;
  onCreateNewDraft: (templateId: string, sourceVersionId?: string) => void;
}

export const TemplateVersionHistoryModal: React.FC<TemplateVersionHistoryModalProps> = ({
  open,
  template,
  creatingDraft,
  onCancel,
  onOpenDesigner,
  onCreateNewDraft,
}) => {
  const hasDraft = template?.versions.some((v) => v.status === TemplateVersionStatus.Draft);

  const columns = [
    {
      title: L('Version'),
      dataIndex: 'versionNo',
      key: 'versionNo',
      width: 90,
      align: 'center' as const,
      render: (val: number) => <span className="font-semibold">v{val}</span>,
    },
    {
      title: L('Status'),
      dataIndex: 'status',
      key: 'status',
      width: 140,
      render: (status: TemplateVersionStatus) => {
        const info = TemplateVersionStatusKey[status];
        return <Tag color={info.color}>{L(info.key)}</Tag>;
      },
    },
    {
      title: L('ChangeNote'),
      dataIndex: 'changeNote',
      key: 'changeNote',
      render: (text: string) => text || '—',
    },
    {
      title: L('PublishedTime'),
      dataIndex: 'publishedTime',
      key: 'publishedTime',
      width: 180,
      render: (val: string) => (val ? new Date(val).toLocaleString() : '—'),
    },
    {
      title: L('Actions'),
      key: 'actions',
      width: 180,
      align: 'center' as const,
      render: (_: unknown, record: TemplateVersionDto) => (
        <Space size="small">
          <Button
            size="small"
            type={record.status === TemplateVersionStatus.Draft ? 'primary' : 'default'}
            icon={record.status === TemplateVersionStatus.Draft ? <EditOutlined /> : <EyeOutlined />}
            onClick={() => onOpenDesigner(record.id)}
          >
            {record.status === TemplateVersionStatus.Draft ? L('Design') : L('View')}
          </Button>

          {!hasDraft && record.status !== TemplateVersionStatus.Draft && (
            <Tooltip title={Lf('CloneFromVersionTooltip', record.versionNo)}>
              <Button
                size="small"
                icon={<CopyOutlined />}
                loading={creatingDraft}
                onClick={() => onCreateNewDraft(template!.id, record.id)}
              >
                {L('Clone')}
              </Button>
            </Tooltip>
          )}
        </Space>
      ),
    },
  ];

  return (
    <Modal
      open={open}
      title={`${L('VersionHistory')} — ${template?.name || ''}`}
      width={1000}
      style={{ maxWidth: '95vw', top: 30 }}
      onCancel={onCancel}
      footer={
        <Space>
          {!hasDraft && template && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              loading={creatingDraft}
              onClick={() => onCreateNewDraft(template.id)}
            >
              {L('CreateNewDraftLatest')}
            </Button>
          )}
          <Button onClick={onCancel}>{L('Close')}</Button>
        </Space>
      }
    >
      <Table
        rowKey="id"
        size="middle"
        scroll={{ y: 480 }}
        pagination={false}
        dataSource={template?.versions || []}
        columns={columns}
        className="mt-4"
      />
    </Modal>
  );
};

export default TemplateVersionHistoryModal;
