import http from './httpService';
import type { DocumentAttachmentDto } from './attachmentService';
import type { PagedResultDto } from './dto/common';
import { DocumentHistoryAction, DocumentStatus } from '@/lib/enum';

export interface DocumentDto {
  id: string;
  documentNo?: string;
  templateId: string;
  templateName: string;
  templateCode: string;
  templateVersionId: string;
  versionNo: number;
  title: string;
  status: DocumentStatus;
  currentStepName?: string;
  creatorUserId: number;
  creatorUserName?: string;
  creatorOuId: number;
  creatorOuName?: string;
  submitCount: number;
  submittedTime?: string;
  completedTime?: string;
  creationTime: string;
  rowVersion?: string;
}

export interface DocumentHistoryDto {
  id: number;
  action: DocumentHistoryAction;
  stepName?: string;
  actorUserId?: number;
  actorUserName?: string;
  onBehalfOfUserId?: number;
  onBehalfOfUserName?: string;
  comment?: string;
  creationTime: string;
}

export interface DocumentDetailDto extends DocumentDto {
  data: string;
  formSchema: string;
  histories: DocumentHistoryDto[];
  attachments?: DocumentAttachmentDto[];
}

export interface PendingTaskDto {
  taskId: string;
  documentId: string;
  documentNo?: string;
  documentTitle: string;
  templateName: string;
  stepName: string;
  creatorOuName?: string;
  originalUserId?: number;
  originalUserName?: string;
  assignedTime: string;
  taskRowVersion?: string;
}

export interface DashboardStatsDto {
  totalDocuments: number;
  draftCount: number;
  inProgressCount: number;
  returnedCount: number;
  approvedCount: number;
  rejectedCount: number;
  myPendingTaskCount: number;
}

export interface ExportResultDto {
  fileName: string;
  contentType: string;
  base64Content: string;
}

const createIdempotencyHeaders = () => ({
  'Idempotency-Key': typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`,
});

export const documentService = {
  async getList(params: {
    keyword?: string;
    status?: DocumentStatus;
    templateId?: string;
    skipCount?: number;
    maxResultCount?: number;
  }): Promise<PagedResultDto<DocumentDto>> {
    const res = await http.get('/api/services/app/Document/GetList', { params });
    return res.data.result;
  },

  async getDetail(id: string): Promise<DocumentDetailDto> {
    const res = await http.get('/api/services/app/Document/GetDetail', { params: { id } });
    return res.data.result;
  },

  async create(input: {
    templateId: string;
    title: string;
    creatorOuId: number;
    data: string;
    attachmentIds: string[];
  }): Promise<DocumentDto> {
    const res = await http.post('/api/services/app/Document/Create', input);
    return res.data.result;
  },

  async update(input: {
    id: string;
    title: string;
    creatorOuId?: number;
    data: string;
    rowVersion?: string;
    attachmentIds: string[];
  }): Promise<DocumentDto> {
    const res = await http.put('/api/services/app/Document/Update', input);
    return res.data.result;
  },

  async submit(input: { documentId: string; rowVersion?: string }): Promise<DocumentDto> {
    const res = await http.post('/api/services/app/Document/Submit', input, {
      headers: createIdempotencyHeaders(),
    });
    return res.data.result;
  },

  async getMyPendingTasks(params: {
    skipCount?: number;
    maxResultCount?: number;
  }): Promise<PagedResultDto<PendingTaskDto>> {
    const res = await http.get('/api/services/app/Document/GetMyPendingTasks', { params });
    return res.data.result;
  },

  async approveTask(input: { taskId: string; comment?: string; rowVersion?: string }): Promise<DocumentDto> {
    const res = await http.post('/api/services/app/Document/ApproveTask', input, {
      headers: createIdempotencyHeaders(),
    });
    return res.data.result;
  },

  async returnTask(input: { taskId: string; comment: string; rowVersion?: string }): Promise<DocumentDto> {
    const res = await http.post('/api/services/app/Document/ReturnTask', input, {
      headers: createIdempotencyHeaders(),
    });
    return res.data.result;
  },

  async rejectTask(input: { taskId: string; comment: string; rowVersion?: string }): Promise<DocumentDto> {
    const res = await http.post('/api/services/app/Document/RejectTask', input, {
      headers: createIdempotencyHeaders(),
    });
    return res.data.result;
  },

  async getDashboardStats(): Promise<DashboardStatsDto> {
    const res = await http.get('/api/services/app/Document/GetDashboardStats');
    return res.data.result;
  },

  async exportToExcel(params: {
    keyword?: string;
    status?: DocumentStatus;
    templateId?: string;
    sorting?: string;
  }): Promise<ExportResultDto> {
    const res = await http.post('api/services/app/Document/ExportToExcel', params);
    return res.data.result;
  },
};
