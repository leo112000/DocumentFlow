import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Empty, List, Popover } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { L } from '@/lib/abpUtility';
import { getNotificationTargetRoute } from '@/services/notificationService';
import { useNotificationStore } from '@/stores/useNotificationStore';

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { connected, notifications, markAsRead, markAllAsRead } = useNotificationStore();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleClickItem = (id: string, notificationName: string) => {
    markAsRead(id);
    const route = getNotificationTargetRoute(notificationName);
    if (route) {
      setOpen(false);
      navigate(route);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottomRight"
      content={
        <div className="w-80">
          <div className="mb-2 flex items-center justify-between border-b border-[#E5E5E0] pb-2">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#1C1917]">{L('Notifications')}</span>
              <span
                className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                  connected
                    ? 'border border-[#D1FAE5] bg-[#ECFDF5] text-[#065F46]'
                    : 'border border-[#E7E5E4] bg-[#F5F5F4] text-[#57534E]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    connected ? 'bg-[#059669]' : 'bg-[#A8A29E]'
                  }`}
                />
                {connected ? L('NotificationLive') : L('NotificationOffline')}
              </span>
            </div>
            {unreadCount > 0 && (
              <Button type="link" size="small" onClick={markAllAsRead} className="!px-0">
                {L('MarkAllAsRead')}
              </Button>
            )}
          </div>
          {notifications.length === 0 ? (
            <Empty description={L('NoNotifications')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ) : (
            <List
              size="small"
              className="max-h-80 overflow-y-auto"
              dataSource={notifications}
              renderItem={(item) => (
                <List.Item
                  onClick={() => handleClickItem(item.id, item.notificationName)}
                  className={`cursor-pointer rounded-md px-2.5 transition hover:bg-[#EFEFEB] ${
                    !item.read ? 'bg-[#E6F2F2]' : ''
                  }`}
                >
                  <List.Item.Meta
                    title={
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#1C1917]">{item.title}</span>
                        {!item.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#0F5C5C]" />}
                      </div>
                    }
                    description={
                      <div className="text-xs text-[#57534E]">
                        <div>{item.message}</div>
                        <div className="tabular-nums mt-0.5 text-[10px] text-[#A8A29E]">
                          {item.createdAt}
                        </div>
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
      <Badge count={unreadCount} size="small" color="#0F5C5C">
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E5E0] text-[#57534E] transition hover:bg-[#EFEFEB] hover:text-[#1C1917]"
          aria-label={L('Notifications')}
        >
          <BellOutlined />
        </button>
      </Badge>
    </Popover>
  );
};

export default NotificationBell;
