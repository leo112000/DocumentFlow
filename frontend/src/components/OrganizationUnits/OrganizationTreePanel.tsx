import React, { useMemo, useState } from 'react';
import { Badge, Button, Card, Empty, Input, Popconfirm, Space, Tooltip, Tree, message } from 'antd';
import type { DataNode } from 'antd/es/tree';
import {
  ApartmentOutlined,
  DeleteOutlined,
  DragOutlined,
  EditOutlined,
  FolderAddOutlined,
  PlusOutlined,
} from '@ant-design/icons';
import { L, Lf } from '@/lib/abpUtility';
import type { OrganizationUnitDto } from '@/services/organizationUnitService';
import { useOrganizationUnitStore } from '@/stores/useOrganizationUnitStore';

function buildTreeNodes(units: OrganizationUnitDto[], parentId: number | null, search: string): DataNode[] {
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

interface OrganizationTreePanelProps {
  canManageTree: boolean;
  expandedKeys: React.Key[];
  onExpandChange: (keys: React.Key[]) => void;
  onSelectUnit: (id: number) => void;
  onAddUnit: (parentId: number | null) => void;
  onEditUnit: (unit: OrganizationUnitDto) => void;
  onMoveUnit: (unit: OrganizationUnitDto) => void;
}

export const OrganizationTreePanel: React.FC<OrganizationTreePanelProps> = ({
  canManageTree,
  expandedKeys,
  onExpandChange,
  onSelectUnit,
  onAddUnit,
  onEditUnit,
  onMoveUnit,
}) => {
  const { units, selectedUnitId, loadingTree, deleteUnit } = useOrganizationUnitStore();
  const [treeSearch, setTreeSearch] = useState('');

  const treeData = useMemo(() => buildTreeNodes(units, null, treeSearch), [units, treeSearch]);

  return (
    <Card
      className="h-full border-[#E5E5E0]"
      loading={loadingTree && units.length === 0}
      title={
        <Space>
          <ApartmentOutlined className="text-[#0F5C5C]" />
          <span>{L('OrganizationTree')}</span>
        </Space>
      }
      extra={
        canManageTree && (
          <Button
            type="primary"
            size="small"
            icon={<PlusOutlined />}
            onClick={() => onAddUnit(null)}
          >
            {L('AddRoot')}
          </Button>
        )
      }
    >
      <Input.Search
        allowClear
        placeholder={L('FilterDepartments')}
        value={treeSearch}
        onChange={(e) => setTreeSearch(e.target.value)}
        className="mb-3"
      />

      {treeData.length === 0 ? (
        <Empty description={L('NoDepartmentsYet')} image={Empty.PRESENTED_IMAGE_SIMPLE}>
          {canManageTree && (
            <Button type="primary" onClick={() => onAddUnit(null)}>
              {L('CreateRootDepartment')}
            </Button>
          )}
        </Empty>
      ) : (
        <Tree
          blockNode
          expandedKeys={expandedKeys}
          onExpand={onExpandChange}
          selectedKeys={selectedUnitId ? [selectedUnitId] : []}
          onSelect={(keys) => {
            if (keys.length > 0) {
              onSelectUnit(Number(keys[0]));
            }
          }}
          treeData={treeData}
          titleRender={(node) => {
            const unit = units.find((u) => u.id === Number(node.key));
            if (!unit) return node.title as React.ReactNode;
            return (
              <div className="group flex items-center justify-between py-0.5 pr-1">
                <div className="flex items-center gap-2 truncate">
                  <span className="truncate font-medium text-[#1C1917]">{unit.displayName}</span>
                  <Badge
                    count={unit.memberCount}
                    showZero
                    color="#E6F2F2"
                    style={{ color: '#0F5C5C', fontSize: 11, boxShadow: 'none' }}
                  />
                </div>

                {canManageTree && (
                  <div
                    className="hidden items-center gap-0.5 group-hover:flex"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Tooltip title={L('AddChildUnit')}>
                      <Button
                        type="text"
                        size="small"
                        icon={<FolderAddOutlined />}
                        onClick={() => onAddUnit(unit.id)}
                      />
                    </Tooltip>
                    <Tooltip title={L('Edit')}>
                      <Button
                        type="text"
                        size="small"
                        icon={<EditOutlined />}
                        onClick={() => onEditUnit(unit)}
                      />
                    </Tooltip>
                    <Tooltip title={L('Move')}>
                      <Button
                        type="text"
                        size="small"
                        icon={<DragOutlined />}
                        onClick={() => onMoveUnit(unit)}
                      />
                    </Tooltip>
                    <Popconfirm
                      title={Lf('DeleteUnitConfirm', unit.displayName)}
                      onConfirm={async () => {
                        await deleteUnit(unit.id);
                        message.success(L('DepartmentDeleted'));
                      }}
                      okText={L('Delete')}
                      cancelText={L('Cancel')}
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
  );
};

export default OrganizationTreePanel;
