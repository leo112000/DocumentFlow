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

export const TemplateVersionStatusMeta: Record<
  TemplateVersionStatus,
  { color: string; text: string }
> = {
  [TemplateVersionStatus.Draft]: { color: 'orange', text: 'Bản nháp' },
  [TemplateVersionStatus.Published]: { color: 'green', text: 'Đang phát hành' },
  [TemplateVersionStatus.Archived]: { color: 'default', text: 'Đã lưu trữ' },
};

export enum FormFieldType {
  Text = 'text',
  Number = 'number',
  Date = 'date',
  Dropdown = 'dropdown',
  File = 'file',
  Table = 'table',
}

export const FormFieldTypeLabel: Record<FormFieldType, string> = {
  [FormFieldType.Text]: 'Văn bản (Text)',
  [FormFieldType.Number]: 'Số (Number)',
  [FormFieldType.Date]: 'Ngày tháng (Date)',
  [FormFieldType.Dropdown]: 'Danh sách lựa chọn (Dropdown)',
  [FormFieldType.File]: 'Tệp đính kèm (File)',
  [FormFieldType.Table]: 'Bảng dữ liệu nhiều dòng (Table)',
};

export const FormFieldTypeOptions = (Object.values(FormFieldType) as FormFieldType[]).map(
  (value) => ({
    label: FormFieldTypeLabel[value],
    value,
  })
);

export const TableColumnTypeOptions = [
  FormFieldType.Text,
  FormFieldType.Number,
  FormFieldType.Date,
].map((value) => ({
  label: FormFieldTypeLabel[value],
  value,
}));

export enum ConditionOperator {
  Equal = '==',
  NotEqual = '!=',
  GreaterThan = '>',
  LessThan = '<',
}

export const ConditionOperatorOptions = [
  { label: 'Bằng (==)', value: ConditionOperator.Equal },
  { label: 'Khác (!=)', value: ConditionOperator.NotEqual },
  { label: 'Lớn hơn (>)', value: ConditionOperator.GreaterThan },
  { label: 'Nhỏ hơn (<)', value: ConditionOperator.LessThan },
];
