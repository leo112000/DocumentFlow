import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Col, Form, Input, List, Popconfirm, Row, Space, Tabs, Tag, Typography, message } from 'antd';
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
import WorkflowDesigner from '@/components/Workflows/WorkflowDesigner';
import { L, Lf } from '@/lib/abpUtility';
import { getFormFieldTypeLabel, TemplateVersionStatus } from '@/lib/enum';
import {
  documentTemplateService,
  type DocumentTemplateDetailDto,
  type FormFieldDefinition,
  type FormSchema,
  type TemplateVersionDto,
  type WorkflowDefinitionModel,
} from '@/services/documentTemplateService';

const { Text } = Typography;

export const FormDesignerPage: React.FC = () => {
  const { templateId, versionId } = useParams<{ templateId: string; versionId: string }>();
  const navigate = useNavigate();
  const [previewForm] = Form.useForm();

  const [template, setTemplate] = useState<DocumentTemplateDetailDto | null>(null);
  const [version, setVersion] = useState<TemplateVersionDto | null>(null);
  const [fields, setFields] = useState<FormFieldDefinition[]>([]);
  const [workflow, setWorkflow] = useState<WorkflowDefinitionModel>({ nodes: [], edges: [] });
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

      const parsedWf: WorkflowDefinitionModel = JSON.parse(
        ver.workflowDefinition || '{"nodes":[],"edges":[]}'
      );
      setWorkflow({ nodes: parsedWf.nodes || [], edges: parsedWf.edges || [] });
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
        message.error(Lf('FieldKeyExists', field.key));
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
      const workflowJson = JSON.stringify(workflow);
      const updated = await documentTemplateService.saveDraft({
        versionId,
        formSchema: schemaJson,
        workflowDefinition: workflowJson,
        changeNote: changeNote || undefined,
      });
      setVersion(updated);
      message.success(L('SavedSuccessfully'));
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (!versionId) return;
    setSaving(true);
    try {
      const schemaJson = JSON.stringify({ fields });
      const workflowJson = JSON.stringify(workflow);
      await documentTemplateService.saveDraft({
        versionId,
        formSchema: schemaJson,
        workflowDefinition: workflowJson,
        changeNote: changeNote || undefined,
      });
      await documentTemplateService.publishVersion({
        versionId,
        changeNote: changeNote || undefined,
      });
      message.success(L('PublishedSuccessfully'));
      navigate('/templates');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="df-studio-canvas min-h-[calc(100vh-112px)] space-y-4 rounded-[10px] border border-[#E5E5E0] p-4">
      <Card loading={loading}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Space>
            <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/templates')}>
              {L('Back')}
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold">{template?.name}</span>
                <Tag color="blue">v{version?.versionNo}</Tag>
                {isDraft ? (
                  <Tag color="orange">{L('DraftVersion')}</Tag>
                ) : (
                  <Tag color="green">{L('PublishedVersion')}</Tag>
                )}
              </div>
              <Text type="secondary" className="text-xs">
                {L('TemplateCode')}: {template?.code}
              </Text>
            </div>
          </Space>

          {isDraft && (
            <Space wrap>
              <Input
                placeholder={L('ChangeNote')}
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                className="w-60"
                maxLength={1000}
              />
              <Button icon={<SaveOutlined />} loading={saving} onClick={handleSaveDraft}>
                {L('SaveDraft')}
              </Button>
              <Popconfirm
                title={L('PublishConfirmTitle')}
                description={L('PublishConfirmDesc')}
                onConfirm={handlePublish}
                okText={L('Publish')}
                cancelText={L('Cancel')}
              >
                <Button type="primary" icon={<CheckCircleOutlined />} loading={saving}>
                  {L('Publish')}
                </Button>
              </Popconfirm>
            </Space>
          )}
        </div>
      </Card>

      <Tabs
        defaultActiveKey="form"
        items={[
          {
            key: 'form',
            label: `${L('TabFormDesign')} (${fields.length})`,
            children: (
              <Row gutter={16}>
                <Col xs={24} lg={11}>
                  <Card
                    title={L('FormFieldsConfig')}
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
                          {L('AddField')}
                        </Button>
                      )
                    }
                  >
                    <List
                      dataSource={fields}
                      locale={{ emptyText: L('NoFieldsYet') }}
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
                                {item.required && <Tag color="red">{L('Required')}</Tag>}
                                <Tag>{getFormFieldTypeLabel(item.type)}</Tag>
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
                    title={L('LivePreview')}
                    extra={
                      <Button size="small" onClick={() => previewForm.validateFields()}>
                        {L('ValidateForm')}
                      </Button>
                    }
                  >
                    <DynamicFormRenderer schema={{ fields }} form={previewForm} />
                  </Card>
                </Col>
              </Row>
            ),
          },
          {
            key: 'workflow',
            label: `${L('TabWorkflowDesign')} (${workflow.nodes.length})`,
            children: (
              <WorkflowDesigner
                value={workflow}
                onChange={setWorkflow}
                formFields={fields}
                readOnly={!isDraft}
              />
            ),
          },
        ]}
      />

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
