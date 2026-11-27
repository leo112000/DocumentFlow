import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Input, Popconfirm, Select, Space, Table, Tag, Tooltip, message } from 'antd';
import {
  DeleteOutlined,
  EditOutlined,
  FormOutlined,
  HistoryOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import TemplateFormModal from '@/components/Templates/TemplateFormModal';
import TemplateVersionHistoryModal from '@/components/Templates/TemplateVersionHistoryModal';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L } from '@/lib/abpUtility';
import {
  documentTemplateService,
  type DocumentTemplateDetailDto,
  type DocumentTemplateDto,
} from '@/services/documentTemplateService';

export const DocumentTemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<DocumentTemplateDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [isActiveFilter, setIsActiveFilter] = useState<boolean | undefined>(undefined);
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<DocumentTemplateDto | null>(null);
  const [saving, setSaving] = useState(false);

  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<DocumentTemplateDetailDto | null>(null);
  const [creatingDraft, setCreatingDraft] = useState(false);

  const canManage = isGranted(PermissionNames.DocumentFlow_Templates_Manage);

  const fetchList = useCallback(async (kw = keyword, p = page, active = isActiveFilter) => {
    setLoading(true);
    try {
      const res = await documentTemplateService.getList({
        keyword: kw || undefined,
        isActive: active,
        skipCount: (p - 1) * 10,
        maxResultCount: 10,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } finally {
      setLoading(false);
    }
  }, [keyword, page, isActiveFilter]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleSaveTemplate = async (values: {
    code?: string;
    name: string;
    description?: string;
    isActive?: boolean;
  }) => {
    setSaving(true);
    try {
      if (editingTemplate) {
        await documentTemplateService.update({
          id: editingTemplate.id,
          name: values.name,
          description: values.description,
          isActive: values.isActive ?? true,
        });
        message.success('Cập nhật loại hồ sơ thành công');
      } else {
        await documentTemplateService.create({
          code: values.code || '',
          name: values.name,
          description: values.description,
        });
        message.success('Tạo loại hồ sơ thành công (đã khởi tạo bản nháp v1)');
      }
      setFormOpen(false);
      fetchList();
    } finally {
      setSaving(false);
    }
  };

  const handleOpenHistory = async (templateId: string) => {
    const detail = await documentTemplateService.get(templateId);
    setSelectedDetail(detail);
    setHistoryOpen(true);
  };

  const handleCreateNewDraft = async (templateId: string) => {
    setCreatingDraft(true);
    try {
      const draft = await documentTemplateService.createNewDraft(templateId);
      message.success(`Đã tạo bản nháp v${draft.versionNo}`);
      setHistoryOpen(false);
      navigate(`/templates/${templateId}/designer/${draft.id}`);
    } finally {
      setCreatingDraft(false);
    }
  };

  const handleDelete = async (id: string) => {
    await documentTemplateService.delete(id);
    message.success('Đã xóa loại hồ sơ');
    fetchList();
  };

  const columns = [
    {
      title: L('TemplateCode'),
      dataIndex: 'code',
      key: 'code',
      render: (val: string) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: L('TemplateName'),
      dataIndex: 'name',
      key: 'name',
      render: (val: string) => <span className="font-medium">{val}</span>,
    },
    {
      title: L('Version'),
      key: 'version',
      render: (_: unknown, row: DocumentTemplateDto) => (
        <Space>
          {row.currentVersionNo ? (
            <Tag color="green">
              {L('PublishedVersion')}: v{row.currentVersionNo}
            </Tag>
          ) : (
            <Tag>{L('NotPublished')}</Tag>
          )}
          {row.draftVersionNo && (
            <Tag color="orange">
              {L('DraftVersion')}: v{row.draftVersionNo}
            </Tag>
          )}
        </Space>
      ),
    },
    {
      title: L('Status'),
      dataIndex: 'isActive',
      key: 'isActive',
      render: (val: boolean) => (
        <Tag color={val ? 'success' : 'error'}>{val ? L('Active') : L('Inactive')}</Tag>
      ),
    },
    {
      title: L('Actions'),
      key: 'actions',
      align: 'right' as const,
      render: (_: unknown, row: DocumentTemplateDto) => {
        const targetVersionId = row.draftVersionId || row.currentPublishedVersionId;
        return (
          <Space>
            {targetVersionId && (
              <Tooltip title={row.draftVersionId ? L('Design') : L('View')}>
                <Button
                  size="small"
                  type="primary"
                  icon={<FormOutlined />}
                  onClick={() => navigate(`/templates/${row.id}/designer/${targetVersionId}`)}
                >
                  {L('Design')}
                </Button>
              </Tooltip>
            )}
            <Tooltip title={L('VersionHistory')}>
              <Button
                size="small"
                icon={<HistoryOutlined />}
                onClick={() => handleOpenHistory(row.id)}
              />
            </Tooltip>
            {canManage && (
              <>
                <Tooltip title={L('Edit')}>
                  <Button
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => {
                      setEditingTemplate(row);
                      setFormOpen(true);
                    }}
                  />
                </Tooltip>
                <Popconfirm
                  title={L('DeleteTemplateConfirmTitle')}
                  description={L('DeleteTemplateConfirmDesc')}
                  onConfirm={() => handleDelete(row.id)}
                  okText={L('Delete')}
                  cancelText={L('Cancel')}
                  okButtonProps={{ danger: true }}
                >
                  <Tooltip title={L('Delete')}>
                    <Button size="small" danger icon={<DeleteOutlined />} />
                  </Tooltip>
                </Popconfirm>
              </>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <Card
      title={L('TemplateManagementTitle')}
      extra={
        canManage && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => {
              setEditingTemplate(null);
              setFormOpen(true);
            }}
          >
            {L('CreateTemplate')}
          </Button>
        )
      }
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder={L('SearchCodeOrName')}
          prefix={<SearchOutlined className="text-slate-400" />}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          className="max-w-sm"
          allowClear
        />
        <Select
          placeholder={L('Status')}
          allowClear
          value={isActiveFilter}
          onChange={(val) => {
            setIsActiveFilter(val);
            setPage(1);
          }}
          className="w-44"
          options={[
            { label: L('Active'), value: true },
            { label: L('Inactive'), value: false },
          ]}
        />
      </div>

      <Table
        rowKey="id"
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

      <TemplateFormModal
        open={formOpen}
        editingTemplate={editingTemplate}
        saving={saving}
        onCancel={() => setFormOpen(false)}
        onSubmit={handleSaveTemplate}
      />

      <TemplateVersionHistoryModal
        open={historyOpen}
        template={selectedDetail}
        creatingDraft={creatingDraft}
        onCancel={() => setHistoryOpen(false)}
        onOpenDesigner={(versionId) => {
          setHistoryOpen(false);
          if (selectedDetail) {
            navigate(`/templates/${selectedDetail.id}/designer/${versionId}`);
          }
        }}
        onCreateNewDraft={handleCreateNewDraft}
      />
    </Card>
  );
};

export default DocumentTemplatesPage;
