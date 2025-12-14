import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { SettingsSection } from '@/components/settings-section';
import { useTranslation } from 'react-i18next';
import { router, usePage } from '@inertiajs/react';
import { toast } from '@/components/custom-toast';

// Define notification types for company users
const getNotificationModules = (t: any) => {
  const notifications = [
    { id: 'New User', name: t('New User'), enabled: true },
    { id: 'New Customer', name: t('New Customer'), enabled: true },
    { id: 'New Vendor', name: t('New Vendor'), enabled: true },
    { id: 'New Branch', name: t('New Branch'), enabled: true },
    { id: 'New Expense', name: t('New Expense'), enabled: true },
    { id: 'New Purchase', name: t('New Purchase'), enabled: true },
    { id: 'New Purchase Return', name: t('New Purchase Return'), enabled: true },
    { id: 'New Quotation', name: t('New Quotation'), enabled: true },
    { id: 'New Sale Return', name: t('New Sale Return'), enabled: true }
  ];
  
  return [{
    id: 'notifications',
    name: t('Email Notifications'),
    icon: '📧',
    notifications: notifications
  }];
};

export default function EmailNotificationSettings() {
  const { t } = useTranslation();
  const pageProps = usePage().props as any;
  const settingsData = pageProps.settings || {};
  const isDemo = pageProps.globalSettings?.is_demo;
  
  const [notificationSettings, setNotificationSettings] = useState({
    'New User': isDemo ? false : (settingsData.email_notification_new_user === '1' || settingsData.email_notification_new_user === true),
    'New Customer': isDemo ? false : (settingsData.email_notification_new_customer === '1' || settingsData.email_notification_new_customer === true),
    'New Vendor': isDemo ? false : (settingsData.email_notification_new_vendor === '1' || settingsData.email_notification_new_vendor === true),
    'New Branch': isDemo ? false : (settingsData.email_notification_new_branch === '1' || settingsData.email_notification_new_branch === true),
    'New Expense': isDemo ? false : (settingsData.email_notification_new_expense === '1' || settingsData.email_notification_new_expense === true),
    'New Purchase': isDemo ? false : (settingsData.email_notification_new_purchase === '1' || settingsData.email_notification_new_purchase === true),
    'New Purchase Return': isDemo ? false : (settingsData.email_notification_new_purchase_return === '1' || settingsData.email_notification_new_purchase_return === true),
    'New Quotation': isDemo ? false : (settingsData.email_notification_new_quotation === '1' || settingsData.email_notification_new_quotation === true),
    'New Sale Return': isDemo ? false : (settingsData.email_notification_new_sale_return === '1' || settingsData.email_notification_new_sale_return === true)
  });
  
  const [modules, setModules] = useState(getNotificationModules(t));
  

  
  useEffect(() => {
    const dynamicModules = getNotificationModules(t);
    const updatedModules = dynamicModules.map(module => ({
      ...module,
      notifications: module.notifications.map(notification => ({
        ...notification,
        enabled: notificationSettings[notification.id]
      }))
    }));
    setModules(updatedModules);
  }, [notificationSettings, t]);

  const handleNotificationToggle = (moduleId: string, notificationId: string, enabled: boolean) => {
    setNotificationSettings(prev => ({
      ...prev,
      [notificationId]: enabled
    }));
  };

  const submitNotificationSettings = (e: React.FormEvent) => {
    e.preventDefault();
    
    const settings = {
      email_notification_new_user: notificationSettings['New User'] ? '1' : '0',
      email_notification_new_customer: notificationSettings['New Customer'] ? '1' : '0',
      email_notification_new_vendor: notificationSettings['New Vendor'] ? '1' : '0',
      email_notification_new_branch: notificationSettings['New Branch'] ? '1' : '0',
      email_notification_new_expense: notificationSettings['New Expense'] ? '1' : '0',
      email_notification_new_purchase: notificationSettings['New Purchase'] ? '1' : '0',
      email_notification_new_purchase_return: notificationSettings['New Purchase Return'] ? '1' : '0',
      email_notification_new_quotation: notificationSettings['New Quotation'] ? '1' : '0',
      email_notification_new_sale_return: notificationSettings['New Sale Return'] ? '1' : '0'
    };
    
    router.post(route('settings.email-notifications.update'), settings, {
      preserveScroll: true,
      onSuccess: (page) => {
        const successMessage = page.props.flash?.success;
        const errorMessage = page.props.flash?.error;
        
        if (successMessage) {
          toast.success(successMessage);
        } else if (errorMessage) {
          toast.error(errorMessage);
        }
      },
      onError: (errors) => {
        const errorMessage = errors.error || Object.values(errors).join(', ') || t('Failed to update email notification settings');
        toast.error(errorMessage);
      }
    });
  };

  return (
    <SettingsSection
      title={t("Email Notification Settings")}
      description={t("Configure which email notifications are sent for different modules")}
      action={
        <Button type="submit" form="notification-settings-form" size="sm">
          <Save className="h-4 w-4 mr-2" />
          {t("Save Changes")}
        </Button>
      }
    >
      <form id="notification-settings-form" onSubmit={submitNotificationSettings}>
        <div className="space-y-3">
          {modules[0].notifications.map(notification => (
            <div 
              key={notification.id} 
              className="flex items-center justify-between p-3 border rounded-md"
            >
              <Label 
                htmlFor={notification.id} 
                className="cursor-pointer"
              >
                {notification.name}
              </Label>
              <Switch
                id={notification.id}
                checked={notification.enabled}
                onCheckedChange={(checked) => 
                  handleNotificationToggle('notifications', notification.id, checked)
                }
              />
            </div>
          ))}
        </div>
      </form>
    </SettingsSection>
  );
}