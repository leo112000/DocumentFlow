import React, { useEffect, useState } from 'react';
import { Descriptions, Drawer, Form, Modal, Timeline, Typography } from 'antd';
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
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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
  const title = `${L('DocumentDetailTitle')} — ${document.documentNo || document.title}`;

  const detailContent = (
    <div className="mt-2 grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Cột trái (65%): Nội dung hồ sơ */}
      <div className="lg:col-span-8">
        <div className="rounded-lg sm:rounded-xl border border-slate-200 bg-white p-2.5 sm:p-5 shadow-xs">
          <Descriptions
            bordered
            size="small"
            column={isMobile ? 1 : 2}
            labelStyle={{
              width: isMobile ? 110 : 135,
              whiteSpace: 'nowrap',
              fontWeight: 500,
              color: '#64748b',
              backgroundColor: '#f8fafc',
            }}
            contentStyle={{
              backgroundColor: '#ffffff',
            }}
            className="mb-5"
          >
            <Descriptions.Item label={L('DocumentNo')}>
              <span className="tabular-nums font-mono font-semibold text-xs text-sky-700 bg-sky-50 border border-sky-200 rounded px-2 py-0.5 whitespace-nowrap inline-block">
                {document.documentNo || '—'}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label={L('Status')}>
              <StatusPill tone={documentStatusToTone(document.status)}>
                {L(statusMeta.key)}
              </StatusPill>
            </Descriptions.Item>
            <Descriptions.Item label={L('TemplateName')}>
              <span className="font-semibold text-slate-900">
                {document.templateName} (v{document.versionNo})
              </span>
            </Descriptions.Item>
            <Descriptions.Item label={L('CurrentStep')}>
              <span className="font-medium text-slate-800">{document.currentStepName || '—'}</span>
            </Descriptions.Item>
            <Descriptions.Item label={L('Creator')}>
              <span className="font-medium text-slate-800">{document.creatorUserName || '—'}</span>
            </Descriptions.Item>
            <Descriptions.Item label={L('CreatorOu')}>
              <span className="font-medium text-slate-800">{document.creatorOuName || '—'}</span>
            </Descriptions.Item>
          </Descriptions>

          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {L('DocumentDataTab')}
          </div>
          <DynamicFormRenderer schema={schema} form={form} readOnly attachments={document.attachments} />
        </div>
      </div>

      {/* Cột phải (35%): Tiến độ quy trình & Lịch sử ý kiến */}
      <div className="lg:col-span-4">
        <div className="rounded-lg sm:rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 sm:p-4 shadow-xs">
          <div className="mb-4 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            {L('DocumentHistoryTab')} ({document.histories.length})
          </div>
          <Timeline
            items={document.histories.map((h) => ({
              children: (
                <div className="pb-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-semibold text-slate-800">
                      {L(DocumentHistoryActionKey[h.action])}
                    </span>
                    {h.stepName && (
                      <span className="text-xs font-semibold text-slate-700">
                        {h.stepName}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    {h.actorUserName && (
                      <Text className="text-xs text-slate-600">
                        {h.actorUserName}
                      </Text>
                    )}
                    {h.onBehalfOfUserName && (
                      <StatusPill tone="delegated">
                        {Lf('OnBehalfOf', h.onBehalfOfUserName)}
                      </StatusPill>
                    )}
                  </div>
                  {h.comment && (
                    <div className="mt-1.5 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700">
                      {h.comment}
                    </div>
                  )}
                  <Text className="tabular-nums mt-1 block text-[11px] text-slate-400">
                    {new Date(h.creationTime).toLocaleString()}
                  </Text>
                </div>
              ),
            }))}
          />
        </div>
      </div>
    </div>
  );

  // Trên Mobile (< 640px): Dạng Bottom Sheet Drawer chiếm 75vh, bo góc trên 20px, safe-area
  if (isMobile) {
    return (
      <Drawer
        open={open}
        placement="bottom"
        height="75vh"
        onClose={onCancel}
        title={title}
        destroyOnClose
        style={{
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          overflow: 'hidden',
        }}
        styles={{
          wrapper: {
            boxShadow: '0 -10px 40px rgba(0,0,0,0.15)',
          },
          body: {
            backgroundColor: '#ffffff',
            padding: '10px 10px calc(16px + env(safe-area-inset-bottom, 0px)) 10px',
            overflowY: 'auto',
          },
        }}
      >
        {detailContent}
      </Drawer>
    );
  }

  // Trên Desktop: Modal chuẩn 1060px
  return (
    <Modal
      open={open}
      title={title}
      width={1060}
      onCancel={onCancel}
      footer={null}
      destroyOnClose
    >
      {detailContent}
    </Modal>
  );
};

export default DocumentDetailModal;
