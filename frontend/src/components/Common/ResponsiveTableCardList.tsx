import React from 'react';
import { Empty, Pagination, Skeleton, Table } from 'antd';
import type { TableProps } from 'antd';

interface ResponsiveTableCardListProps<T extends object> {
  rowKey: TableProps<T>['rowKey'];
  columns: TableProps<T>['columns'];
  dataSource: T[];
  loading?: boolean;
  size?: TableProps<T>['size'];
  onRow?: TableProps<T>['onRow'];
  rowClassName?: TableProps<T>['rowClassName'];
  scroll?: TableProps<T>['scroll'];
  pagination?: {
    current: number;
    pageSize: number;
    total: number;
    showSizeChanger?: boolean;
    showTotal?: (total: number, range: [number, number]) => React.ReactNode;
    onChange: (page: number, pageSize: number) => void;
  };
  renderMobileCard: (item: T) => React.ReactNode;
  emptyDescription?: string;
}

export interface MobileTouchCardProps {
  code: string;
  statusNode: React.ReactNode;
  title: string;
  subTitle?: React.ReactNode;
  metric?: React.ReactNode;
  metricSub?: React.ReactNode;
  actionNode?: React.ReactNode;
  onClick?: () => void;
}

export const MobileTouchCard: React.FC<MobileTouchCardProps> = ({
  code,
  statusNode,
  title,
  subTitle,
  metric,
  metricSub,
  actionNode,
  onClick,
}) => {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      className="cursor-pointer rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs transition-colors active:bg-slate-50"
    >
      {/* Tầng 1: Mã Code (trái) + Trạng thái viên thuốc (phải) */}
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-mono text-xs font-bold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
          {code}
        </span>
        <div className="shrink-0">{statusNode}</div>
      </div>

      {/* Tầng 2: Tên đối tượng + Dòng phụ & Tầng 3: Số liệu to nổi bật */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold text-slate-900">{title}</div>
          {subTitle && <div className="mt-0.5 truncate text-xs text-slate-500">{subTitle}</div>}
        </div>

        {(metric !== undefined || metricSub !== undefined) && (
          <div className="shrink-0 text-right">
            {metric !== undefined && (
              <div className="text-sm sm:text-base font-black text-sky-600">{metric}</div>
            )}
            {metricSub !== undefined && (
              <div className="mt-0.5 text-xs font-medium text-slate-500">{metricSub}</div>
            )}
          </div>
        )}
      </div>

      {actionNode && (
        <div
          className="mt-2.5 flex items-center justify-end gap-2 border-t border-slate-100 pt-2"
          onClick={(e) => e.stopPropagation()}
        >
          {actionNode}
        </div>
      )}
    </div>
  );
};

export function ResponsiveTableCardList<T extends object>({
  rowKey,
  columns,
  dataSource,
  loading,
  size = 'middle',
  onRow,
  rowClassName,
  scroll,
  pagination,
  renderMobileCard,
  emptyDescription,
}: ResponsiveTableCardListProps<T>) {
  return (
    <>
      {/* Desktop & Tablet Table */}
      <div className="hidden sm:block">
        <Table<T>
          rowKey={rowKey}
          loading={loading}
          columns={columns}
          dataSource={dataSource}
          scroll={scroll}
          size={size}
          onRow={onRow}
          rowClassName={rowClassName}
          locale={
            emptyDescription
              ? {
                  emptyText: (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={emptyDescription} />
                  ),
                }
              : undefined
          }
          pagination={
            pagination
              ? {
                  current: pagination.current,
                  pageSize: pagination.pageSize,
                  total: pagination.total,
                  showSizeChanger: pagination.showSizeChanger ?? true,
                  showTotal:
                    pagination.showTotal ??
                    ((total) => (
                      <span className="text-slate-500 font-medium text-xs sm:text-sm">
                        Tổng cộng: <strong className="text-slate-800 tabular-nums">{total.toLocaleString('vi-VN')}</strong> bản ghi
                      </span>
                    )),
                  onChange: pagination.onChange,
                }
              : false
          }
        />
      </div>

      {/* Mobile Touch Card List */}
      <div className="block sm:hidden space-y-2.5 px-1">
        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3].map((k) => (
              <div key={k} className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs">
                <Skeleton active paragraph={{ rows: 2 }} title={false} />
              </div>
            ))}
          </div>
        ) : dataSource.length === 0 ? (
          <Empty description={emptyDescription} image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <>
            {dataSource.map((item, idx) => {
              const key =
                typeof rowKey === 'function'
                  ? rowKey(item)
                  : String((item as Record<string, unknown>)[String(rowKey)] ?? idx);
              return <React.Fragment key={key}>{renderMobileCard(item)}</React.Fragment>;
            })}

            {pagination && (
              <div className="flex items-center justify-between gap-2 pt-2 px-1 text-xs text-slate-500">
                <span>
                  Tổng cộng: <strong className="text-slate-700 tabular-nums">{pagination.total.toLocaleString('vi-VN')}</strong> bản ghi
                </span>
                {pagination.total > pagination.pageSize && (
                  <Pagination
                    simple
                    current={pagination.current}
                    pageSize={pagination.pageSize}
                    total={pagination.total}
                    onChange={(p, ps) => pagination.onChange(p, ps)}
                  />
                )}
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

export default ResponsiveTableCardList;
