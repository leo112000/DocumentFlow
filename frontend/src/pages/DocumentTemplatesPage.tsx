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
import { isGranted } from '@/lib/abpUtility';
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
      title: 'Mã',
      dataIndex: 'code',
      key: 'code',
      render: (val: string) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: 'Tên loại hồ sơ',
      dataIndex: 'name',
      key: 'name',
      render: (val: string) => <span className="font-medium">{val}</span>,
    },
    {
      title: 'Phiên bản',
      key: 'version',
      render: (_: unknown, row: DocumentTemplateDto) => (
        <Space>
          {row.currentVersionNo ? (
            <Tag color="green">Đang phát hành: v{row.currentVersionNo}</Tag>
          ) : (
            <Tag>Chưa phát hành</Tag>
          )}
          {row.draftVersionNo && <Tag color="orange">Nháp: v{row.draftVersionNo}</Tag>}
        </Space>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'isActive',
      key: 'isActive',
      render: (val: boolean) => (
        <Tag color={val ? 'success' : 'error'}>{val ? 'Hoạt động' : 'Ngừng'}</Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      align: 'right' as const,
      render: (_: unknown, row: DocumentTemplateDto) => {
        const targetVersionId = row.draftVersionId || row.currentPublishedVersionId;
        return (
          <Space>
            {targetVersionId && (
              <Tooltip title={row.draftVersionId ? 'Thiết kế bản nháp' : 'Xem biểu mẫu'}>
                <Button
                  size="small"
                  type="primary"
                  icon={<FormOutlined />}
                  onClick={() => navigate(`/templates/${row.id}/designer/${targetVersionId}`)}
                >
                  Thiết kế
                </Button>
              </Tooltip>
            )}
            <Tooltip title="Lịch sử phiên bản">
              <Button
                size="small"
                icon={<HistoryOutlined />}
                onClick={() => handleOpenHistory(row.id)}
              />
            </Tooltip>
            {canManage && (
              <>
                <Tooltip title="Sửa thông tin">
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
                  title="Xóa loại hồ sơ này?"
                  description="Thao tác chỉ thực hiện được khi chưa có hồ sơ nào phát sinh từ mẫu này."
                  onConfirm={() => handleDelete(row.id)}
                  okText="Xóa"
                  cancelText="Hủy"
                  okButtonProps={{ danger: true }}
                >
                  <Tooltip title="Xóa">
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
      title="Quản lý Biểu mẫu & Loại hồ sơ"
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
            Tạo loại hồ sơ
          </Button>
        )
      }
    >
      <div className="mb-4 flex flex-wrap gap-3">
        <Input
          placeholder="Tìm kiếm theo mã hoặc tên..."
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
          placeholder="Trạng thái"
          allowClear
          value={isActiveFilter}
          onChange={(val) => {
            setIsActiveFilter(val);
            setPage(1);
          }}
          className="w-44"
          options={[
            { label: 'Hoạt động', value: true },
            { label: 'Ngừng hoạt động', value: false },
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
