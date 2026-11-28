import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Tag, message } from 'antd';
import { PlusOutlined, SearchOutlined, StopOutlined } from '@ant-design/icons';
import { ResponsiveTableCardList, MobileTouchCard } from '@/components/Common/ResponsiveTableCardList';
import StatusPill from '@/components/Common/StatusPill';
import DelegationFormModal from '@/components/Delegations/DelegationFormModal';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, getAbp, L } from '@/lib/abpUtility';
import { delegationService, type DelegationDto } from '@/services/delegationService';

export const DelegationsPage: React.FC = () => {
  const [items, setItems] = useState<DelegationDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);

  const canManage = isGranted(PermissionNames.DocumentFlow_Delegations_Manage);
  const canManageAll = isGranted(PermissionNames.DocumentFlow_Delegations_ManageAll);
  const currentUserId = getAbp()?.session?.userId;

  const fetchList = useCallback(async (kw = keyword, p = page) => {
    setLoading(true);
    try {
      const res = await delegationService.getList({
        keyword: kw || undefined,
        skipCount: (p - 1) * 10,
        maxResultCount: 10,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } finally {
      setLoading(false);
    }
  }, [keyword, page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const handleCreate = async (values: {
    toUserId: number;
    startDate: string;
    endDate: string;
    reason?: string;
  }) => {
    setSaving(true);
    try {
      await delegationService.create(values);
      message.success(L('SavedSuccessfully'));
      setModalOpen(false);
      fetchList();
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id: string) => {
    setDeactivatingId(id);
    try {
      await delegationService.deactivate(id);
      message.success(L('SavedSuccessfully'));
      fetchList();
    } catch (err: unknown) {
      const errorMsg =
        (err as { response?: { data?: { error?: { message?: string } } }; message?: string })?.response?.data?.error?.message ||
        (err as Error)?.message ||
        L('OperationFailed');
      message.error(errorMsg);
    } finally {
      setDeactivatingId(null);
    }
  };

  const columns = [
    {
      title: L('FromUser'),
      dataIndex: 'fromUserName',
      key: 'fromUserName',
    },
    {
      title: L('ToUser'),
      dataIndex: 'toUserName',
      key: 'toUserName',
      render: (val: string) => <span className="font-medium">{val}</span>,
    },
    {
      title: L('StartDate'),
      dataIndex: 'startDate',
      key: 'startDate',
      render: (val: string) => new Date(val).toLocaleString(),
    },
    {
      title: L('EndDate'),
      dataIndex: 'endDate',
      key: 'endDate',
      render: (val: string) => new Date(val).toLocaleString(),
    },
    {
      title: L('Reason'),
      dataIndex: 'reason',
      key: 'reason',
      render: (val: string) => val || '—',
    },
    {
      title: L('Status'),
      dataIndex: 'isActive',
      key: 'isActive',
      render: (val: boolean) => (
        <Tag color={val ? 'green' : 'default'}>{val ? L('Effective') : L('Disabled')}</Tag>
      ),
    },
    {
      title: L('Actions'),
      key: 'actions',
      align: 'right' as const,
      render: (_: unknown, row: DelegationDto) => {
        const canDeactivateThis =
          canManage && row.isActive && (canManageAll || row.fromUserId === currentUserId || row.toUserId === currentUserId);
        return canDeactivateThis ? (
          <Popconfirm
            title={L('DeactivateConfirm')}
            onConfirm={() => handleDeactivate(row.id)}
            okText={L('Confirm')}
            cancelText={L('Cancel')}
            okButtonProps={{ loading: deactivatingId === row.id }}
          >
            <Button size="small" danger icon={<StopOutlined />} loading={deactivatingId === row.id}>
              {L('Deactivate')}
            </Button>
          </Popconfirm>
        ) : null;
      },
    },
  ];

  return (
    <Card
      title={L('DelegationTitle')}
      extra={
        canManage && (
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setModalOpen(true)}>
            {L('Create')}
          </Button>
        )
      }
    >
      <div className="mb-4">
        <Input
          placeholder={L('SearchWithThreeDot')}
          prefix={<SearchOutlined className="text-slate-400" />}
          value={keyword}
          onChange={(e) => {
            setKeyword(e.target.value);
            setPage(1);
          }}
          className="max-w-sm"
          allowClear
        />
      </div>

      <ResponsiveTableCardList<DelegationDto>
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
        renderMobileCard={(row) => (
          <MobileTouchCard
            code={row.isActive ? 'ACTIVE' : 'EXPIRED'}
            statusNode={
              <StatusPill tone={row.isActive ? 'approved' : 'draft'}>
                {row.isActive ? L('Effective') : L('Disabled')}
              </StatusPill>
            }
            title={`${row.fromUserName} ➔ ${row.toUserName}`}
            subTitle={row.reason || `${new Date(row.startDate).toLocaleDateString()} - ${new Date(row.endDate).toLocaleDateString()}`}
            metricSub={new Date(row.endDate).toLocaleDateString('vi-VN')}
            actionNode={
              canManage && row.isActive && (canManageAll || row.fromUserId === currentUserId || row.toUserId === currentUserId) ? (
                <Popconfirm
                  title={L('DeactivateConfirm')}
                  onConfirm={() => handleDeactivate(row.id)}
                  okText={L('Confirm')}
                  cancelText={L('Cancel')}
                  okButtonProps={{ loading: deactivatingId === row.id }}
                >
                  <Button size="small" danger icon={<StopOutlined />} className="min-h-[34px]" loading={deactivatingId === row.id}>
                    {L('Deactivate')}
                  </Button>
                </Popconfirm>
              ) : undefined
            }
          />
        )}
      />

      <DelegationFormModal
        open={modalOpen}
        saving={saving}
        onCancel={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />
    </Card>
  );
};

export default DelegationsPage;
