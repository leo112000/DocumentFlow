import React, { useCallback, useEffect, useState } from 'react';
import { Button, Input, Popconfirm, Table, Tag, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import AddUnitItemsModal from '@/components/OrganizationUnits/AddUnitItemsModal';
import { L, Lf } from '@/lib/abpUtility';
import {
  type OrganizationUnitDto,
  type OrganizationUnitRoleListDto,
  organizationUnitService,
} from '@/services/organizationUnitService';
import { useOrganizationUnitStore } from '@/stores/useOrganizationUnitStore';

interface UnitRolesTabProps {
  unit: OrganizationUnitDto;
  canManageRoles: boolean;
}

export const UnitRolesTab: React.FC<UnitRolesTabProps> = ({ unit, canManageRoles }) => {
  const { ouRoles, loadingRoles, fetchOuRoles, addOuRoles, removeOuRole } = useOrganizationUnitStore();
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [unit.id]);

  const loadData = useCallback(() => {
    fetchOuRoles({
      id: unit.id,
      keyword: keyword || undefined,
      skipCount: (page - 1) * 10,
      maxResultCount: 10,
    });
  }, [fetchOuRoles, keyword, page, unit.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const fetchCandidates = useCallback(
    async (filter: string) => {
      const res = await organizationUnitService.findRoles({
        organizationUnitId: unit.id,
        filter: filter || undefined,
        skipCount: 0,
        maxResultCount: 50,
      });
      return res.items;
    },
    [unit.id]
  );

  const columns: ColumnsType<OrganizationUnitRoleListDto> = [
    {
      title: L('DisplayName'),
      dataIndex: 'displayName',
      key: 'displayName',
      render: (t) => <span className="font-medium text-[#1C1917]">{t}</span>,
    },
    {
      title: L('RoleName'),
      dataIndex: 'name',
      key: 'name',
      render: (t) => <Tag>{t}</Tag>,
    },
    ...(canManageRoles
      ? [
          {
            title: L('Actions'),
            key: 'actions',
            width: 90,
            align: 'right' as const,
            render: (_: any, r: OrganizationUnitRoleListDto) => (
              <Popconfirm
                title={Lf('RemoveRoleConfirm', r.displayName)}
                onConfirm={async () => {
                  await removeOuRole(unit.id, r.id);
                  message.success(L('RoleRemoved'));
                  loadData();
                }}
                okText={L('Delete')}
                cancelText={L('Cancel')}
                okButtonProps={{ danger: true }}
              >
                <Button type="text" size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Input.Search
          allowClear
          placeholder={L('SearchRoles')}
          onSearch={(v) => {
            setPage(1);
            setKeyword(v);
          }}
          className="w-60"
        />
        {canManageRoles && (
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setAddOpen(true)}
          >
            {L('AddRoles')}
          </Button>
        )}
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={ouRoles.items}
        loading={loadingRoles}
        size="small"
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize: 10,
          total: ouRoles.totalCount,
          showSizeChanger: true,
          showTotal: (total) => (
            <span className="text-slate-500 font-medium text-xs sm:text-sm">
              Tổng cộng: <strong className="text-slate-800 tabular-nums">{total.toLocaleString('vi-VN')}</strong> vai trò
            </span>
          ),
          onChange: setPage,
        }}
      />

      <AddUnitItemsModal
        open={addOpen}
        title={Lf('AddRolesToUnit', unit.displayName)}
        searchPlaceholder={L('FilterRolesPlaceholder')}
        emptyText={L('NoAvailableRoles')}
        onFetchCandidates={fetchCandidates}
        onSubmit={async (roleIds) => {
          await addOuRoles(unit.id, roleIds);
          message.success(L('RolesAdded'));
          loadData();
        }}
        onClose={() => setAddOpen(false)}
      />
    </div>
  );
};

export default UnitRolesTab;
