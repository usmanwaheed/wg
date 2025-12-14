import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useState, useEffect } from 'react';
import { Save, MessageSquare, Send, Phone, Key, User, AlertCircle, Bell } from 'lucide-react';
import { SettingsSection } from '@/components/settings-section';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useTranslation } from 'react-i18next';
import { router, usePage } from '@inertiajs/react';
import { toast } from '@/components/custom-toast';

export default function TwilioSettings() {
  const { t } = useTranslation();
  const pageProps = usePage().props as any;
  const { settings = {}, templates = [], notificationSettings = {} } = pageProps;
  const isDemo = pageProps.globalSettings?.is_demo;
  
  // Twilio Settings form state
  const [twilioSettings, setTwilioSettings] = useState({
    account_sid: settings.twilio_account_sid || '',
    auth_token: settings.twilio_auth_token ? '••••••••••••••••••••••••••••••••' : '',
    from_number: settings.twilio_from_number || '',
    admin_phone: settings.admin_phone || ''
  });

  // Test SMS state
  const [testPhone, setTestPhone] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [testResult, setTestResult] = useState<{success: boolean, message: string} | null>(null);

  // Notification settings state
  const [templateSettings, setTemplateSettings] = useState<Record<string, boolean>>({
    'notification_new_customer_sms_enabled': isDemo ? false : (notificationSettings['notification_new_customer_sms_enabled'] === '1'),
    'notification_new_vendor_sms_enabled': isDemo ? false : (notificationSettings['notification_new_vendor_sms_enabled'] === '1'),
    'notification_new_quotation_sms_enabled': isDemo ? false : (notificationSettings['notification_new_quotation_sms_enabled'] === '1'),
    'notification_new_sales_sms_enabled': isDemo ? false : (notificationSettings['notification_new_sales_sms_enabled'] === '1'),
    'notification_new_return_sms_enabled': isDemo ? false : (notificationSettings['notification_new_return_sms_enabled'] === '1'),
    'notification_new_purchase_sms_enabled': isDemo ? false : (notificationSettings['notification_new_purchase_sms_enabled'] === '1'),
  });

  // Handle Twilio settings form changes
  const handleTwilioSettingsChange = (field: string, value: string) => {
    setTwilioSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Handle Twilio settings form submission
  const submitTwilioSettings = (e: React.FormEvent) => {
    e.preventDefault();
    
    toast.loading(t('Saving Twilio settings...'));
    
    // Combine Twilio settings and SMS notification settings
    const allSettings = {
      ...twilioSettings,
      notification_settings: templateSettings,
      sms_notifications: {
        'sms_new_customer_enabled': templateSettings['notification_new_customer_sms_enabled'] ? '1' : '0',
        'sms_new_vendor_enabled': templateSettings['notification_new_vendor_sms_enabled'] ? '1' : '0',
        'sms_new_quotation_enabled': templateSettings['notification_new_quotation_sms_enabled'] ? '1' : '0',
        'sms_new_sales_enabled': templateSettings['notification_new_sales_sms_enabled'] ? '1' : '0',
        'sms_new_return_enabled': templateSettings['notification_new_return_sms_enabled'] ? '1' : '0',
        'sms_new_purchase_enabled': templateSettings['notification_new_purchase_sms_enabled'] ? '1' : '0'
      }
    };
    
    router.post(route('settings.twilio.update'), allSettings, {
      preserveScroll: true,
      onSuccess: (page) => {
        toast.dismiss();
        const successMessage = page.props.flash?.success;
        const errorMessage = page.props.flash?.error;
        
        if (successMessage) {
          toast.success(successMessage);
        } else if (errorMessage) {
          toast.error(errorMessage);
        } else {
          toast.success(t('Twilio settings saved successfully'));
        }
      },
      onError: (errors) => {
        toast.dismiss();
        const errorMessage = errors.error || Object.values(errors).join(', ') || t('Failed to save Twilio settings');
        toast.error(errorMessage);
      }
    });
  };

  const handleTemplateSettingChange = (key: string, enabled: boolean) => {
    setTemplateSettings(prev => ({
      ...prev,
      [key]: enabled
    }));
  };

  // Handle test SMS submission
  const sendTestSms = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testPhone) return;
    
    setIsSending(true);
    setTestResult(null);
    toast.loading(t('Sending test SMS...'));
    
    router.post(route('settings.twilio.test'), { phone: testPhone }, {
      preserveScroll: true,
      onSuccess: (page) => {
        setIsSending(false);
        toast.dismiss();
        const successMessage = page.props.flash?.success;
        const errorMessage = page.props.flash?.error;
        
        if (successMessage) {
          toast.success(successMessage);
          setTestResult({ success: true, message: successMessage });
        } else if (errorMessage) {
          toast.error(errorMessage);
          setTestResult({ success: false, message: errorMessage });
        } else {
          const message = t('Test SMS sent successfully to {{phone}}', { phone: testPhone });
          toast.success(message);
          setTestResult({ success: true, message });
        }
        
        // Reset result after 5 seconds
        setTimeout(() => {
          setTestResult(null);
        }, 5000);
      },
      onError: (errors) => {
        setIsSending(false);
        toast.dismiss();
        const errorMessage = errors.error || Object.values(errors).join(', ') || t('Failed to send test SMS');
        toast.error(errorMessage);
        setTestResult({ success: false, message: errorMessage });
        
        // Reset result after 5 seconds
        setTimeout(() => {
          setTestResult(null);
        }, 5000);
      }
    });
  };

  return (
    <SettingsSection
      title={t("Twilio SMS Settings")}
      description={t("Configure Twilio settings for SMS notifications and communications")}
      action={
        <Button type="submit" form="twilio-settings-form" size="sm">
          <Save className="h-4 w-4 mr-2" />
          {t("Save Changes")}
        </Button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Twilio Settings */}
        <div className="lg:col-span-2">
          <form id="twilio-settings-form" onSubmit={submitTwilioSettings}>
            <Card>
              <CardContent className="pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Key className="h-4 w-4 text-muted-foreground" />
                      <Label htmlFor="account_sid" className="font-medium">{t("Account SID")}</Label>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <AlertCircle className="h-4 w-4 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{t("Your Twilio Account SID from the console")}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <Input
                      id="account_sid"
                      value={twilioSettings.account_sid}
                      onChange={(e) => handleTwilioSettingsChange('account_sid', e.target.value)}
                      placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Key className="h-4 w-4 text-muted-foreground" />
                      <Label htmlFor="auth_token" className="font-medium">{t("Auth Token")}</Label>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <AlertCircle className="h-4 w-4 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{t("Your Twilio Auth Token from the console")}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <Input
                      id="auth_token"
                      type="password"
                      value={twilioSettings.auth_token}
                      onChange={(e) => handleTwilioSettingsChange('auth_token', e.target.value)}
                      placeholder="••••••••••••••••••••••••••••••••"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <Label htmlFor="from_number" className="font-medium">{t("From Phone Number")}</Label>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <AlertCircle className="h-4 w-4 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{t("Your Twilio phone number (e.g., +1234567890)")}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <Input
                      id="from_number"
                      value={twilioSettings.from_number}
                      onChange={(e) => handleTwilioSettingsChange('from_number', e.target.value)}
                      placeholder="+1234567890"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <Label htmlFor="admin_phone" className="font-medium">{t("Admin Phone")}</Label>
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <AlertCircle className="h-4 w-4 text-muted-foreground" />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>{t("Phone number to receive SMS notifications")}</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <Input
                      id="admin_phone"
                      value={twilioSettings.admin_phone}
                      onChange={(e) => handleTwilioSettingsChange('admin_phone', e.target.value)}
                      placeholder="+1234567890"
                    />
                  </div>
                </div>

                <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <MessageSquare className="h-5 w-5 text-blue-600 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-medium text-blue-900">{t("Twilio Setup Instructions")}</h4>
                      <div className="mt-2 text-xs text-blue-700 space-y-1">
                        <p>1. {t("Sign up for a Twilio account at")} <a href="https://www.twilio.com" target="_blank" rel="noopener noreferrer" className="underline">twilio.com</a></p>
                        <p>2. {t("Get your Account SID and Auth Token from the Twilio Console")}</p>
                        <p>3. {t("Purchase a phone number or use a trial number")}</p>
                        <p>4. {t("Enter your credentials and admin phone number")}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SMS Notification Settings */}
                <div className="mt-6">
                  <div className="flex items-center gap-2 mb-4">
                    <Bell className="h-5 w-5 text-primary" />
                    <h3 className="text-base font-medium">{t("SMS Notification Settings")}</h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-3">
                      <div className="border rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{t("New Customer")}</span>
                          <Switch
                            checked={templateSettings['notification_new_customer_sms_enabled'] ?? false}
                            onCheckedChange={(checked) => handleTemplateSettingChange('notification_new_customer_sms_enabled', checked)}
                          />
                        </div>
                      </div>
                      <div className="border rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{t("New Vendor")}</span>
                          <Switch
                            checked={templateSettings['notification_new_vendor_sms_enabled'] ?? false}
                            onCheckedChange={(checked) => handleTemplateSettingChange('notification_new_vendor_sms_enabled', checked)}
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="border rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{t("New Quotation")}</span>
                          <Switch
                            checked={templateSettings['notification_new_quotation_sms_enabled'] ?? false}
                            onCheckedChange={(checked) => handleTemplateSettingChange('notification_new_quotation_sms_enabled', checked)}
                          />
                        </div>
                      </div>
                      <div className="border rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{t("New Sales")}</span>
                          <Switch
                            checked={templateSettings['notification_new_sales_sms_enabled'] ?? false}
                            onCheckedChange={(checked) => handleTemplateSettingChange('notification_new_sales_sms_enabled', checked)}
                          />
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="border rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{t("New Return")}</span>
                          <Switch
                            checked={templateSettings['notification_new_return_sms_enabled'] ?? false}
                            onCheckedChange={(checked) => handleTemplateSettingChange('notification_new_return_sms_enabled', checked)}
                          />
                        </div>
                      </div>
                      <div className="border rounded-lg p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">{t("New Purchase")}</span>
                          <Switch
                            checked={templateSettings['notification_new_purchase_sms_enabled'] ?? false}
                            onCheckedChange={(checked) => handleTemplateSettingChange('notification_new_purchase_sms_enabled', checked)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </form>
        </div>

        {/* Test SMS Section */}
        <div className="lg:col-span-1">
          <Card>
            <CardContent className="pt-6">
              <form onSubmit={sendTestSms} className="space-y-4">
                <div className="flex items-center gap-2 mb-4">
                  <Send className="h-4 w-4 text-primary" />
                  <h3 className="text-base font-medium">{t("Test SMS Configuration")}</h3>
                </div>
                
                <div className="space-y-1.5">
                  <Label htmlFor="testPhone" className="font-medium">{t("Send Test To")}</Label>
                  <Input
                    id="testPhone"
                    type="tel"
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="+1234567890"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    {t("Enter a phone number with country code (e.g., +1234567890)")}
                  </p>
                </div>

                {testResult && (
                  <Alert variant={testResult.success ? "success" : "destructive"} className="py-2">
                    <AlertDescription>
                      {testResult.message}
                    </AlertDescription>
                  </Alert>
                )}

                <Button 
                  type="submit"
                  className="w-full"
                  disabled={isSending || !testPhone}
                >
                  {isSending ? (
                    <>
                      <span className="animate-spin mr-2">◌</span>
                      {t("Sending...")}
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      {t("Send Test SMS")}
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </SettingsSection>
  );
}