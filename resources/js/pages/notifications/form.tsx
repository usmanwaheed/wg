import { useState } from 'react';
import { useForm, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toast } from '@/components/custom-toast';
import { useTranslation } from 'react-i18next';

interface NotificationFormProps {
  notification?: any;
  mode: 'create' | 'edit';
  onSuccess?: () => void;
}

export function NotificationForm({ notification, mode, onSuccess }: NotificationFormProps) {
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data, setData, errors, reset } = useForm({
    title: notification?.title || '',
    description: notification?.description || '',
    from_date: notification?.from_date ? new Date(notification.from_date).toISOString().split('T')[0] : '',
    to_date: notification?.to_date ? new Date(notification.to_date).toISOString().split('T')[0] : '',
    color: notification?.color || '#3B82F6',
    status: notification?.status || 'active',
  });

  const colorOptions = [
    { value: '#3B82F6', label: t('Blue'), color: '#3B82F6' },
    { value: '#10B981', label: t('Green'), color: '#10B981' },
    { value: '#F59E0B', label: t('Yellow'), color: '#F59E0B' },
    { value: '#EF4444', label: t('Red'), color: '#EF4444' },
    { value: '#8B5CF6', label: t('Purple'), color: '#8B5CF6' },
    { value: '#F97316', label: t('Orange'), color: '#F97316' },
    { value: '#06B6D4', label: t('Cyan'), color: '#06B6D4' },
    { value: '#84CC16', label: t('Lime'), color: '#84CC16' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    if (mode === 'create') {
      router.post(route('notifications.store'), data, {
        onSuccess: (page) => {
          setIsSubmitting(false);
          if (page.props.flash.success) {
            toast.success(page.props.flash.success);
          }
          if (onSuccess) {
            onSuccess();
          }
          reset();
        },
        onError: (errors) => {
          setIsSubmitting(false);
          if (typeof errors === 'string') {
            toast.error(errors);
          } else {
            toast.error(t('Network error occurred'));
          }
        }
      });
    } else {
      router.put(route('notifications.update', notification.id), data, {
        onSuccess: (page) => {
          setIsSubmitting(false);
          if (page.props.flash.success) {
            toast.success(page.props.flash.success);
          }
          if (onSuccess) {
            onSuccess();
          }
        },
        onError: (errors) => {
          setIsSubmitting(false);
          if (typeof errors === 'string') {
            toast.error(errors);
          } else {
            toast.error(t('Network error occurred'));
          }
        }
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {mode === 'create' ? t('Create Notification') : t('Edit Notification')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="title">{t('Title')} *</Label>
              <Input
                id="title"
                type="text"
                value={data.title}
                onChange={(e) => setData('title', e.target.value)}
                placeholder={t('Enter notification title')}
                className={errors.title ? 'border-red-500' : ''}
                required
              />
              {errors.title && <p className="text-sm text-red-500">{errors.title}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">{t('Status')} *</Label>
              <Select value={data.status} onValueChange={(value) => setData('status', value)}>
                <SelectTrigger className={errors.status ? 'border-red-500' : ''}>
                  <SelectValue placeholder={t('Select status')} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">{t('Active')}</SelectItem>
                  <SelectItem value="inactive">{t('Inactive')}</SelectItem>
                </SelectContent>
              </Select>
              {errors.status && <p className="text-sm text-red-500">{errors.status}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">{t('Description')} *</Label>
            <Textarea
              id="description"
              value={data.description}
              onChange={(e) => setData('description', e.target.value)}
              placeholder={t('Enter notification description')}
              className={errors.description ? 'border-red-500' : ''}
              rows={4}
              required
            />
            {errors.description && <p className="text-sm text-red-500">{errors.description}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label htmlFor="from_date">{t('From Date')} *</Label>
              <Input
                id="from_date"
                type="date"
                value={data.from_date}
                onChange={(e) => setData('from_date', e.target.value)}
                className={errors.from_date ? 'border-red-500' : ''}
                required
              />
              {errors.from_date && <p className="text-sm text-red-500">{errors.from_date}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="to_date">{t('To Date')} *</Label>
              <Input
                id="to_date"
                type="date"
                value={data.to_date}
                onChange={(e) => setData('to_date', e.target.value)}
                className={errors.to_date ? 'border-red-500' : ''}
                required
              />
              {errors.to_date && <p className="text-sm text-red-500">{errors.to_date}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="color">{t('Color')} *</Label>
            <div className="flex flex-wrap gap-2">
              {colorOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setData('color', option.value)}
                  className={`w-8 h-8 rounded-full border-2 ${
                    data.color === option.value ? 'border-gray-800' : 'border-gray-300'
                  }`}
                  style={{ backgroundColor: option.color }}
                  title={option.label}
                />
              ))}
            </div>
            <Input
              id="color"
              type="color"
              value={data.color}
              onChange={(e) => setData('color', e.target.value)}
              className="w-20 h-10"
            />
            {errors.color && <p className="text-sm text-red-500">{errors.color}</p>}
          </div>

          <div className="flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => window.history.back()}
            >
              {t('Cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? t('Saving...') : t('Save Notification')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}