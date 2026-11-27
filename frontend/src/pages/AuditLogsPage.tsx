import React, { useCallback, useEffect, useState } from 'react';
import { Button, Card, Descriptions, Input, Modal, Select, Space, Table, Tooltip } from 'antd';
import { EyeOutlined, SearchOutlined } from '@ant-design/icons';
import StatusPill from '@/components/Common/StatusPill';
import { L } from '@/lib/abpUtility';
import { auditLogService, type AuditLogDto } from '@/services/auditLogService';

export const AuditLogsPage: React.FC = () => {
  const [items, setItems] = useState<AuditLogDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [keyword, setKeyword] = useState('');
  const [hasException, setHasException] = useState<boolean | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedLog, setSelectedLog] = useState<AuditLogDto | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await auditLogService.getList({
        keyword: keyword || undefined,
        hasException,
        skipCount: (page - 1) * pageSize,
        maxResultCount: pageSize,
      });
      setItems(res.items);
      setTotalCount(res.totalCount);
    } finally {
      setLoading(false);
    }
  }, [keyword, hasException, page, pageSize]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const columns = [
    {
      title: L('ExecutionTime'),
      dataIndex: 'executionTime',
      key: 'executionTime',
      width: 175,
      render: (val: string) => (
        <span className="tabular-nums text-xs text-[#57534E]">
          {new Date(val).toLocaleString()}
        </span>
      ),
    },
    {
      title: L('UserName'),
      dataIndex: 'userName',
      key: 'userName',
      width: 130,
      render: (val: string) => val || <span className="text-[#A8A29E]">Anonymous</span>,
    },
    {
      title: L('ServiceName'),
      dataIndex: 'serviceName',
      key: 'serviceName',
      render: (val: string, row: AuditLogDto) => (
        <div>
          <span className="font-medium text-[#1C1917]">{val?.split('.').pop() || '—'}</span>
          <span className="ml-1.5 text-xs text-[#57534E]">.{row.methodName}</span>
        </div>
      ),
    },
    {
      title: L('DurationMs'),
      dataIndex: 'executionDuration',
      key: 'executionDuration',
      width: 110,
      render: (val: number) => <span className="tabular-nums text-xs">{val} ms</span>,
    },
    {
      title: L('Status'),
      key: 'status',
      width: 120,
      render: (_: unknown, row: AuditLogDto) =>
        row.exception ? (
          <StatusPill tone="rejected">Error</StatusPill>
        ) : (
          <StatusPill tone="approved">OK</StatusPill>
        ),
    },
    {
      title: L('Actions'),
      key: 'actions',
      width: 80,
      align: 'right' as const,
      render: (_: unknown, row: AuditLogDto) => (
        <Tooltip title={L('View')}>
          <Button size="small" icon={<EyeOutlined />} onClick={() => setSelectedLog(row)} />
        </Tooltip>
      ),
    },
  ];

  return (
    <Card
      title={L('AuditLogs')}
      extra={
        <Space wrap>
          <Input
            allowClear
            placeholder={L('Search')}
            prefix={<SearchOutlined className="text-[#A8A29E]" />}
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            className="w-56"
          />
          <Select
            allowClear
            placeholder={L('AllLogs')}
            value={hasException}
            onChange={(val) => {
              setHasException(val);
              setPage(1);
            }}
            className="w-40"
            options={[
              { label: L('SuccessOnly'), value: false },
              { label: L('ExceptionOnly'), value: true },
            ]}
          />
        </Space>
      }
    >
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={items}
        pagination={{
          current: page,
          pageSize,
          total: totalCount,
          showSizeChanger: true,
          onChange: (p, ps) => {
            setPage(p);
            setPageSize(ps);
          },
        }}
      />

      <Modal
        open={!!selectedLog}
        title={L('AuditLogs')}
        width={920}
        onCancel={() => setSelectedLog(null)}
        footer={null}
      >
        {selectedLog && (
          <Descriptions
            bordered
            size="small"
            column={1}
            labelStyle={{ width: 150 }}
            className="mt-3 [&_table]:table-fixed"
          >
            <Descriptions.Item label={L('UserName')}>
              {selectedLog.userName || 'Anonymous'}
            </Descriptions.Item>
            <Descriptions.Item label={L('ExecutionTime')}>
              <span className="tabular-nums">
                {new Date(selectedLog.executionTime).toLocaleString()} ({selectedLog.executionDuration} ms)
              </span>
            </Descriptions.Item>
            <Descriptions.Item label={L('ClientIp')}>
              <span className="tabular-nums">{selectedLog.clientIpAddress || '—'}</span>
            </Descriptions.Item>
            <Descriptions.Item label={L('ServiceName')}>
              <span className="break-all">
                {selectedLog.serviceName}.{selectedLog.methodName}
              </span>
            </Descriptions.Item>
            <Descriptions.Item label={L('Parameters')}>
              <pre className="m-0 max-h-56 overflow-auto whitespace-pre-wrap break-all rounded bg-[#F7F7F5] p-2.5 text-xs">
                {(() => {
                  try {
                    return selectedLog.parameters
                      ? JSON.stringify(JSON.parse(selectedLog.parameters), null, 2)
                      : '{}';
                  } catch {
                    return selectedLog.parameters || '{}';
                  }
                })()}
              </pre>
            </Descriptions.Item>
            {selectedLog.exception && (
              <Descriptions.Item label={L('ExceptionDetail')}>
                <pre className="m-0 max-h-64 overflow-auto whitespace-pre-wrap break-all rounded bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]">
                  {selectedLog.exception}
                </pre>
              </Descriptions.Item>
            )}
            <Descriptions.Item label={L('BrowserInfo')}>
              <span className="break-words text-xs text-[#57534E]">
                {selectedLog.browserInfo || '—'}
              </span>
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </Card>
  );
};

export default AuditLogsPage;
