import { L } from '@/lib/abpUtility';

export enum TenantAvailabilityState {
  Available = 1,
  InActive = 2,
  NotFound = 3,
}

export enum TemplateVersionStatus {
  Draft = 0,
  Published = 1,
  Archived = 2,
}

export const TemplateVersionStatusKey: Record<
  TemplateVersionStatus,
  { color: string; key: string }
> = {
  [TemplateVersionStatus.Draft]: { color: 'orange', key: 'DraftVersion' },
  [TemplateVersionStatus.Published]: { color: 'green', key: 'PublishedVersion' },
  [TemplateVersionStatus.Archived]: { color: 'default', key: 'ArchivedVersion' },
};

export enum FormFieldType {
  Text = 'text',
  Number = 'number',
  Date = 'date',
  Dropdown = 'dropdown',
  File = 'file',
  Table = 'table',
}

export const FormFieldTypeKey: Record<FormFieldType, string> = {
  [FormFieldType.Text]: 'FieldTypeText',
  [FormFieldType.Number]: 'FieldTypeNumber',
  [FormFieldType.Date]: 'FieldTypeDate',
  [FormFieldType.Dropdown]: 'FieldTypeDropdown',
  [FormFieldType.File]: 'FieldTypeFile',
  [FormFieldType.Table]: 'FieldTypeTable',
};

export const getFormFieldTypeLabel = (type: FormFieldType): string => {
  const key = FormFieldTypeKey[type];
  return key ? L(key) : type;
};

export const getFormFieldTypeOptions = () =>
  (Object.values(FormFieldType) as FormFieldType[]).map((value) => ({
    label: L(FormFieldTypeKey[value]),
    value,
  }));

export const getTableColumnTypeOptions = () =>
  [FormFieldType.Text, FormFieldType.Number, FormFieldType.Date].map((value) => ({
    label: L(FormFieldTypeKey[value]),
    value,
  }));

export enum ConditionOperator {
  Equal = '==',
  NotEqual = '!=',
  GreaterThan = '>',
  GreaterOrEqual = '>=',
  LessThan = '<',
  LessOrEqual = '<=',
}

export const getConditionOperatorOptions = () => [
  { label: L('OpEqual'), value: ConditionOperator.Equal },
  { label: L('OpNotEqual'), value: ConditionOperator.NotEqual },
  { label: L('OpGreater'), value: ConditionOperator.GreaterThan },
  { label: L('OpLess'), value: ConditionOperator.LessThan },
];

export const getWorkflowAstOperatorOptions = () => [
  { label: L('OpEqual'), value: ConditionOperator.Equal },
  { label: L('OpNotEqual'), value: ConditionOperator.NotEqual },
  { label: L('OpGreater'), value: ConditionOperator.GreaterThan },
  { label: L('OpGreaterOrEqual'), value: ConditionOperator.GreaterOrEqual },
  { label: L('OpLess'), value: ConditionOperator.LessThan },
  { label: L('OpLessOrEqual'), value: ConditionOperator.LessOrEqual },
];

export enum WorkflowNodeType {
  Start = 'start',
  Approval = 'approval',
  Condition = 'condition',
  ParallelSplit = 'parallelSplit',
  ParallelJoin = 'parallelJoin',
  End = 'end',
}

export const WorkflowNodeTypeKey: Record<
  WorkflowNodeType,
  { key: string; color: string }
> = {
  [WorkflowNodeType.Start]: { key: 'NodeStart', color: 'green' },
  [WorkflowNodeType.Approval]: { key: 'NodeApproval', color: 'blue' },
  [WorkflowNodeType.Condition]: { key: 'NodeCondition', color: 'gold' },
  [WorkflowNodeType.ParallelSplit]: { key: 'NodeParallelSplit', color: 'purple' },
  [WorkflowNodeType.ParallelJoin]: { key: 'NodeParallelJoin', color: 'cyan' },
  [WorkflowNodeType.End]: { key: 'NodeEnd', color: 'red' },
};

export const getWorkflowNodeTypeOptions = () =>
  (Object.values(WorkflowNodeType) as WorkflowNodeType[]).map((value) => ({
    label: L(WorkflowNodeTypeKey[value].key),
    value,
  }));

export enum AssigneeType {
  SpecificUsers = 'specificUsers',
  Role = 'role',
  OrganizationUnit = 'organizationUnit',
  CreatorOuRole = 'creatorOuRole',
}

export const AssigneeTypeKey: Record<AssigneeType, string> = {
  [AssigneeType.SpecificUsers]: 'AssigneeSpecificUsers',
  [AssigneeType.Role]: 'AssigneeRole',
  [AssigneeType.OrganizationUnit]: 'AssigneeOu',
  [AssigneeType.CreatorOuRole]: 'AssigneeCreatorOuRole',
};

export const getAssigneeTypeOptions = () =>
  (Object.values(AssigneeType) as AssigneeType[]).map((value) => ({
    label: L(AssigneeTypeKey[value]),
    value,
  }));

export enum ApprovalMode {
  Any = 0,
  All = 1,
}

export const getApprovalModeOptions = () => [
  { label: L('ApprovalModeAny'), value: ApprovalMode.Any },
  { label: L('ApprovalModeAll'), value: ApprovalMode.All },
];
