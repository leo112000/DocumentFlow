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
    <div className="df-studio-canvas min-h-[calc(100vh-100px)] space-y-2 sm:space-y-3 rounded-lg border border-slate-200 p-1.5 sm:p-3">
      <Card size="small" loading={loading} className="border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Button
              size="small"
              icon={<ArrowLeftOutlined />}
              onClick={() => navigate('/templates')}
              className="shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-base sm:text-lg font-bold text-slate-900">{template?.name}</span>
                <Tag color="blue" className="!mr-0 font-semibold">v{version?.versionNo}</Tag>
                {isDraft ? (
                  <Tag color="orange" className="!mr-0">{L('DraftVersion')}</Tag>
                ) : (
                  <Tag color="green" className="!mr-0">{L('PublishedVersion')}</Tag>
                )}
              </div>
              <div className="text-xs text-slate-500 truncate">
                {L('TemplateCode')}: <span className="font-mono text-sky-700">{template?.code}</span>
              </div>
            </div>
          </div>

          {isDraft && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <Input
                size="small"
                placeholder={L('ChangeNote')}
                value={changeNote}
                onChange={(e) => setChangeNote(e.target.value)}
                className="w-full sm:w-56"
                maxLength={1000}
              />
              <div className="flex items-center gap-1.5 w-full sm:w-auto">
                <Button
                  size="small"
                  icon={<SaveOutlined />}
                  loading={saving}
                  onClick={handleSaveDraft}
                  className="flex-1 sm:flex-initial"
                >
                  {L('SaveDraft')}
                </Button>
                <Popconfirm
                  title={L('PublishConfirmTitle')}
                  description={L('PublishConfirmDesc')}
                  onConfirm={handlePublish}
                  okText={L('Publish')}
                  cancelText={L('Cancel')}
                >
                  <Button
                    size="small"
                    type="primary"
                    icon={<CheckCircleOutlined />}
                    loading={saving}
                    className="flex-1 sm:flex-initial"
                  >
                    {L('Publish')}
                  </Button>
                </Popconfirm>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Tabs
        size="small"
        tabBarStyle={{ marginBottom: 8 }}
        defaultActiveKey="form"
        items={[
          {
            key: 'form',
            label: `${L('TabFormDesign')} (${fields.length})`,
            children: (
              <Row gutter={[12, 12]}>
                <Col xs={24} lg={11}>
                  <Card
                    size="small"
                    title={L('FormFieldsConfig')}
                    className="border-slate-200 bg-white shadow-xs"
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
                    <div className="space-y-1.5">
                      {fields.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400">{L('NoFieldsYet')}</div>
                      ) : (
                        fields.map((item, idx) => (
                          <div
                            key={item.key}
                            draggable={isDraft}
                            onDragStart={() => isDraft && setDraggedIndex(idx)}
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
                            className={`flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 transition-colors hover:border-sky-300 ${
                              draggedIndex === idx ? 'opacity-40' : ''
                            } ${
                              dragOverIndex === idx && draggedIndex !== idx
                                ? 'border-t-2 border-sky-500 bg-sky-50/50'
                                : ''
                            } ${isDraft ? 'cursor-grab active:cursor-grabbing' : ''}`}
                          >
                            {isDraft && (
                              <HolderOutlined className="text-slate-400 hover:text-slate-600 shrink-0 text-sm" />
                            )}

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-xs sm:text-sm text-slate-900 leading-tight">
                                  {item.label}
                                </span>
                                {item.required && (
                                  <Tag color="red" className="!mr-0 !px-1 !py-0 text-[10px] leading-4">
                                    {L('Required')}
                                  </Tag>
                                )}
                                <Tag className="!mr-0 !px-1 !py-0 text-[10px] leading-4">
                                  {getFormFieldTypeLabel(item.type)}
                                </Tag>
                              </div>
                              <div className="mt-0.5 font-mono text-[11px] text-slate-400 truncate">
                                Key: {item.key}
                              </div>
                            </div>

                            {isDraft && (
                              <div className="flex items-center gap-0.5 shrink-0">
                                <Button
                                  size="small"
                                  type="text"
                                  className="!h-7 !w-7 !p-0 text-slate-500 hover:!text-sky-600"
                                  icon={<EditOutlined className="text-xs" />}
                                  onClick={() => {
                                    setEditingField(item);
                                    setModalOpen(true);
                                  }}
                                />
                                <Button
                                  size="small"
                                  type="text"
                                  danger
                                  className="!h-7 !w-7 !p-0 text-slate-400 hover:!text-rose-600"
                                  icon={<DeleteOutlined className="text-xs" />}
                                  onClick={() => setFields((prev) => prev.filter((f) => f.key !== item.key))}
                                />
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </Card>
                </Col>

                <Col xs={24} lg={13}>
                  <Card
                    size="small"
                    title={L('LivePreview')}
                    className="border-slate-200 bg-white shadow-xs"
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
