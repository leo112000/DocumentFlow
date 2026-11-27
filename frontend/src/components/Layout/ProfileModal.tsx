import React, { useEffect, useState } from 'react';
import { Avatar, Button, Descriptions, Form, Input, Modal, Space, Upload, message } from 'antd';
import { DeleteOutlined, EditOutlined, UploadOutlined, UserOutlined } from '@ant-design/icons';
import { L } from '@/lib/abpUtility';
import { profileService, type UserProfileDto } from '@/services/profileService';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onUpdated: (profile: UserProfileDto) => void;
}

const resizeImageToDataUrl = (file: File, maxSize = 160): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(maxSize / img.width, maxSize / img.height, 1);
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose, onUpdated }) => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState<UserProfileDto | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setEditing(false);
    setLoading(true);
    profileService
      .getMyProfile()
      .then((data) => {
        setProfile(data);
        setAvatarUrl(data.avatarUrl || null);
        form.setFieldsValue({
          userName: data.userName,
          surname: data.surname,
          name: data.name,
          emailAddress: data.emailAddress,
        });
      })
      .finally(() => setLoading(false));
  }, [open, form]);

  const handleStartEdit = () => {
    if (profile) {
      setAvatarUrl(profile.avatarUrl || null);
      form.setFieldsValue({
        userName: profile.userName,
        surname: profile.surname,
        name: profile.name,
        emailAddress: profile.emailAddress,
      });
    }
    setEditing(true);
  };

  const handleCancelEdit = () => {
    if (profile) {
      setAvatarUrl(profile.avatarUrl || null);
      form.setFieldsValue({
        userName: profile.userName,
        surname: profile.surname,
        name: profile.name,
        emailAddress: profile.emailAddress,
      });
    }
    setEditing(false);
  };

  const handleBeforeUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      message.error(L('InvalidAvatarFormat'));
      return Upload.LIST_IGNORE;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file, 160);
      setAvatarUrl(dataUrl);
    } catch {
      message.error(L('InvalidAvatarFormat'));
    }
    return Upload.LIST_IGNORE;
  };

  const handleSubmit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const updated = await profileService.updateMyProfile({
        name: values.name,
        surname: values.surname,
        emailAddress: values.emailAddress,
        avatarUrl: avatarUrl || '',
      });
      setProfile(updated);
      setAvatarUrl(updated.avatarUrl || null);
      setEditing(false);
      message.success(L('SavedSuccessfully'));
      onUpdated(updated);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title={L('MyProfile')}
      width={720}
      onCancel={onClose}
      loading={loading}
      destroyOnClose
      footer={
        editing ? (
          <Space>
            <Button onClick={handleCancelEdit} disabled={saving}>
              {L('Cancel')}
            </Button>
            <Button type="primary" loading={saving} onClick={handleSubmit}>
              {L('Save')}
            </Button>
          </Space>
        ) : (
          <Space>
            <Button onClick={onClose}>{L('Close') || L('Cancel')}</Button>
            <Button type="primary" icon={<EditOutlined />} onClick={handleStartEdit}>
              {L('Edit')}
            </Button>
          </Space>
        )
      }
    >
      <div className="mb-5 mt-2 flex items-center gap-5 rounded-[10px] border border-[#E5E5E0] bg-[#F7F7F5] p-5">
        <Avatar
          size={72}
          src={avatarUrl || undefined}
          icon={!avatarUrl ? <UserOutlined /> : undefined}
          className="shrink-0 !bg-[#0F5C5C]"
        />
        <div className="space-y-1">
          <div className="text-sm font-semibold text-[#1C1917]">
            {profile ? `${profile.surname} ${profile.name}`.trim() : ''}
          </div>
          <div className="text-xs text-[#57534E]">{profile?.emailAddress}</div>
          {editing && (
            <div className="pt-1.5">
              <Space>
                <Upload showUploadList={false} accept="image/*" beforeUpload={handleBeforeUpload}>
                  <Button size="small" icon={<UploadOutlined />}>
                    {L('ChangeAvatar')}
                  </Button>
                </Upload>
                {avatarUrl && (
                  <Button
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => setAvatarUrl(null)}
                  >
                    {L('RemoveAvatar')}
                  </Button>
                )}
              </Space>
              <div className="mt-1 text-[11px] text-[#57534E]">{L('AvatarHint')}</div>
            </div>
          )}
        </div>
      </div>

      {!editing ? (
        <Descriptions bordered size="small" column={1}>
          <Descriptions.Item label={L('UserName')}>
            <span className="font-medium text-[#1C1917]">{profile?.userName || '—'}</span>
          </Descriptions.Item>
          <Descriptions.Item label={L('Surname')}>
            {profile?.surname || '—'}
          </Descriptions.Item>
          <Descriptions.Item label={L('Name')}>
            {profile?.name || '—'}
          </Descriptions.Item>
          <Descriptions.Item label={L('EmailAddress')}>
            {profile?.emailAddress || '—'}
          </Descriptions.Item>
        </Descriptions>
      ) : (
        <Form form={form} layout="vertical">
          <Form.Item name="userName" label={L('UserName')}>
            <Input disabled />
          </Form.Item>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Form.Item name="surname" label={L('Surname')} rules={[{ required: true }]}>
              <Input maxLength={64} />
            </Form.Item>
            <Form.Item name="name" label={L('Name')} rules={[{ required: true }]}>
              <Input maxLength={64} />
            </Form.Item>
          </div>
          <Form.Item
            name="emailAddress"
            label={L('EmailAddress')}
            rules={[{ required: true }, { type: 'email' }]}
          >
            <Input maxLength={256} />
          </Form.Item>
        </Form>
      )}
    </Modal>
  );
};

export default ProfileModal;
