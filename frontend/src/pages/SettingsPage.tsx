import React, { useEffect, useState } from 'react';
import { Button, Card, Form, Input, InputNumber, Space, Switch, Upload, message } from 'antd';
import { DeleteOutlined, FileDoneOutlined, SaveOutlined, UploadOutlined } from '@ant-design/icons';
import { getAbp, L } from '@/lib/abpUtility';
import { settingsService } from '@/services/settingsService';

const resizeLogoToDataUrl = (file: File, maxSize = 160): Promise<string> =>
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
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });

export const SettingsPage: React.FC = () => {
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [appLogoUrl, setAppLogoUrl] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    settingsService
      .getSystemSettings()
      .then((data) => {
        setAppLogoUrl(data.appLogoUrl || null);
        form.setFieldsValue(data);
      })
      .finally(() => setLoading(false));
  }, [form]);

  const handleBeforeUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      message.error(L('InvalidAvatarFormat'));
      return Upload.LIST_IGNORE;
    }
    try {
      const dataUrl = await resizeLogoToDataUrl(file, 160);
      setAppLogoUrl(dataUrl);
    } catch {
      message.error(L('InvalidAvatarFormat'));
    }
    return Upload.LIST_IGNORE;
  };

  const handleSave = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const payload = {
        ...values,
        appLogoUrl: appLogoUrl || '',
      };
      await settingsService.updateSystemSettings(payload);

      const abp = getAbp();
      if (abp?.setting?.values) {
        abp.setting.values['DocumentFlow.AppName'] = values.appName;
        abp.setting.values['DocumentFlow.AppLogoUrl'] = appLogoUrl || '';
      }
      window.dispatchEvent(new CustomEvent('df:branding-updated'));

      message.success(L('SavedSuccessfully'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card title={L('SystemSettings')} loading={loading}>
      <Form form={form} layout="vertical" className="max-w-lg">
        <Form.Item label={L('AppLogoSetting')}>
          <div className="flex items-center gap-4 rounded-[10px] border border-[#E5E5E0] bg-[#F7F7F5] p-3.5">
            {appLogoUrl ? (
              <img
                src={appLogoUrl}
                alt="App Logo"
                className="h-12 w-12 rounded-md border border-[#E5E5E0] bg-white object-contain p-1"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-md bg-[#0F5C5C] text-white">
                <FileDoneOutlined className="text-xl" />
              </div>
            )}
            <div className="space-y-1">
              <Space>
                <Upload showUploadList={false} accept="image/*" beforeUpload={handleBeforeUpload}>
                  <Button size="small" icon={<UploadOutlined />}>
                    {L('UploadLogo')}
                  </Button>
                </Upload>
                {appLogoUrl && (
                  <Button
                    size="small"
                    danger
                    icon={<DeleteOutlined />}
                    onClick={() => setAppLogoUrl(null)}
                  >
                    {L('RemoveLogo')}
                  </Button>
                )}
              </Space>
              <div className="text-[11px] text-[#57534E]">{L('LogoHint')}</div>
            </div>
          </div>
        </Form.Item>

        <Form.Item
          name="appName"
          label={L('AppNameSetting')}
          rules={[{ required: true }]}
        >
          <Input maxLength={100} placeholder="DocumentFlow" />
        </Form.Item>

        <Form.Item
          name="documentPrefix"
          label={L('DocumentPrefixSetting')}
          rules={[{ required: true }]}
        >
          <Input maxLength={20} placeholder="DOC" />
        </Form.Item>

        <Form.Item
          name="maxAttachmentSizeMb"
          label={L('MaxAttachmentSizeMbSetting')}
          rules={[{ required: true }]}
        >
          <InputNumber min={1} max={100} className="w-full" />
        </Form.Item>

        <Form.Item
          name="enableRealtimeNotification"
          label={L('EnableRealtimeNotifSetting')}
          valuePropName="checked"
        >
          <Switch />
        </Form.Item>

        <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={handleSave}>
          {L('Save')}
        </Button>
      </Form>
    </Card>
  );
};

export default SettingsPage;
