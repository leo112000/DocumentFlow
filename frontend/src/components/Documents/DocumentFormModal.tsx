import React, { useEffect, useState } from 'react';
import { Button, Divider, Form, Input, Modal, Select, Space } from 'antd';
import DynamicFormRenderer, { hydrateFormData } from '@/components/Templates/DynamicFormRenderer';
import { L } from '@/lib/abpUtility';
import { DocumentStatus } from '@/lib/enum';
import {
  documentTemplateService,
  type DocumentTemplateDto,
  type FormSchema,
} from '@/services/documentTemplateService';
import { organizationUnitService, type OrganizationUnitDto } from '@/services/organizationUnitService';
import type { DocumentDetailDto } from '@/services/documentService';

interface DocumentFormModalProps {
  open: boolean;
  editingDoc: DocumentDetailDto | null;
  saving: boolean;
  onCancel: () => void;
  onSave: (values: {
    templateId: string;
    title: string;
    creatorOuId: number;
    data: string;
    attachmentIds: string[];
    submitNow: boolean;
  }) => void;
}

export const DocumentFormModal: React.FC<DocumentFormModalProps> = ({
  open,
  editingDoc,
  saving,
  onCancel,
  onSave,
}) => {
  const [metaForm] = Form.useForm();
  const [dynamicForm] = Form.useForm();

  const [templates, setTemplates] = useState<DocumentTemplateDto[]>([]);
  const [ous, setOus] = useState<OrganizationUnitDto[]>([]);
  const [schema, setSchema] = useState<FormSchema>({ fields: [] });

  const selectedTemplateId = Form.useWatch('templateId', metaForm);

  useEffect(() => {
    if (open) {
      Promise.all([
        documentTemplateService.getList({ isActive: true, skipCount: 0, maxResultCount: 100 }),
        organizationUnitService.getMyOrganizationUnits(),
      ]).then(([tplRes, ouRes]) => {
        setTemplates(tplRes.items.filter((t) => !!t.currentPublishedVersionId));
        setOus(ouRes);
        if (!editingDoc && ouRes.length === 1) {
          metaForm.setFieldValue('creatorOuId', ouRes[0].id);
        }
      });

      if (editingDoc) {
        metaForm.setFieldsValue({
          templateId: editingDoc.templateId,
          title: editingDoc.title,
          creatorOuId: editingDoc.creatorOuId,
        });
        const parsedSchema: FormSchema = JSON.parse(editingDoc.formSchema || '{"fields":[]}');
        setSchema(parsedSchema);
        dynamicForm.setFieldsValue(hydrateFormData(parsedSchema, editingDoc.data, editingDoc.attachments));
      } else {
        metaForm.resetFields();
        dynamicForm.resetFields();
        setSchema({ fields: [] });
      }
    }
  }, [open, editingDoc, metaForm, dynamicForm]);

  useEffect(() => {
    if (!open || editingDoc || !selectedTemplateId) return;
    const tpl = templates.find((t) => t.id === selectedTemplateId);
    if (tpl?.currentPublishedVersionId) {
      documentTemplateService.getVersion(tpl.currentPublishedVersionId).then((ver) => {
        setSchema(JSON.parse(ver.formSchema || '{"fields":[]}'));
        dynamicForm.resetFields();
      });
    }
  }, [open, editingDoc, selectedTemplateId, templates, dynamicForm]);

  const extractAttachmentIds = (formValues: Record<string, unknown>): string[] => {
    const ids: string[] = [];
    Object.values(formValues).forEach((val) => {
      if (val && typeof val === 'object' && 'fileList' in val) {
        const list = (val as { fileList?: Array<{ response?: { id?: string } }> }).fileList || [];
        list.forEach((f) => {
          if (f.response?.id) ids.push(f.response.id);
        });
      }
    });
    return ids;
  };

  const handleAction = async (submitNow: boolean) => {
    const metaValues = await metaForm.validateFields();
    const formValues = await dynamicForm.validateFields();
    const attachmentIds = extractAttachmentIds(formValues);

    onSave({
      templateId: metaValues.templateId,
      title: metaValues.title,
      creatorOuId: metaValues.creatorOuId,
      data: JSON.stringify(formValues),
      attachmentIds,
      submitNow,
    });
  };

  return (
    <Modal
      open={open}
      title={editingDoc ? L('EditDocument') : L('CreateDocument')}
      width={780}
      onCancel={onCancel}
      destroyOnClose
      footer={
        <Space>
          <Button onClick={onCancel}>{L('Cancel')}</Button>
          <Button loading={saving} onClick={() => handleAction(false)}>
            {L('SaveAsDraft')}
          </Button>
          <Button type="primary" loading={saving} onClick={() => handleAction(true)}>
            {L('SaveAndSubmit')}
          </Button>
        </Space>
      }
    >
      <Form form={metaForm} layout="vertical" className="mt-4">
        <Form.Item
          name="templateId"
          label={L('TemplateName')}
          rules={[{ required: true }]}
        >
          <Select
            showSearch
            optionFilterProp="label"
            disabled={!!editingDoc}
            options={templates.map((t) => ({
              label: `${t.name} (${t.code} - v${t.currentVersionNo})`,
              value: t.id,
            }))}
          />
        </Form.Item>

        <Form.Item name="title" label={L('DocumentTitle')} rules={[{ required: true }]}>
          <Input maxLength={500} />
        </Form.Item>

        <Form.Item name="creatorOuId" label={L('CreatorOu')} rules={[{ required: true }]}>
          <Select
            showSearch
            optionFilterProp="label"
            disabled={!!editingDoc && editingDoc.status !== DocumentStatus.Draft}
            options={ous.map((o) => ({ label: o.displayName, value: o.id }))}
          />
        </Form.Item>
      </Form>

      {schema.fields.length > 0 && (
        <>
          <Divider orientation="left">{L('DocumentDataTab')}</Divider>
          <DynamicFormRenderer schema={schema} form={dynamicForm} attachments={editingDoc?.attachments} />
        </>
      )}
    </Modal>
  );
};

export default DocumentFormModal;
