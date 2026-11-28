import React, { useEffect, useMemo, useState } from 'react';
import { Modal, TreeSelect, Typography, message } from 'antd';
import { L, Lf } from '@/lib/abpUtility';
import type { OrganizationUnitDto } from '@/services/organizationUnitService';
import { useOrganizationUnitStore } from '@/stores/useOrganizationUnitStore';

function buildTreeSelectData(units: OrganizationUnitDto[], excludeId?: number | null): any[] {
  const build = (parentId: number | null): any[] =>
    units
      .filter((u) => (u.parentId ?? null) === parentId && u.id !== excludeId)
      .map((u) => ({
        title: u.displayName,
        value: u.id,
        children: build(u.id),
      }));
  return [{ title: L('RootTopLevel'), value: 0 }, ...build(null)];
}

interface MoveUnitModalProps {
  unit: OrganizationUnitDto | null;
  onClose: () => void;
}

export const MoveUnitModal: React.FC<MoveUnitModalProps> = ({ unit, onClose }) => {
  const { units, moveUnit } = useOrganizationUnitStore();
  const [newParentId, setNewParentId] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (unit) {
      setNewParentId(unit.parentId ?? 0);
    }
  }, [unit]);

  const treeData = useMemo(() => buildTreeSelectData(units, unit?.id), [units, unit?.id]);

  const handleOk = async () => {
    if (!unit) return;
    setSaving(true);
    try {
      await moveUnit({
        id: unit.id,
        newParentId: newParentId === 0 ? null : newParentId,
      });
      message.success(L('DepartmentMoved'));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={Lf('MoveUnitTitle', unit?.displayName || '')}
      open={Boolean(unit)}
      onCancel={onClose}
      onOk={handleOk}
      okText={L('Save')}
      cancelText={L('Cancel')}
      confirmLoading={saving}
      destroyOnClose
    >
      <div className="mt-2 space-y-2">
        <Typography.Text className="text-sm text-[#57534E]">
          {L('SelectNewParentDepartment')}
        </Typography.Text>
        <TreeSelect
          className="w-full"
          showSearch
          treeNodeFilterProp="title"
          treeDefaultExpandAll
          value={newParentId}
          onChange={(val) => setNewParentId(Number(val))}
          treeData={treeData}
        />
      </div>
    </Modal>
  );
};

export default MoveUnitModal;
