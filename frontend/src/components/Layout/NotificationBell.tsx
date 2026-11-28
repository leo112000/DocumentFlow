import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, Button, Drawer, Empty, List, Popover } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { L } from '@/lib/abpUtility';
import { getNotificationTargetRoute } from '@/services/notificationService';
import { useNotificationStore } from '@/stores/useNotificationStore';

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { connected, notifications, markAsRead, markAllAsRead } = useNotificationStore();
  const unreadCount = notifications.filter((n) => !n.read).length;

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleClickItem = (id: string, notificationName: string) => {
    markAsRead(id);
    const route = getNotificationTargetRoute(notificationName);
    if (route) {
      setOpen(false);
      navigate(route);
    }
  };

  const triggerButton = (
    <Badge count={unreadCount} size="small" color="#0284c7">
      <button
        type="button"
        onClick={() => {
          if (isMobile) {
            setOpen(true);
          }
        }}
        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        aria-label={L('Notifications')}
      >
        <BellOutlined />
      </button>
    </Badge>
  );

  const headerContent = (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-slate-900">{L('Notifications')}</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            connected
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border border-slate-200 bg-slate-100 text-slate-600'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              connected ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          />
          {connected ? L('NotificationLive') : L('NotificationOffline')}
        </span>
      </div>
      {unreadCount > 0 && (
        <Button type="link" size="small" onClick={markAllAsRead} className="!px-0 !text-sky-600">
          {L('MarkAllAsRead')}
        </Button>
      )}
    </div>
  );

  const notificationList =
    notifications.length === 0 ? (
      <Empty description={L('NoNotifications')} image={Empty.PRESENTED_IMAGE_SIMPLE} />
    ) : (
      <List
        size="small"
        className={isMobile ? 'space-y-2' : 'max-h-80 overflow-y-auto'}
        dataSource={notifications}
        renderItem={(item) => (
          <List.Item
            onClick={() => handleClickItem(item.id, item.notificationName)}
            className={`cursor-pointer rounded-lg px-2.5 transition hover:bg-slate-50 ${
              isMobile ? 'border border-slate-200 mb-2 p-2.5' : ''
            } ${!item.read ? 'bg-sky-50/70' : 'bg-white'}`}
          >
            <List.Item.Meta
              title={
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">{item.title}</span>
                  {!item.read && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky-600" />}
                </div>
              }
              description={
                <div className="text-xs text-slate-600">
                  <div>{item.message}</div>
                  <div className="tabular-nums mt-0.5 text-[10px] text-slate-400">
                    {item.createdAt}
                  </div>
                </div>
              }
            />
          </List.Item>
        )}
      />
    );

  if (isMobile) {
    return (
      <>
        {triggerButton}
        <Drawer
          open={open}
          placement="bottom"
          height="75vh"
          onClose={() => setOpen(false)}
          title={headerContent}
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
          {notificationList}
        </Drawer>
      </>
    );
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      trigger="click"
      placement="bottomRight"
      content={
        <div className="w-80">
          <div className="mb-2 border-b border-slate-200 pb-2">
            {headerContent}
          </div>
          {notificationList}
        </div>
      }
    >
      {triggerButton}
    </Popover>
  );
};

export default NotificationBell;
