import React, { useEffect, useMemo, useState } from 'react';
import { Card, Col, Empty, Row, Space, Tabs, Tag, Typography } from 'antd';
import { SafetyCertificateOutlined, TeamOutlined } from '@ant-design/icons';
import MoveUnitModal from '@/components/OrganizationUnits/MoveUnitModal';
import OrganizationTreePanel from '@/components/OrganizationUnits/OrganizationTreePanel';
import UnitFormModal from '@/components/OrganizationUnits/UnitFormModal';
import UnitMembersTab from '@/components/OrganizationUnits/UnitMembersTab';
import UnitRolesTab from '@/components/OrganizationUnits/UnitRolesTab';
import { PermissionNames } from '@/lib/appconst';
import { isGranted, L, Lf } from '@/lib/abpUtility';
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
          {L('OrganizationUnits')}
        </Typography.Title>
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
            className="h-full border-[#E5E5E0]"
            title={
              selectedUnit ? (
                <Space>
                  <span className="font-semibold text-[#1C1917]">{selectedUnit.displayName}</span>
                  <Tag className="tabular-nums rounded-full text-xs">
                    {selectedUnit.code}
                  </Tag>
                </Space>
              ) : (
                L('SelectDepartment')
              )
            }
          >
            {!selectedUnit ? (
              <Empty description={L('SelectDepartmentHint')} />
            ) : (
              <Tabs
                items={[
                  {
                    key: 'members',
                    label: (
                      <span>
                        <TeamOutlined className="mr-1.5" />
                        {Lf('MembersCount', selectedUnit.memberCount)}
                      </span>
                    ),
                    children: <UnitMembersTab unit={selectedUnit} canManageMembers={canManageMembers} />,
                  },
                  {
                    key: 'roles',
                    label: (
                      <span>
                        <SafetyCertificateOutlined className="mr-1.5" />
                        {Lf('RolesCount', selectedUnit.roleCount)}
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
