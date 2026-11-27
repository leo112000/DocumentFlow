import React, { useCallback, useEffect, useState } from 'react';
import { Button, Input, Popconfirm, Table, message } from 'antd';
import { DeleteOutlined, UserAddOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import AddUnitItemsModal from '@/components/OrganizationUnits/AddUnitItemsModal';
import {
  type OrganizationUnitDto,
  type OrganizationUnitUserListDto,
  organizationUnitService,
} from '@/services/organizationUnitService';
import { useOrganizationUnitStore } from '@/stores/useOrganizationUnitStore';

interface UnitMembersTabProps {
  unit: OrganizationUnitDto;
  canManageMembers: boolean;
}

export const UnitMembersTab: React.FC<UnitMembersTabProps> = ({ unit, canManageMembers }) => {
  const { members, loadingMembers, fetchMembers, addMembers, removeMember } = useOrganizationUnitStore();
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState('');
  const [addOpen, setAddOpen] = useState(false);

  useEffect(() => {
    setPage(1);
  }, [unit.id]);

  const loadData = useCallback(() => {
    fetchMembers({
      id: unit.id,
      keyword: keyword || undefined,
      skipCount: (page - 1) * 10,
      maxResultCount: 10,
    });
  }, [fetchMembers, keyword, page, unit.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const fetchCandidates = useCallback(
    async (filter: string) => {
      const res = await organizationUnitService.findUsers({
        organizationUnitId: unit.id,
        filter: filter || undefined,
        skipCount: 0,
        maxResultCount: 50,
      });
      return res.items;
    },
    [unit.id]
  );

  const columns: ColumnsType<OrganizationUnitUserListDto> = [
    {
      title: 'Username',
      dataIndex: 'userName',
      key: 'userName',
      render: (t) => <span className="font-medium text-slate-800">{t}</span>,
    },
    {
      title: 'Full Name',
      key: 'fullName',
      render: (_, r) => `${r.name} ${r.surname}`,
    },
    {
      title: 'Email',
      dataIndex: 'emailAddress',
      key: 'emailAddress',
      className: 'text-slate-500',
    },
    ...(canManageMembers
      ? [
          {
            title: 'Actions',
            key: 'actions',
            width: 90,
            align: 'right' as const,
            render: (_: any, r: OrganizationUnitUserListDto) => (
              <Popconfirm
                title={`Remove ${r.userName} from this unit?`}
                onConfirm={async () => {
                  await removeMember(unit.id, r.id);
                  message.success('Member removed');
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
          placeholder="Search members..."
          onSearch={(v) => {
            setPage(1);
            setKeyword(v);
          }}
          className="w-60"
        />
        {canManageMembers && (
          <Button
            type="primary"
            icon={<UserAddOutlined />}
            className="!bg-indigo-600"
            onClick={() => setAddOpen(true)}
          >
            Add Members
          </Button>
        )}
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={members.items}
        loading={loadingMembers}
        size="small"
        pagination={{
          current: page,
          pageSize: 10,
          total: members.totalCount,
          onChange: setPage,
        }}
      />

      <AddUnitItemsModal
        open={addOpen}
        title={`Add Members to ${unit.displayName}`}
        searchPlaceholder="Filter users..."
        emptyText="No available users"
        onFetchCandidates={fetchCandidates}
        onSubmit={async (userIds) => {
          await addMembers(unit.id, userIds);
          message.success('Members added');
          loadData();
        }}
        onClose={() => setAddOpen(false)}
      />
    </div>
  );
};

export default UnitMembersTab;
