import React, { useCallback, useEffect, useState } from 'react';
import { Checkbox, Empty, Input, Modal } from 'antd';
import { L, Lf } from '@/lib/abpUtility';
import type { NameValueDto } from '@/services/organizationUnitService';

interface AddUnitItemsModalProps {
  open: boolean;
  title: string;
  searchPlaceholder: string;
  emptyText: string;
  onFetchCandidates: (filter: string) => Promise<NameValueDto[]>;
  onSubmit: (selectedIds: number[]) => Promise<void>;
  onClose: () => void;
}

export const AddUnitItemsModal: React.FC<AddUnitItemsModalProps> = ({
  open,
  title,
  searchPlaceholder,
  emptyText,
  onFetchCandidates,
  onSubmit,
  onClose,
}) => {
  const [candidates, setCandidates] = useState<NameValueDto[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [filter, setFilter] = useState('');
  const [saving, setSaving] = useState(false);

  const loadCandidates = useCallback(
    async (q: string) => {
      const items = await onFetchCandidates(q);
      setCandidates(items);
    },
    [onFetchCandidates]
  );

  useEffect(() => {
    if (!open) return;
    setSelectedIds([]);
    setFilter('');
    loadCandidates('');
  }, [open, loadCandidates]);

  const handleOk = async () => {
    setSaving(true);
    try {
      await onSubmit(selectedIds);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={title}
      open={open}
      onCancel={onClose}
      confirmLoading={saving}
      destroyOnClose
      okText={Lf('AddSelectedCount', selectedIds.length)}
      cancelText={L('Cancel')}
      okButtonProps={{ disabled: selectedIds.length === 0 }}
      onOk={handleOk}
    >
      <div className="mt-2 space-y-3">
        <Input.Search
          placeholder={searchPlaceholder}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          onSearch={loadCandidates}
        />
        <div className="max-h-64 overflow-y-auto rounded-lg border border-slate-200 p-2">
          {candidates.length === 0 ? (
            <Empty description={emptyText} image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <Checkbox.Group
              className="flex flex-col gap-2"
              value={selectedIds}
              onChange={(vals) => setSelectedIds(vals.map(Number))}
            >
              {candidates.map((item) => (
                <Checkbox key={item.value} value={Number(item.value)}>
                  {item.name}
                </Checkbox>
              ))}
            </Checkbox.Group>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default AddUnitItemsModal;
