import { NotificationsInboxView } from '../features/ManageNotifications/components/NotificationsInboxView';
import { AppLayout } from '../shared/components/AppLayout';

export function NotificationsPage() {
  return (
    <AppLayout>
      <NotificationsInboxView />
    </AppLayout>
  );
}
