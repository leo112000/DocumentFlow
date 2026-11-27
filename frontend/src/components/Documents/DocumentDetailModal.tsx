import React, { useEffect } from 'react';
import { Descriptions, Form, Modal, Tabs, Tag, Timeline, Typography } from 'antd';
import DynamicFormRenderer, { hydrateFormData } from '@/components/Templates/DynamicFormRenderer';
import { L, Lf } from '@/lib/abpUtility';
import { DocumentHistoryActionKey, DocumentStatusKey } from '@/lib/enum';
import type { DocumentDetailDto } from '@/services/documentService';
import type { FormSchema } from '@/services/documentTemplateService';

const { Text } = Typography;

interface DocumentDetailModalProps {
  open: boolean;
  document: DocumentDetailDto | null;
  onCancel: () => void;
}

export const DocumentDetailModal: React.FC<DocumentDetailModalProps> = ({
  open,
  document,
  onCancel,
}) => {
  const [form] = Form.useForm();

  useEffect(() => {
    if (open && document) {
      try {
        const parsedSchema: FormSchema = JSON.parse(document.formSchema || '{"fields":[]}');
        form.setFieldsValue(hydrateFormData(parsedSchema, document.data));
      } catch {
        form.resetFields();
      }
    }
  }, [open, document, form]);

  if (!document) return null;

  const statusMeta = DocumentStatusKey[document.status];
  const schema: FormSchema = JSON.parse(document.formSchema || '{"fields":[]}');

  return (
    <Modal
      open={open}
      title={`${L('DocumentDetailTitle')} — ${document.documentNo || document.title}`}
      width={840}
      onCancel={onCancel}
      footer={null}
      destroyOnClose
    >
      <Descriptions bordered size="small" column={2} className="mb-4 mt-2">
        <Descriptions.Item label={L('DocumentNo')}>
          {document.documentNo || '—'}
        </Descriptions.Item>
        <Descriptions.Item label={L('Status')}>
          <Tag color={statusMeta.color}>{L(statusMeta.key)}</Tag>
        </Descriptions.Item>
        <Descriptions.Item label={L('TemplateName')}>
          {document.templateName} (v{document.versionNo})
        </Descriptions.Item>
        <Descriptions.Item label={L('CurrentStep')}>
          {document.currentStepName || '—'}
        </Descriptions.Item>
        <Descriptions.Item label={L('Creator')}>
          {document.creatorUserName || '—'}
        </Descriptions.Item>
        <Descriptions.Item label={L('CreatorOu')}>
          {document.creatorOuName || '—'}
        </Descriptions.Item>
      </Descriptions>

      <Tabs
        defaultActiveKey="data"
        items={[
          {
            key: 'data',
            label: L('DocumentDataTab'),
            children: <DynamicFormRenderer schema={schema} form={form} readOnly />,
          },
          {
            key: 'history',
            label: `${L('DocumentHistoryTab')} (${document.histories.length})`,
            children: (
              <Timeline
                className="mt-4"
                items={document.histories.map((h) => ({
                  children: (
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Tag color="blue">{L(DocumentHistoryActionKey[h.action])}</Tag>
                        {h.stepName && <span className="font-semibold">{h.stepName}</span>}
                        {h.actorUserName && <Text type="secondary">({h.actorUserName})</Text>}
                        {h.onBehalfOfUserName && (
                          <Tag color="purple">{Lf('OnBehalfOf', h.onBehalfOfUserName)}</Tag>
                        )}
                      </div>
                      {h.comment && <div className="mt-1 text-slate-700">{h.comment}</div>}
                      <Text type="secondary" className="text-xs">
                        {new Date(h.creationTime).toLocaleString()}
                      </Text>
                    </div>
                  ),
                }))}
              />
            ),
          },
        ]}
      />
    </Modal>
  );
};

export default DocumentDetailModal;
