import http from './httpService';
import type { PagedResultDto } from './dto/common';
import { ApprovalMode, AssigneeType, FormFieldType, TemplateVersionStatus, WorkflowNodeType } from '@/lib/enum';

export interface AssigneeConfig {
  type: AssigneeType;
  userIds?: number[];
  roleId?: number;
  roleName?: string;
  organizationUnitId?: number;
}

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeType;
  label?: string;
  approvalMode?: ApprovalMode;
  assigneeConfig?: AssigneeConfig;
  position?: { x: number; y: number };
}

export interface ConditionAstNode {
  op: string;
  left?: { field?: string; const?: unknown };
  right?: { field?: string; const?: unknown };
  children?: ConditionAstNode[];
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  isDefault?: boolean;
  condition?: ConditionAstNode;
}

export interface WorkflowDefinitionModel {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface DropdownOption {
  label: string;
  value: string;
}

export interface TableColumnDefinition {
  key: string;
  label: string;
  type: FormFieldType.Text | FormFieldType.Number | FormFieldType.Date;
  required?: boolean;
}

export interface VisibleCondition {
  field: string;
  operator: '==' | '!=' | '>' | '<';
  value: string;
}

export interface FormFieldDefinition {
  key: string;
  label: string;
  type: FormFieldType;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string | number;
  min?: number;
  max?: number;
  maxLength?: number;
  pattern?: string;
  patternMessage?: string;
  allowedExtensions?: string;
  maxSizeMb?: number;
  indexed?: boolean;
  options?: DropdownOption[];
  columns?: TableColumnDefinition[];
  visibleCondition?: VisibleCondition;
}

export interface FormSchema {
  fields: FormFieldDefinition[];
}

export interface TemplateVersionDto {
  id: string;
  templateId: string;
  versionNo: number;
  status: TemplateVersionStatus;
  formSchema: string;
  workflowDefinition: string;
  changeNote?: string;
  publishedTime?: string;
  creationTime: string;
}

export interface DocumentTemplateDto {
  id: string;
  code: string;
  name: string;
  description?: string;
  isActive: boolean;
  currentPublishedVersionId?: string;
  currentVersionNo?: number;
  draftVersionId?: string;
  draftVersionNo?: number;
  creationTime: string;
}

export interface DocumentTemplateDetailDto extends DocumentTemplateDto {
  versions: TemplateVersionDto[];
}

export const documentTemplateService = {
  async getList(params: {
    keyword?: string;
    isActive?: boolean;
    skipCount?: number;
    maxResultCount?: number;
  }): Promise<PagedResultDto<DocumentTemplateDto>> {
    const res = await http.get('/api/services/app/DocumentTemplate/GetList', { params });
    return res.data.result;
  },

  async get(id: string): Promise<DocumentTemplateDetailDto> {
    const res = await http.get('/api/services/app/DocumentTemplate/Get', { params: { id } });
    return res.data.result;
  },

  async getVersion(versionId: string): Promise<TemplateVersionDto> {
    const res = await http.get('/api/services/app/DocumentTemplate/GetVersion', { params: { versionId } });
    return res.data.result;
  },

  async create(input: { code: string; name: string; description?: string }): Promise<DocumentTemplateDto> {
    const res = await http.post('/api/services/app/DocumentTemplate/Create', input);
    return res.data.result;
  },

  async update(input: { id: string; name: string; description?: string; isActive: boolean }): Promise<DocumentTemplateDto> {
    const res = await http.put('/api/services/app/DocumentTemplate/Update', input);
    return res.data.result;
  },

  async delete(id: string): Promise<void> {
    await http.delete('/api/services/app/DocumentTemplate/Delete', { params: { id } });
  },

  async saveDraft(input: {
    versionId: string;
    formSchema: string;
    workflowDefinition?: string;
    changeNote?: string;
  }): Promise<TemplateVersionDto> {
    const res = await http.post('/api/services/app/DocumentTemplate/SaveDraft', input);
    return res.data.result;
  },

  async publishVersion(input: { versionId: string; changeNote?: string }): Promise<TemplateVersionDto> {
    const res = await http.post('/api/services/app/DocumentTemplate/PublishVersion', input);
    return res.data.result;
  },

  async createNewDraft(input: { templateId: string; sourceVersionId?: string } | string): Promise<TemplateVersionDto> {
    const payload = typeof input === 'string' ? { templateId: input } : input;
    const res = await http.post('/api/services/app/DocumentTemplate/CreateNewDraft', payload);
    return res.data.result;
  },

  async getWorkflowAssigneeLookups(): Promise<{
    users: { id: number; userName: string; fullName: string }[];
    roles: { id: number; name: string; displayName: string }[];
    organizationUnits: { id: number; displayName: string }[];
  }> {
    const res = await http.get('/api/services/app/DocumentTemplate/GetWorkflowAssigneeLookups');
    return res.data.result;
  },
};
