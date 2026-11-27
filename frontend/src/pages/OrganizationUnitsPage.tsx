import React, { useEffect, useMemo, useState } from 'react';
import { Card, Col, Empty, Row, Space, Tabs, Tag, Typography } from 'antd';
import { SafetyCertificateOutlined, TeamOutlined } from '@ant-design/icons';
import MoveUnitModal from '@/components/OrganizationUnits/MoveUnitModal';
import OrganizationTreePanel from '@/components/OrganizationUnits/OrganizationTreePanel';
import UnitFormModal from '@/components/OrganizationUnits/UnitFormModal';
import UnitMembersTab from '@/components/OrganizationUnits/UnitMembersTab';
import UnitRolesTab from '@/components/OrganizationUnits/UnitRolesTab';
import { PermissionNames } from '@/lib/appconst';
import { isGranted } from '@/lib/abpUtility';
import type { OrganizationUnitDto } from '@/services/organizationUnitService';
import { useOrganizationUnitStore } from '@/stores/useOrganizationUnitStore';

export const OrganizationUnitsPage: React.FC = () => {
  const { units, selectedUnitId, setSelectedUnitId, fetchUnits } = useOrganizationUnitStore();

  const canManageTree = isGranted(PermissionNames.Pages_OrganizationUnits_ManageOrganizationTree);
  const canManageMembers = isGranted(PermissionNames.Pages_OrganizationUnits_ManageMembers);
  const canManageRoles = isGranted(PermissionNames.Pages_OrganizationUnits_ManageRoles);

  const [expandedKeys, setExpandedKeys] = useState<React.Key[]>([]);
  const [unitModalOpen, setUnitModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<OrganizationUnitDto | null>(null);
  const [parentIdForCreate, setParentIdForCreate] = useState<number | null>(null);
  const [movingUnit, setMovingUnit] = useState<OrganizationUnitDto | null>(null);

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

  return (
    <div className="space-y-4">
      <div>
        <Typography.Title level={4} className="!mb-0.5">
          Organization Units
        </Typography.Title>
        <Typography.Text className="text-xs text-slate-500">
          Manage multi-level department hierarchy, members, and default roles
        </Typography.Text>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={9}>
          <OrganizationTreePanel
            canManageTree={canManageTree}
            expandedKeys={expandedKeys}
            onExpandChange={setExpandedKeys}
            onSelectUnit={setSelectedUnitId}
            onAddUnit={(parentId) => {
              setEditingUnit(null);
              setParentIdForCreate(parentId);
              setUnitModalOpen(true);
            }}
            onEditUnit={(unit) => {
              setEditingUnit(unit);
              setParentIdForCreate(unit.parentId ?? null);
              setUnitModalOpen(true);
            }}
            onMoveUnit={setMovingUnit}
          />
        </Col>

        <Col xs={24} lg={15}>
          <Card
            className="h-full rounded-xl border-slate-200 shadow-sm"
            title={
              selectedUnit ? (
                <Space>
                  <span className="font-semibold text-slate-800">{selectedUnit.displayName}</span>
                  <Tag color="indigo" className="rounded-full text-xs">
                    Code: {selectedUnit.code}
                  </Tag>
                </Space>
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
                    children: <UnitMembersTab unit={selectedUnit} canManageMembers={canManageMembers} />,
                  },
                  {
                    key: 'roles',
                    label: (
                      <span>
                        <SafetyCertificateOutlined className="mr-1.5" />
                        Roles ({selectedUnit.roleCount})
                      </span>
                    ),
                    children: <UnitRolesTab unit={selectedUnit} canManageRoles={canManageRoles} />,
                  },
                ]}
              />
            )}
          </Card>
        </Col>
      </Row>

      <UnitFormModal
        open={unitModalOpen}
        editingUnit={editingUnit}
        parentId={parentIdForCreate}
        onClose={() => setUnitModalOpen(false)}
      />

      <MoveUnitModal unit={movingUnit} onClose={() => setMovingUnit(null)} />
    </div>
  );
};

export default OrganizationUnitsPage;
