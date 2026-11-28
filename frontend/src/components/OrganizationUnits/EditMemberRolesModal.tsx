import React, { useEffect, useState } from 'react';
import { Alert, Modal, Select, Spin, message } from 'antd';
import { IdcardOutlined } from '@ant-design/icons';
import {
  type OrganizationUnitDto,
  type OrganizationUnitRoleListDto,
  type OrganizationUnitUserListDto,
  organizationUnitService,
} from '@/services/organizationUnitService';

interface EditMemberRolesModalProps {
  open: boolean;
  unit: OrganizationUnitDto;
  member: OrganizationUnitUserListDto | null;
  onClose: () => void;
  onSuccess: () => void;
}

export const EditMemberRolesModal: React.FC<EditMemberRolesModalProps> = ({
  open,
  unit,
  member,
  onClose,
  onSuccess,
}) => {
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [availableRoles, setAvailableRoles] = useState<OrganizationUnitRoleListDto[]>([]);
  const [selectedRoleIds, setSelectedRoleIds] = useState<number[]>([]);

  useEffect(() => {
    if (!open || !member) return;

    // Khởi tạo các vai trò hiện tại của thành viên
    const currentRoleIds = member.roles ? member.roles.map((r) => r.roleId) : [];
    setSelectedRoleIds(currentRoleIds);

    // Tải danh sách vai trò đã định biên cho phòng ban này
    const loadUnitRoles = async () => {
      setLoading(true);
      try {
        const res = await organizationUnitService.getRoles({
          id: unit.id,
          skipCount: 0,
          maxResultCount: 100,
        });
        setAvailableRoles(res.items);
      } catch (err: any) {
        message.error(err?.message || 'Không thể tải danh sách vai trò phòng ban');
      } finally {
        setLoading(false);
      }
    };

    loadUnitRoles();
  }, [open, member, unit.id]);

  const handleSave = async () => {
    if (!member) return;
    setSaving(true);
    try {
      await organizationUnitService.setUserRoles({
        organizationUnitId: unit.id,
        userId: member.id,
        roleIds: selectedRoleIds,
      });
      message.success(`Đã cập nhật vai trò cho ${member.name} ${member.surname}`);
      onSuccess();
      onClose();
    } catch (err: any) {
      message.error(err?.response?.data?.error?.message || err?.message || 'Có lỗi xảy ra');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={
        <div className="flex items-center gap-2">
          <IdcardOutlined className="text-blue-600" />
          <span>Phân vai trò trong phòng ban: {member ? `${member.name} ${member.surname}` : ''}</span>
        </div>
      }
      open={open}
      onCancel={onClose}
      onOk={handleSave}
      confirmLoading={saving}
      okText="Lưu thay đổi"
      cancelText="Hủy"
      destroyOnClose
    >
      <div className="py-2 space-y-4">
        <div className="text-sm text-gray-600">
          Phòng ban: <span className="font-semibold text-gray-800">{unit.displayName}</span>
        </div>

        {loading ? (
          <div className="py-6 text-center">
            <Spin tip="Đang tải danh sách vai trò..." />
          </div>
        ) : availableRoles.length === 0 ? (
          <Alert
            type="warning"
            showIcon
            message="Chưa có vai trò định biên"
            description="Phòng ban này chưa được thêm vai trò nào trong tab 'Vai trò'. Vui lòng thêm vai trò vào phòng ban trước khi phân vai trò cho thành viên."
          />
        ) : (
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Chọn các vai trò/chức danh áp dụng trong phòng ban này:
            </label>
            <Select
              mode="multiple"
              allowClear
              className="w-full"
              placeholder="Chọn vai trò (vd: Trưởng phòng, Nhân viên...)"
              value={selectedRoleIds}
              onChange={setSelectedRoleIds}
              options={availableRoles.map((r) => ({
                label: `${r.displayName} (${r.name})`,
                value: r.id,
              }))}
            />
            <div className="text-xs text-gray-500 italic">
              * Người dùng có vai trò "Trưởng phòng" sẽ được ưu tiên nhận các hồ sơ phê duyệt gửi đến cấp Trưởng phòng của phòng ban này.
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};

export default EditMemberRolesModal;
