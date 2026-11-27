import React from 'react';
import { Button, Modal, Space, Table, Tag } from 'antd';
import { EditOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import { TemplateVersionStatus, TemplateVersionStatusMeta } from '@/lib/enum';
import type { DocumentTemplateDetailDto, TemplateVersionDto } from '@/services/documentTemplateService';

interface TemplateVersionHistoryModalProps {
  open: boolean;
  template: DocumentTemplateDetailDto | null;
  creatingDraft: boolean;
  onCancel: () => void;
  onOpenDesigner: (versionId: string) => void;
  onCreateNewDraft: (templateId: string) => void;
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
      title: 'Phiên bản',
      dataIndex: 'versionNo',
      key: 'versionNo',
      render: (val: number) => <span className="font-semibold">v{val}</span>,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      render: (status: TemplateVersionStatus) => {
        const info = TemplateVersionStatusMeta[status];
        return <Tag color={info.color}>{info.text}</Tag>;
      },
    },
    {
      title: 'Ghi chú thay đổi',
      dataIndex: 'changeNote',
      key: 'changeNote',
      render: (text: string) => text || '—',
    },
    {
      title: 'Ngày phát hành',
      dataIndex: 'publishedTime',
      key: 'publishedTime',
      render: (val: string) => (val ? new Date(val).toLocaleString('vi-VN') : '—'),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      render: (_: unknown, record: TemplateVersionDto) => (
        <Button
          size="small"
          type={record.status === TemplateVersionStatus.Draft ? 'primary' : 'default'}
          icon={record.status === TemplateVersionStatus.Draft ? <EditOutlined /> : <EyeOutlined />}
          onClick={() => onOpenDesigner(record.id)}
        >
          {record.status === TemplateVersionStatus.Draft ? 'Thiết kế' : 'Xem'}
        </Button>
      ),
    },
  ];

  return (
    <Modal
      open={open}
      title={`Lịch sử phiên bản — ${template?.name || ''}`}
      width={780}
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
              Tạo bản nháp mới (Nhân bản từ bản mới nhất)
            </Button>
          )}
          <Button onClick={onCancel}>Đóng</Button>
        </Space>
      }
    >
      <Table
        rowKey="id"
        size="small"
        pagination={false}
        dataSource={template?.versions || []}
        columns={columns}
        className="mt-4"
      />
    </Modal>
  );
};

export default TemplateVersionHistoryModal;
