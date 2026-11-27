import React from 'react';
import { Badge, Button, Empty, List, Popover, Tag } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useNotificationStore } from '@/stores/useNotificationStore';

export const NotificationBell: React.FC = () => {
  const { connected, notifications, markAsRead, markAllAsRead } = useNotificationStore();
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      content={
        <div className="w-80">
          <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-800">Notifications</span>
              <Tag color={connected ? 'green' : 'default'} className="!m-0 text-[10px]">
                {connected ? 'Live' : 'Offline'}
              </Tag>
            </div>
            {unreadCount > 0 && (
              <Button type="link" size="small" onClick={markAllAsRead}>
                Mark all read
              </Button>
            )}
          </div>
          {notifications.length === 0 ? (
            <Empty description="No notifications" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <List
              size="small"
              className="max-h-72 overflow-y-auto"
              dataSource={notifications}
              renderItem={(item) => (
                <List.Item
                  onClick={() => markAsRead(item.id)}
                  className={`cursor-pointer rounded-lg px-2 ${!item.read ? 'bg-indigo-50/70' : ''}`}
                >
                  <List.Item.Meta
                    title={<span className="text-xs font-semibold text-slate-800">{item.title}</span>}
                    description={
                      <div className="text-xs text-slate-500">
                        <div>{item.message}</div>
                        <div className="mt-0.5 text-[10px] text-slate-400">{item.createdAt}</div>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          )}
        </div>
      }
    >
      <Badge count={unreadCount} size="small">
        <button
          type="button"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50"
          aria-label="Notifications"
        >
          <BellOutlined />
        </button>
      </Badge>
    </Popover>
  );
};

export default NotificationBell;
