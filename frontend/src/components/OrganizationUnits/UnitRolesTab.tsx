import React, { useCallback, useEffect, useState } from 'react';
import { Button, Input, Popconfirm, Table, Tag, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import AddUnitItemsModal from '@/components/OrganizationUnits/AddUnitItemsModal';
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
      title: 'Display Name',
      dataIndex: 'displayName',
      key: 'displayName',
      render: (t) => <span className="font-medium text-slate-800">{t}</span>,
    },
    {
      title: 'Role Name',
      dataIndex: 'name',
      key: 'name',
      render: (t) => <Tag>{t}</Tag>,
    },
    ...(canManageRoles
      ? [
          {
            title: 'Actions',
            key: 'actions',
            width: 90,
            align: 'right' as const,
            render: (_: any, r: OrganizationUnitRoleListDto) => (
              <Popconfirm
                title={`Remove role ${r.displayName}?`}
                onConfirm={async () => {
                  await removeOuRole(unit.id, r.id);
                  message.success('Role removed');
                  loadData();
                }}
                okText="Remove"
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
          placeholder="Search roles..."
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
            className="!bg-indigo-600"
            onClick={() => setAddOpen(true)}
          >
            Add Roles
          </Button>
        )}
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={ouRoles.items}
        loading={loadingRoles}
        size="small"
        pagination={{
          current: page,
          pageSize: 10,
          total: ouRoles.totalCount,
          onChange: setPage,
        }}
      />

      <AddUnitItemsModal
        open={addOpen}
        title={`Add Roles to ${unit.displayName}`}
        searchPlaceholder="Filter roles..."
        emptyText="No available roles"
        onFetchCandidates={fetchCandidates}
        onSubmit={async (roleIds) => {
          await addOuRoles(unit.id, roleIds);
          message.success('Roles added');
          loadData();
        }}
        onClose={() => setAddOpen(false)}
      />
    </div>
  );
};

export default UnitRolesTab;
