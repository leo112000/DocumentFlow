import React, { useCallback, useEffect, useState } from 'react';
import { Button, Input, Popconfirm, Table, Tag, Tooltip, message } from 'antd';
import { DeleteOutlined, IdcardOutlined, UserAddOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import AddUnitItemsModal from '@/components/OrganizationUnits/AddUnitItemsModal';
import EditMemberRolesModal from '@/components/OrganizationUnits/EditMemberRolesModal';
import { L, Lf } from '@/lib/abpUtility';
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
  const [editingMember, setEditingMember] = useState<OrganizationUnitUserListDto | null>(null);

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
      title: L('UserName'),
      dataIndex: 'userName',
      key: 'userName',
      render: (t) => <span className="font-medium text-[#1C1917]">{t}</span>,
    },
    {
      title: L('FullName'),
      key: 'fullName',
      render: (_, r) => `${r.name} ${r.surname}`,
    },
    {
      title: L('EmailAddress'),
      dataIndex: 'emailAddress',
      key: 'emailAddress',
      className: 'text-[#57534E]',
    },
    {
      title: 'Vai trò trong phòng',
      key: 'roles',
      render: (_, r) => {
        if (!r.roles || r.roles.length === 0) {
          return <span className="text-stone-400 italic text-xs">Chưa phân vai trò</span>;
        }
        return (
          <div className="flex flex-wrap gap-1">
            {r.roles.map((role) => {
              const isManager =
                role.roleName.toLowerCase().includes('manager') ||
                role.roleDisplayName.toLowerCase().includes('trưởng') ||
                role.roleDisplayName.toLowerCase().includes('giám đốc');
              return (
                <Tag
                  key={role.roleId}
                  color={isManager ? 'gold' : 'blue'}
                  className={isManager ? 'font-medium' : ''}
                >
                  {role.roleDisplayName || role.roleName}
                </Tag>
              );
            })}
          </div>
        );
      },
    },
    ...(canManageMembers
      ? [
          {
            title: L('Actions'),
            key: 'actions',
            width: 110,
            align: 'right' as const,
            render: (_: any, r: OrganizationUnitUserListDto) => (
              <div className="flex items-center justify-end gap-1">
                <Tooltip title="Phân vai trò trong phòng">
                  <Button
                    type="text"
                    size="small"
                    className="text-blue-600 hover:text-blue-700"
                    icon={<IdcardOutlined />}
                    onClick={() => setEditingMember(r)}
                  />
                </Tooltip>
                <Popconfirm
                  title={Lf('RemoveMemberConfirm', r.userName)}
                  onConfirm={async () => {
                    await removeMember(unit.id, r.id);
                    message.success(L('MemberRemoved'));
                    loadData();
                  }}
                  okText={L('Delete')}
                  cancelText={L('Cancel')}
                  okButtonProps={{ danger: true }}
                >
                  <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                </Popconfirm>
              </div>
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
          placeholder={L('SearchMembers')}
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
            onClick={() => setAddOpen(true)}
          >
            {L('AddMembers')}
          </Button>
        )}
      </div>

      <Table
        rowKey="id"
        columns={columns}
        dataSource={members.items}
        loading={loadingMembers}
        size="small"
        scroll={{ x: 'max-content' }}
        pagination={{
          current: page,
          pageSize: 10,
          total: members.totalCount,
          showSizeChanger: true,
          showTotal: (total) => (
            <span className="text-slate-500 font-medium text-xs sm:text-sm">
              Tổng cộng: <strong className="text-slate-800 tabular-nums">{total.toLocaleString('vi-VN')}</strong> thành viên
            </span>
          ),
          onChange: setPage,
        }}
      />

      <AddUnitItemsModal
        open={addOpen}
        title={Lf('AddMembersToUnit', unit.displayName)}
        searchPlaceholder={L('FilterUsersPlaceholder')}
        emptyText={L('NoAvailableUsers')}
        onFetchCandidates={fetchCandidates}
        onSubmit={async (userIds) => {
          await addMembers(unit.id, userIds);
          message.success(L('MembersAdded'));
          loadData();
        }}
        onClose={() => setAddOpen(false)}
      />

      <EditMemberRolesModal
        open={!!editingMember}
        unit={unit}
        member={editingMember}
        onClose={() => setEditingMember(null)}
        onSuccess={loadData}
      />
    </div>
  );
};

export default UnitMembersTab;
