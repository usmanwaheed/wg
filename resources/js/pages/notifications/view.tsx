import { usePage, router } from '@inertiajs/react';
import { PageTemplate } from '@/components/page-template';
import { ArrowLeft, Edit } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function ViewNotification() {
  const { t } = useTranslation();
  const { notification } = usePage().props as any;
  
  const breadcrumbs = [
    { title: t('Dashboard'), href: route('dashboard') },
    { title: t('Notifications'), href: route('notifications.index') },
    { title: t('View Notification') }
  ];

  const pageActions = [
    {
      label: t('Back'),
      icon: <ArrowLeft className="h-4 w-4 mr-2" />,
      variant: 'outline',
      onClick: () => router.visit(route('notifications.index'))
    },
    {
      label: t('Edit'),
      icon: <Edit className="h-4 w-4 mr-2" />,
      variant: 'default',
      onClick: () => router.visit(route('notifications.edit', notification.id))
    }
  ];

  return (
    <PageTemplate title={t('View Notification')} actions={pageActions} breadcrumbs={breadcrumbs}>
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div 
                  className="w-6 h-6 rounded-full" 
                  style={{ backgroundColor: notification.color }}
                ></div>
                <CardTitle className="text-2xl">{notification.title}</CardTitle>
              </div>
              <Badge variant={notification.status === 'active' ? 'default' : 'secondary'}>
                {t(notification.status)}
              </Badge>
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold text-lg mb-2">{t('Description')}</h3>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-gray-700 whitespace-pre-wrap">{notification.description}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-lg mb-2">{t('Duration')}</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">{t('From Date')}:</span>
                    <span className="font-medium">
                      {new Date(notification.from_date).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{t('To Date')}:</span>
                    <span className="font-medium">
                      {new Date(notification.to_date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-lg mb-2">{t('Details')}</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">{t('Status')}:</span>
                    <Badge variant={notification.status === 'active' ? 'default' : 'secondary'}>
                      {t(notification.status)}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{t('Color')}:</span>
                    <div className="flex items-center space-x-2">
                      <div 
                        className="w-4 h-4 rounded-full border" 
                        style={{ backgroundColor: notification.color }}
                      ></div>
                      <span className="font-medium">{notification.color}</span>
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{t('Created By')}:</span>
                    <span className="font-medium">{notification.creator?.name || '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{t('Created At')}:</span>
                    <span className="font-medium">
                      {new Date(notification.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Preview */}
            <div>
              <h3 className="font-semibold text-lg mb-2">{t('Preview')}</h3>
              <div 
                className="p-4 rounded-lg border-l-4 bg-gray-50"
                style={{ borderLeftColor: notification.color }}
              >
                <div className="flex items-start space-x-3">
                  <div 
                    className="w-3 h-3 rounded-full mt-1 flex-shrink-0" 
                    style={{ backgroundColor: notification.color }}
                  ></div>
                  <div>
                    <h4 className="font-medium text-gray-900">{notification.title}</h4>
                    <p className="text-gray-600 text-sm mt-1">{notification.description}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </PageTemplate>
  );
}