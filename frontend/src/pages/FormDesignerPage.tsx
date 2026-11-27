import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Col, Form, Input, List, Popconfirm, Row, Space, Tag, Typography, message } from 'antd';
import {
  ArrowLeftOutlined,
  CheckCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  HolderOutlined,
  PlusOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import DynamicFormRenderer from '@/components/Templates/DynamicFormRenderer';
import FieldConfigModal from '@/components/Templates/FieldConfigModal';
import { FormFieldTypeLabel, TemplateVersionStatus } from '@/lib/enum';
import {
  documentTemplateService,
  type DocumentTemplateDetailDto,
  type FormFieldDefinition,
  type FormSchema,
  type TemplateVersionDto,
} from '@/services/documentTemplateService';

const { Text } = Typography;

export const FormDesignerPage: React.FC = () => {
  const { templateId, versionId } = useParams<{ templateId: string; versionId: string }>();
  const navigate = useNavigate();
  const [previewForm] = Form.useForm();

  const [template, setTemplate] = useState<DocumentTemplateDetailDto | null>(null);
  const [version, setVersion] = useState<TemplateVersionDto | null>(null);
  const [fields, setFields] = useState<FormFieldDefinition[]>([]);
  const [changeNote, setChangeNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingField, setEditingField] = useState<FormFieldDefinition | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const isDraft = version?.status === TemplateVersionStatus.Draft;

  const loadData = useCallback(async () => {
    if (!templateId || !versionId) return;
    setLoading(true);
    try {
      const [tpl, ver] = await Promise.all([
        documentTemplateService.get(templateId),
        documentTemplateService.getVersion(versionId),
      ]);
      setTemplate(tpl);
      setVersion(ver);
      setChangeNote(ver.changeNote || '');

      const parsed: FormSchema = JSON.parse(ver.formSchema || '{"fields":[]}');
      setFields(parsed.fields || []);
    } finally {
      setLoading(false);
    }
  }, [templateId, versionId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveField = (field: FormFieldDefinition) => {
    if (editingField) {
      setFields((prev) => prev.map((f) => (f.key === editingField.key ? field : f)));
    } else {
      if (fields.some((f) => f.key.toLowerCase() === field.key.toLowerCase())) {
        message.error(`Mã trường '${field.key}' đã tồn tại.`);
        return;
      }
      setFields((prev) => [...prev, field]);
    }
    setModalOpen(false);
  };

  const handleDrop = (targetIndex: number) => {
    if (draggedIndex === null || draggedIndex === targetIndex) {
      setDraggedIndex(null);
      setDragOverIndex(null);
      return;
    }
    setFields((prev) => {
      const updated = [...prev];
      const [moved] = updated.splice(draggedIndex, 1);
      updated.splice(targetIndex, 0, moved);
      return updated;
    });
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleSaveDraft = async () => {
    if (!versionId) return;
    setSaving(true);
    try {
      const schemaJson = JSON.stringify({ fields });
      const updated = await documentTemplateService.saveDraft({
        versionId,
        formSchema: schemaJson,
        changeNote: changeNote || undefined,
      });
      setVersion(updated);
      message.success('Đã lưu bản nháp biểu mẫu');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!versionId) return;
    setSaving(true);
    try {
      const schemaJson = JSON.stringify({ fields });
      await documentTemplateService.saveDraft({
        versionId,
        formSchema: schemaJson,
        changeNote: changeNote || undefined,
      });
      await documentTemplateService.publishVersion({
        versionId,
        changeNote: changeNote || undefined,
      });
      message.success('Đã phát hành phiên bản thành công!');
      navigate('/templates');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card loading={loading}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/templates')}>
              Quay lại
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{template?.name}</span>
                <Tag color="blue">v{version?.versionNo}</Tag>
                {isDraft ? (
                  <Tag color="orange">Bản nháp (Có thể sửa)</Tag>
                ) : (
                  <Tag color="green">Đã phát hành (Chỉ xem)</Tag>
                )}
              </div>
              <Text type="secondary" className="text-xs">
                Mã loại hồ sơ: {template?.code}
              </Text>
            </div>
          </Space>

          {isDraft && (
            <Space wrap>
              <Input
                placeholder="Ghi chú thay đổi phiên bản..."
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                className="w-60"
                maxLength={1000}
              />
              <Button icon={<SaveOutlined />} loading={saving} onClick={handleSaveDraft}>
                Lưu bản nháp
              </Button>
              <Popconfirm
                title="Phát hành phiên bản này?"
                description="Sau khi phát hành, phiên bản sẽ trở thành bất biến và áp dụng cho hồ sơ mới."
                onConfirm={handlePublish}
                okText="Phát hành"
                cancelText="Hủy"
              >
                <Button type="primary" icon={<CheckCircleOutlined />} loading={saving}>
                  Phát hành (Publish)
                </Button>
              </Popconfirm>
            </Space>
          )}
        </div>
      </Card>

      <Row gutter={16}>
        <Col xs={24} lg={11}>
          <Card
            title="Cấu hình trường dữ liệu"
            extra={
              isDraft && (
                <Button
                  type="primary"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={() => {
                    setEditingField(null);
                    setModalOpen(true);
                  }}
                >
                  Thêm trường
                </Button>
              )
            }
          >
            <List
              dataSource={fields}
              locale={{ emptyText: 'Chưa có trường nào. Hãy bấm "Thêm trường".' }}
              renderItem={(item, idx) => (
                <List.Item
                  draggable={isDraft}
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragOver={(e) => {
                    if (!isDraft) return;
                    e.preventDefault();
                    if (dragOverIndex !== idx) setDragOverIndex(idx);
                  }}
                  onDrop={() => isDraft && handleDrop(idx)}
                  onDragEnd={() => {
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`rounded px-2 transition-colors ${
                    draggedIndex === idx ? 'opacity-40' : ''
                  } ${
                    dragOverIndex === idx && draggedIndex !== idx
                      ? 'border-t-2 border-indigo-500 bg-indigo-50/50'
                      : ''
                  } ${isDraft ? 'cursor-grab active:cursor-grabbing' : ''}`}
                  actions={
                    isDraft
                      ? [
                          <Button
                            key="edit"
                            size="small"
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => {
                              setEditingField(item);
                              setModalOpen(true);
                            }}
                          />,
                          <Button
                            key="del"
                            size="small"
                            type="text"
                            danger
                            icon={<DeleteOutlined />}
                            onClick={() => setFields((prev) => prev.filter((f) => f.key !== item.key))}
                          />,
                        ]
                      : undefined
                  }
                >
                  <List.Item.Meta
                    avatar={
                      isDraft ? (
                        <HolderOutlined className="mt-2 text-base text-slate-400" />
                      ) : undefined
                    }
                    title={
                      <Space>
                        <span>{item.label}</span>
                        {item.required && <Tag color="red">Bắt buộc</Tag>}
                        <Tag>{FormFieldTypeLabel[item.type] || item.type}</Tag>
                      </Space>
                    }
                    description={<Text type="secondary">Key: {item.key}</Text>}
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={13}>
          <Card
            title="Xem trước biểu mẫu (Live Preview)"
            extra={
              <Button size="small" onClick={() => previewForm.validateFields()}>
                Kiểm tra hợp lệ
              </Button>
            }
          >
            <DynamicFormRenderer schema={{ fields }} form={previewForm} />
          </Card>
        </Col>
      </Row>

      <FieldConfigModal
        open={modalOpen}
        editingField={editingField}
        existingFields={fields}
        onCancel={() => setModalOpen(false)}
        onSave={handleSaveField}
      />
    </div>
  );
};

export default FormDesignerPage;
