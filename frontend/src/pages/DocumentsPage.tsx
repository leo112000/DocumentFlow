import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Drawer, Input, Popconfirm, Select, Space, Tooltip, message } from 'antd';
import {
  DownloadOutlined,
  EditOutlined,
  EyeOutlined,
  FilterOutlined,
  PlusOutlined,
  SearchOutlined,
  SendOutlined,
} from '@ant-design/icons';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill, { documentStatusToTone } from '@/components/Common/StatusPill';
import DocumentDetailModal from '@/components/Documents/DocumentDetailModal';
import DocumentFormModal from '@/components/Documents/DocumentFormModal';
import { PermissionNames } from '@/lib/appconst';
import { getAbp, isGranted, L } from '@/lib/abpUtility';
import { DocumentStatus, DocumentStatusKey, getDocumentStatusOptions } from '@/lib/enum';
import {
  documentService,
  type DocumentDetailDto,
  type DocumentDto,
} from '@/services/documentService';
import { useDebounce } from '@/hooks/useDebounce';

export const DocumentsPage: React.FC = () => {
  const [items, setItems] = useState<DocumentDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const debouncedKeyword = useDebounce(keyword, 400);
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const [formOpen, setFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentDetailDto | null>(null);
  const [saving, setSaving] = useState(false);

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<DocumentDetailDto | null>(null);
  const [exporting, setExporting] = useState(false);

  const canCreate = isGranted(PermissionNames.DocumentFlow_Documents_Create);
  const currentUserId = getAbp()?.session?.userId;
  const canEditDocument = (row: DocumentDto) =>
    canCreate &&
    row.creatorUserId === currentUserId &&
    (row.status === DocumentStatus.Draft || row.status === DocumentStatus.Returned);

  const fetchList = useCallback(async (kw = debouncedKeyword, st = statusFilter, p = page) => {
    setLoading(true);
    try {
      const res = await documentService.getList({
        keyword: kw || undefined,
        status: st,
        skipCount: (p - 1) * 10,
        maxResultCount: 10,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } finally {
      setLoading(false);
    }
  }, [debouncedKeyword, statusFilter, page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleOpenEdit = async (id: string) => {
    const detail = await documentService.getDetail(id);
    setEditingDoc(detail);
    setFormOpen(true);
  };

  const handleOpenDetail = async (id: string) => {
    const detail = await documentService.getDetail(id);
    setSelectedDetail(detail);
    setDetailOpen(true);
  };

  const handleSaveForm = async (values: {
    templateId: string;
    title: string;
    creatorOuId: number;
    data: string;
    attachmentIds: string[];
    submitNow: boolean;
  }) => {
    setSaving(true);
    try {
      let saved: DocumentDto;
      if (editingDoc) {
        saved = await documentService.update({
          id: editingDoc.id,
          title: values.title,
          creatorOuId: editingDoc.status === DocumentStatus.Draft ? values.creatorOuId : undefined,
          data: values.data,
          rowVersion: editingDoc.rowVersion,
          attachmentIds: values.attachmentIds,
        });
      } else {
        saved = await documentService.create({
          templateId: values.templateId,
          title: values.title,
          creatorOuId: values.creatorOuId,
          data: values.data,
          attachmentIds: values.attachmentIds,
        });
      }

      if (values.submitNow) {
        await documentService.submit({ documentId: saved.id, rowVersion: saved.rowVersion });
      }

      message.success(L('SavedSuccessfully'));
      setFormOpen(false);
      fetchList();
    } finally {
      setSaving(false);
    }
  };

  const handleDirectSubmit = async (row: DocumentDto) => {
    await documentService.submit({ documentId: row.id, rowVersion: row.rowVersion });
    message.success(L('SavedSuccessfully'));
    fetchList();
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const res = await documentService.exportToExcel({
        keyword: keyword || undefined,
        status: statusFilter,
      });

      const byteCharacters = atob(res.base64Content);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: res.contentType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = res.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      message.success('Xuất dữ liệu Excel thành công');
    } catch (err: any) {
      console.error('Export error:', err);
      message.error(err?.response?.data?.error?.message || 'Không thể xuất danh sách hồ sơ');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      title: L('DocumentNo'),
      dataIndex: 'documentNo',
      key: 'documentNo',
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
      dataIndex: 'title',
      key: 'title',
      render: (val: string) => <span className="font-medium">{val}</span>,
    },
    {
      title: L('TemplateName'),
      dataIndex: 'templateName',
      key: 'templateName',
    },
    {
      title: L('CurrentStep'),
      dataIndex: 'currentStepName',
      key: 'currentStepName',
      render: (val: string) => val || '—',
    },
    {
      title: L('Status'),
      dataIndex: 'status',
      key: 'status',
      render: (status: DocumentStatus) => {
        const meta = DocumentStatusKey[status];
        return <StatusPill tone={documentStatusToTone(status)}>{L(meta.key)}</StatusPill>;
      },
    },
    {
      title: L('Actions'),
      key: 'actions',
      align: 'right' as const,
      width: 130,
      render: (_: unknown, row: DocumentDto) => {
        const isEditable = canEditDocument(row);
        return (
          <Space>
            <Tooltip title={L('View')}>
              <Button
                size="small"
                icon={<EyeOutlined />}
                onClick={() => handleOpenDetail(row.id)}
              />
            </Tooltip>
            {isEditable && (
              <>
                <Tooltip title={L('Edit')}>
                  <Button
                    size="small"
                    icon={<EditOutlined />}
                    onClick={() => handleOpenEdit(row.id)}
                  />
                </Tooltip>
                <Popconfirm
                  title={L('SubmitDocument')}
                  onConfirm={() => handleDirectSubmit(row)}
                  okText={L('Confirm')}
                  cancelText={L('Cancel')}
                >
                  <Tooltip title={L('SubmitDocument')}>
                    <Button size="small" type="primary" icon={<SendOutlined />} />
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
      title={L('DocumentListTitle')}
      extra={
        <Space>
          <Button
            icon={<DownloadOutlined />}
            loading={exporting}
            onClick={handleExport}
          >
            Xuất Excel
          </Button>
          {canCreate && (
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => {
                setEditingDoc(null);
                setFormOpen(true);
              }}
            >
              {L('Create')}
            </Button>
          )}
        </Space>
      }
    >
      {/* Desktop Filter Bar */}
      <div className="mb-4 hidden flex-wrap gap-3 sm:flex">
        <Input
          placeholder={L('SearchWithThreeDot')}
          prefix={<SearchOutlined className="text-[#919EAB]" />}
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
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          className="w-44"
          options={getDocumentStatusOptions()}
        />
      </div>

      {/* Mobile Compact Search + Filter Drawer Trigger */}
      <div className="mb-3 flex items-center gap-2 sm:hidden">
        <Input
          placeholder={L('SearchWithThreeDot')}
          prefix={<SearchOutlined className="text-[#919EAB]" />}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          className="min-h-[44px] flex-1"
          allowClear
        />
        <Button
          icon={<FilterOutlined />}
          onClick={() => setFilterDrawerOpen(true)}
          className="min-h-[44px] shrink-0"
        >
          {statusFilter !== undefined ? '1' : ''}
        </Button>
      </div>

      <ResponsiveTableCardList<DocumentDto>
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
        renderMobileCard={(row) => {
          const meta = DocumentStatusKey[row.status];
          const isEditable = canEditDocument(row);
          return (
            <MobileTouchCard
              code={row.documentNo || 'DRAFT'}
              statusNode={<StatusPill tone={documentStatusToTone(row.status)}>{L(meta.key)}</StatusPill>}
              title={row.title}
              subTitle={[row.templateName, row.currentStepName].filter(Boolean).join(' • ')}
              metricSub={new Date(row.creationTime).toLocaleDateString('vi-VN')}
              onClick={() => handleOpenDetail(row.id)}
              actionNode={
                isEditable ? (
                  <>
                    <Button
                      size="small"
                      icon={<EditOutlined />}
                      onClick={() => handleOpenEdit(row.id)}
                      className="min-h-[34px]"
                    >
                      {L('Edit')}
                    </Button>
                    <Popconfirm
                      title={L('SubmitDocument')}
                      onConfirm={() => handleDirectSubmit(row)}
                      okText={L('Confirm')}
                      cancelText={L('Cancel')}
                    >
                      <Button size="small" type="primary" icon={<SendOutlined />} className="min-h-[34px]">
                        {L('SubmitDocument')}
                      </Button>
                    </Popconfirm>
                  </>
                ) : undefined
              }
            />
          );
        }}
      />

      <Drawer
        placement="bottom"
        height="auto"
        open={filterDrawerOpen}
        onClose={() => setFilterDrawerOpen(false)}
        title={L('Status')}
      >
        <Select
          placeholder={L('Status')}
          allowClear
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
            setFilterDrawerOpen(false);
          }}
          className="w-full"
          options={getDocumentStatusOptions()}
        />
      </Drawer>

      <DocumentFormModal
        open={formOpen}
        editingDoc={editingDoc}
        saving={saving}
        onCancel={() => setFormOpen(false)}
        onSave={handleSaveForm}
      />

      <DocumentDetailModal
        open={detailOpen}
        document={selectedDetail}
        onCancel={() => setDetailOpen(false)}
      />
    </Card>
  );
};

export default DocumentsPage;
