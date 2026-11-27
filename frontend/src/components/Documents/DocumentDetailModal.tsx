import React, { useEffect } from 'react';
import { Descriptions, Form, Modal, Timeline, Typography } from 'antd';
import StatusPill, { documentStatusToTone } from '@/components/Common/StatusPill';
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
      width={1060}
      onCancel={onCancel}
      footer={null}
      destroyOnClose
    >
      <div className="mt-3 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Cột trái (65%): Nội dung hồ sơ sạch như tờ giấy A4 */}
        <div className="lg:col-span-8">
          <div className="rounded-[10px] border border-[#E5E5E0] bg-white p-5">
            <Descriptions bordered size="small" column={2} className="mb-5">
              <Descriptions.Item label={L('DocumentNo')}>
                <span className="tabular-nums font-medium">{document.documentNo || '—'}</span>
              </Descriptions.Item>
              <Descriptions.Item label={L('Status')}>
                <StatusPill tone={documentStatusToTone(document.status)}>{L(statusMeta.key)}</StatusPill>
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

            <div className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#57534E]">
              {L('DocumentDataTab')}
            </div>
            <DynamicFormRenderer schema={schema} form={form} readOnly />
          </div>
        </div>

        {/* Cột phải (35%): Tiến độ quy trình & Lịch sử ý kiến */}
        <div className="lg:col-span-4">
          <div className="rounded-[10px] border border-[#E5E5E0] bg-[#F7F7F5] p-4">
            <div className="mb-4 text-xs font-semibold uppercase tracking-wide text-[#57534E]">
              {L('DocumentHistoryTab')} ({document.histories.length})
            </div>
            <Timeline
              items={document.histories.map((h) => ({
                children: (
                  <div className="pb-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded border border-[#E5E5E0] bg-white px-2 py-0.5 text-xs font-semibold text-[#1C1917]">
                        {L(DocumentHistoryActionKey[h.action])}
                      </span>
                      {h.stepName && <span className="text-xs font-semibold text-[#1C1917]">{h.stepName}</span>}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {h.actorUserName && (
                        <Text className="text-xs text-[#57534E]">{h.actorUserName}</Text>
                      )}
                      {h.onBehalfOfUserName && (
                        <StatusPill tone="delegated">{Lf('OnBehalfOf', h.onBehalfOfUserName)}</StatusPill>
                      )}
                    </div>
                    {h.comment && (
                      <div className="mt-1.5 rounded border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-xs text-[#1C1917]">
                        {h.comment}
                      </div>
                    )}
                    <Text className="tabular-nums mt-1 block text-[11px] text-[#A8A29E]">
                      {new Date(h.creationTime).toLocaleString()}
                    </Text>
                  </div>
                ),
              }))}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default DocumentDetailModal;
