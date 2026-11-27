import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Col,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Tree,
  TreeSelect,
  Typography,
  message,
} from 'antd';
import type { DataNode } from 'antd/es/tree';
import {
  ApartmentOutlined,
  DeleteOutlined,
  DragOutlined,
  EditOutlined,
  FolderAddOutlined,
  PlusOutlined,
  SafetyCertificateOutlined,
  TeamOutlined,
  UserAddOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { isGranted } from '@/lib/abpUtility';
import {
  type NameValueDto,
  type OrganizationUnitDto,
  type OrganizationUnitRoleListDto,
  type OrganizationUnitUserListDto,
  organizationUnitService,
} from '@/services/organizationUnitService';
import { useOrganizationUnitStore } from '@/stores/useOrganizationUnitStore';

function buildTreeNodes(
  units: OrganizationUnitDto[],
  parentId: number | null,
  search: string
): DataNode[] {
  const children = units.filter((u) => (u.parentId ?? null) === parentId);
  const q = search.trim().toLowerCase();

  return children
    .map((u) => {
      const subNodes = buildTreeNodes(units, u.id, search);
      const matches = !q || u.displayName.toLowerCase().includes(q) || u.code.includes(q);
      if (!matches && subNodes.length === 0) return null;

      return {
        key: u.id,
        title: u.displayName,
        children: subNodes,
      } as DataNode;
    })
    .filter(Boolean) as DataNode[];
}

function buildTreeSelectData(units: OrganizationUnitDto[], excludeId?: number | null): any[] {
  const build = (parentId: number | null): any[] =>
    units
      .filter((u) => (u.parentId ?? null) === parentId && u.id !== excludeId)
      .map((u) => ({
        title: u.displayName,
        value: u.id,
        children: build(u.id),
      }));
  return [{ title: '(Root — Top Level)', value: 0 }, ...build(null)];
}

export const OrganizationUnitsPage: React.FC = () => {
  const {
    units,
    selectedUnitId,
    loadingTree,
    members,
    loadingMembers,
    ouRoles,
    loadingRoles,
    setSelectedUnitId,
    fetchUnits,
    createUnit,
    updateUnit,
    moveUnit,
    deleteUnit,
    fetchMembers,
    addMembers,
    removeMember,
    fetchOuRoles,
    addOuRoles,
    removeOuRole,
  } = useOrganizationUnitStore();

  const canManageTree = isGranted('Pages.OrganizationUnits.ManageOrganizationTree');
  const canManageMembers = isGranted('Pages.OrganizationUnits.ManageMembers');
  const canManageRoles = isGranted('Pages.OrganizationUnits.ManageRoles');

  const [treeSearch, setTreeSearch] = useState('');
  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<OrganizationUnitDto | null>(null);
  const [parentIdForCreate, setParentIdForCreate] = useState<number | null>(null);
  const [unitSaving, setUnitSaving] = useState(false);
  const [unitForm] = Form.useForm();

  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [movingUnit, setMovingUnit] = useState<OrganizationUnitDto | null>(null);
  const [newParentId, setNewParentId] = useState<number>(0);
  const [moveSaving, setMoveSaving] = useState(false);

  // Members pagination & add modal
  const [memberPage, setMemberPage] = useState(1);
  const [memberKeyword, setMemberKeyword] = useState('');
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [candidateUsers, setCandidateUsers] = useState<NameValueDto[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [userFilter, setUserFilter] = useState('');
  const [addingUsers, setAddingUsers] = useState(false);

  // Roles pagination & add modal
  const [rolePage, setRolePage] = useState(1);
  const [roleKeyword, setRoleKeyword] = useState('');
  const [addRoleOpen, setAddRoleOpen] = useState(false);
  const [candidateRoles, setCandidateRoles] = useState<NameValueDto[]>([]);
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [addingRoles, setAddingRoles] = useState(false);

  useEffect(() => {
    fetchUnits();
  }, [fetchUnits]);

  useEffect(() => {
    if (units.length > 0) {
      setExpandedKeys((prev) => Array.from(new Set([...prev, ...units.map((u) => u.id)])));
    }
  }, [units]);

  const selectedUnit = useMemo(
    () => units.find((u) => u.id === selectedUnitId) || null,
    [units, selectedUnitId]
  );

  const loadMembers = useCallback(() => {
    if (!selectedUnitId) return;
    fetchMembers({
      id: selectedUnitId,
      keyword: memberKeyword || undefined,
      skipCount: (memberPage - 1) * 10,
      maxResultCount: 10,
    });
  }, [fetchMembers, memberKeyword, memberPage, selectedUnitId]);

  const loadOuRoles = useCallback(() => {
    if (!selectedUnitId) return;
    fetchOuRoles({
      id: selectedUnitId,
      keyword: roleKeyword || undefined,
      skipCount: (rolePage - 1) * 10,
      maxResultCount: 10,
    });
  }, [fetchOuRoles, roleKeyword, rolePage, selectedUnitId]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    loadOuRoles();
  }, [loadOuRoles]);

  const treeData = useMemo(() => buildTreeNodes(units, null, treeSearch), [units, treeSearch]);

  const openCreateUnit = (parentId: number | null) => {
    setEditingUnit(null);
    setParentIdForCreate(parentId);
    unitForm.resetFields();
    setUnitModalOpen(true);
  };

  const openEditUnit = (unit: OrganizationUnitDto) => {
    setEditingUnit(unit);
    setParentIdForCreate(unit.parentId ?? null);
    unitForm.setFieldsValue({ displayName: unit.displayName });
    setUnitModalOpen(true);
  };

  const handleSaveUnit = async () => {
    const values = await unitForm.validateFields();
    setUnitSaving(true);
    try {
      if (editingUnit) {
        await updateUnit({ id: editingUnit.id, displayName: values.displayName });
        message.success('Department updated');
      } else {
        await createUnit({ parentId: parentIdForCreate, displayName: values.displayName });
        message.success('Department created');
      }
      setUnitModalOpen(false);
    } finally {
      setUnitSaving(false);
    }
  };

  const openMoveModal = (unit: OrganizationUnitDto) => {
    setMovingUnit(unit);
    setNewParentId(unit.parentId ?? 0);
    setMoveModalOpen(true);
  };

  const handleMoveUnit = async () => {
    if (!movingUnit) return;
    setMoveSaving(true);
    try {
      await moveUnit({
        id: movingUnit.id,
        newParentId: newParentId === 0 ? null : newParentId,
      });
      message.success('Department moved');
      setMoveModalOpen(false);
    } finally {
      setMoveSaving(false);
    }
  };

  const loadCandidateUsers = useCallback(
    async (filterVal: string) => {
      if (!selectedUnitId) return;
      const res = await organizationUnitService.findUsers({
        organizationUnitId: selectedUnitId,
        filter: filterVal || undefined,
        skipCount: 0,
        maxResultCount: 50,
      });
      setCandidateUsers(res.items);
    },
    [selectedUnitId]
  );

  const loadCandidateRoles = useCallback(
    async (filterVal: string) => {
      if (!selectedUnitId) return;
      const res = await organizationUnitService.findRoles({
        organizationUnitId: selectedUnitId,
        filter: filterVal || undefined,
        skipCount: 0,
        maxResultCount: 50,
      });
      setCandidateRoles(res.items);
    },
    [selectedUnitId]
  );

  const memberColumns: ColumnsType<OrganizationUnitUserListDto> = [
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
                  if (!selectedUnitId) return;
                  await removeMember(selectedUnitId, r.id);
                  message.success('Member removed');
                  loadMembers();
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

  const roleColumns: ColumnsType<OrganizationUnitRoleListDto> = [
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
                  if (!selectedUnitId) return;
                  await removeOuRole(selectedUnitId, r.id);
                  message.success('Role removed');
                  loadOuRoles();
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
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <Typography.Title level={4} className="!mb-0.5">
            Organization Units
          </Typography.Title>
          <Typography.Text className="text-xs text-slate-500">
            Manage multi-level department hierarchy, members, and default roles
          </Typography.Text>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        {/* Left: Organization Tree */}
        <Col xs={24} lg={9}>
          <Card
            className="h-full rounded-xl border-slate-200 shadow-sm"
            loading={loadingTree && units.length === 0}
            title={
              <Space>
                <ApartmentOutlined className="text-indigo-600" />
                <span>Organization Tree</span>
              </Space>
            }
            extra={
              canManageTree && (
                <Button
                  type="primary"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() => openCreateUnit(null)}
                  className="!bg-indigo-600"
                >
                  Add Root
                </Button>
              )
            }
          >
            <Input.Search
              allowClear
              placeholder="Filter departments..."
              value={treeSearch}
              onChange={(e) => setTreeSearch(e.target.value)}
              className="mb-3"
            />

            {treeData.length === 0 ? (
              <Empty
                description="No departments yet"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              >
                {canManageTree && (
                  <Button type="primary" onClick={() => openCreateUnit(null)}>
                    Create Root Department
                  </Button>
                )}
              </Empty>
            ) : (
              <Tree
                blockNode
                expandedKeys={expandedKeys}
                onExpand={(keys) => setExpandedKeys(keys)}
                selectedKeys={selectedUnitId ? [selectedUnitId] : []}
                onSelect={(keys) => {
                  if (keys.length > 0) {
                    setMemberPage(1);
                    setRolePage(1);
                    setSelectedUnitId(Number(keys[0]));
                  }
                }}
                treeData={treeData}
                titleRender={(node) => {
                  const unit = units.find((u) => u.id === Number(node.key));
                  if (!unit) return node.title as React.ReactNode;
                  return (
                    <div className="group flex items-center justify-between py-0.5 pr-1">
                      <div className="flex items-center gap-2 truncate">
                        <span className="truncate font-medium text-slate-700">{unit.displayName}</span>
                        <Badge
                          count={unit.memberCount}
                          showZero
                          color="#e0e7ff"
                          style={{ color: '#4338ca', fontSize: 11, boxShadow: 'none' }}
                        />
                      </div>

                      {canManageTree && (
                        <div
                          className="hidden items-center gap-0.5 group-hover:flex"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Tooltip title="Add child unit">
                            <Button
                              type="text"
                              size="small"
                              icon={<FolderAddOutlined />}
                              onClick={() => openCreateUnit(unit.id)}
                            />
                          </Tooltip>
                          <Tooltip title="Edit">
                            <Button
                              type="text"
                              size="small"
                              icon={<EditOutlined />}
                              onClick={() => openEditUnit(unit)}
                            />
                          </Tooltip>
                          <Tooltip title="Move">
                            <Button
                              type="text"
                              size="small"
                              icon={<DragOutlined />}
                              onClick={() => openMoveModal(unit)}
                            />
                          </Tooltip>
                          <Popconfirm
                            title={`Delete "${unit.displayName}" and all sub-units?`}
                            onConfirm={async () => {
                              await deleteUnit(unit.id);
                              message.success('Department deleted');
                            }}
                            okText="Delete"
                            okButtonProps={{ danger: true }}
                          >
                            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                          </Popconfirm>
                        </div>
                      )}
                    </div>
                  );
                }}
              />
            )}
          </Card>
        </Col>

        {/* Right: Selected Unit Members & Roles */}
        <Col xs={24} lg={15}>
          <Card
            className="h-full rounded-xl border-slate-200 shadow-sm"
            title={
              selectedUnit ? (
                <div className="flex items-center justify-between">
                  <Space>
                    <span className="font-semibold text-slate-800">{selectedUnit.displayName}</span>
                    <Tag color="indigo" className="rounded-full text-xs">
                      Code: {selectedUnit.code}
                    </Tag>
                  </Space>
                </div>
              ) : (
                'Select a Department'
              )
            }
          >
            {!selectedUnit ? (
              <Empty description="Select an organization unit on the left to view members and roles" />
            ) : (
              <Tabs
                items={[
                  {
                    key: 'members',
                    label: (
                      <span>
                        <TeamOutlined className="mr-1.5" />
                        Members ({selectedUnit.memberCount})
                      </span>
                    ),
                    children: (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Input.Search
                            allowClear
                            placeholder="Search members..."
                            onSearch={(v) => {
                              setMemberPage(1);
                              setMemberKeyword(v);
                            }}
                            className="w-60"
                          />
                          {canManageMembers && (
                            <Button
                              type="primary"
                              icon={<UserAddOutlined />}
                              className="!bg-indigo-600"
                              onClick={() => {
                                setSelectedUserIds([]);
                                setUserFilter('');
                                loadCandidateUsers('');
                                setAddMemberOpen(true);
                              }}
                            >
                              Add Members
                            </Button>
                          )}
                        </div>

                        <Table
                          rowKey="id"
                          columns={memberColumns}
                          dataSource={members.items}
                          loading={loadingMembers}
                          size="small"
                          pagination={{
                            current: memberPage,
                            pageSize: 10,
                            total: members.totalCount,
                            onChange: setMemberPage,
                          }}
                        />
                      </div>
                    ),
                  },
                  {
                    key: 'roles',
                    label: (
                      <span>
                        <SafetyCertificateOutlined className="mr-1.5" />
                        Roles ({selectedUnit.roleCount})
                      </span>
                    ),
                    children: (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Input.Search
                            allowClear
                            placeholder="Search roles..."
                            onSearch={(v) => {
                              setRolePage(1);
                              setRoleKeyword(v);
                            }}
                            className="w-60"
                          />
                          {canManageRoles && (
                            <Button
                              type="primary"
                              icon={<PlusOutlined />}
                              className="!bg-indigo-600"
                              onClick={() => {
                                setSelectedRoleIds([]);
                                setRoleFilter('');
                                loadCandidateRoles('');
                                setAddRoleOpen(true);
                              }}
                            >
                              Add Roles
                            </Button>
                          )}
                        </div>

                        <Table
                          rowKey="id"
                          columns={roleColumns}
                          dataSource={ouRoles.items}
                          loading={loadingRoles}
                          size="small"
                          pagination={{
                            current: rolePage,
                            pageSize: 10,
                            total: ouRoles.totalCount,
                            onChange: setRolePage,
                          }}
                        />
                      </div>
                    ),
                  },
                ]}
              />
            )}
          </Card>
        </Col>
      </Row>

      {/* Create / Edit Department Modal */}
      <Modal
        title={
          editingUnit
            ? `Edit "${editingUnit.displayName}"`
            : parentIdForCreate
              ? 'Add Child Department'
              : 'Add Root Department'
        }
        open={unitModalOpen}
        onCancel={() => setUnitModalOpen(false)}
        onOk={handleSaveUnit}
        confirmLoading={unitSaving}
        destroyOnClose
      >
        <Form form={unitForm} layout="vertical" className="mt-2">
          <Form.Item
            name="displayName"
            label="Department Name"
            rules={[{ required: true, message: 'Please enter a department name' }]}
          >
            <Input placeholder="e.g. Finance Department" autoFocus />
          </Form.Item>
        </Form>
      </Modal>

      {/* Move Department Modal */}
      <Modal
        title={`Move "${movingUnit?.displayName || ''}"`}
        open={moveModalOpen}
        onCancel={() => setMoveModalOpen(false)}
        onOk={handleMoveUnit}
        confirmLoading={moveSaving}
      >
        <div className="mt-2 space-y-2">
          <Typography.Text className="text-sm text-slate-600">
            Select new parent department:
          </Typography.Text>
          <TreeSelect
            className="w-full"
            treeDefaultExpandAll
            value={newParentId}
            onChange={(val) => setNewParentId(Number(val))}
            treeData={buildTreeSelectData(units, movingUnit?.id)}
          />
        </div>
      </Modal>

      {/* Add Members Modal */}
      <Modal
        title={`Add Members to ${selectedUnit?.displayName || ''}`}
        open={addMemberOpen}
        onCancel={() => setAddMemberOpen(false)}
        confirmLoading={addingUsers}
        okText={`Add (${selectedUserIds.length})`}
        okButtonProps={{ disabled: selectedUserIds.length === 0 }}
        onOk={async () => {
          if (!selectedUnitId) return;
          setAddingUsers(true);
          try {
            await addMembers(selectedUnitId, selectedUserIds);
            message.success('Members added');
            setAddMemberOpen(false);
            loadMembers();
          } finally {
            setAddingUsers(false);
          }
        }}
      >
        <div className="mt-2 space-y-3">
          <Input.Search
            placeholder="Filter users..."
            value={userFilter}
            onChange={(e) => setUserFilter(e.target.value)}
            onSearch={loadCandidateUsers}
          />
          <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 p-2">
            {candidateUsers.length === 0 ? (
              <Empty description="No available users" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <Checkbox.Group
                className="flex flex-col gap-2"
                value={selectedUserIds}
                onChange={(vals) => setSelectedUserIds(vals.map(Number))}
              >
                {candidateUsers.map((u) => (
                  <Checkbox key={u.value} value={Number(u.value)}>
                    {u.name}
                  </Checkbox>
                ))}
              </Checkbox.Group>
            )}
          </div>
        </div>
      </Modal>

      {/* Add Roles Modal */}
      <Modal
        title={`Add Roles to ${selectedUnit?.displayName || ''}`}
        open={addRoleOpen}
        onCancel={() => setAddRoleOpen(false)}
        confirmLoading={addingRoles}
        okText={`Add (${selectedRoleIds.length})`}
        okButtonProps={{ disabled: selectedRoleIds.length === 0 }}
        onOk={async () => {
          if (!selectedUnitId) return;
          setAddingRoles(true);
          try {
            await addOuRoles(selectedUnitId, selectedRoleIds);
            message.success('Roles added');
            setAddRoleOpen(false);
            loadOuRoles();
          } finally {
            setAddingRoles(false);
          }
        }}
      >
        <div className="mt-2 space-y-3">
          <Input.Search
            placeholder="Filter roles..."
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            onSearch={loadCandidateRoles}
          />
          <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 p-2">
            {candidateRoles.length === 0 ? (
              <Empty description="No available roles" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <Checkbox.Group
                className="flex flex-col gap-2"
                value={selectedRoleIds}
                onChange={(vals) => setSelectedRoleIds(vals.map(Number))}
              >
                {candidateRoles.map((r) => (
                  <Checkbox key={r.value} value={Number(r.value)}>
                    {r.name}
                  </Checkbox>
                ))}
              </Checkbox.Group>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default OrganizationUnitsPage;
