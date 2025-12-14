<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\NotificationTemplate;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use App\Models\Currency;
use App\Models\PaymentSetting;


class SettingsController extends Controller
{
    /**
     * Display the main settings page.
     *
     * @return \Inertia\Response
     */
    public function index()
    {
        // Get system settings using helper function
        $systemSettings = settings();
        $currencies = Currency::all();
        $paymentSettings = PaymentSetting::getUserSettings(auth()->id());
        
        $user = auth()->user();
        $settingsUserId = $user->id;
        
        if ($user->type !== 'company' && $user->created_by) {
            $settingsUserId = $user->created_by;
        }
        
        // Get email notification settings from user_email_templates table for company users
        if ($user->type === 'company' || ($user->type !== 'superadmin' && $user->created_by)) {
            $companyUserId = $user->type === 'company' ? $user->id : $user->created_by;
            $emailNotificationSettings = getEmailNotificationSettings($companyUserId);
            $systemSettings = array_merge($systemSettings, $emailNotificationSettings);
        }
        
        // Get notification templates for company users
        $templates = [];
        $notificationSettings = [];
        
        if ($user->type === 'company') {
            $templates = NotificationTemplate::where('created_by', createdBy())->get();
            $notificationSettings = Setting::where('user_id', $settingsUserId)
                ->where('key', 'like', 'notification_%_sms_enabled')
                ->pluck('value', 'key')
                ->toArray();
        }
        
        $data = [
            'systemSettings' => $systemSettings,
            'settings' => $systemSettings, // For helper functions
            'cacheSize' => getCacheSize(),
            'currencies' => $currencies,
            'timezones' => config('timezones'),
            'dateFormats' => config('dateformat'),
            'timeFormats' => config('timeformat'),
            'paymentSettings' => $paymentSettings,
            'templates' => $templates,
            'notificationSettings' => $notificationSettings,
        ];
        
        // Webhooks removed from company side
        $data['webhooks'] = [];
        
        return Inertia::render('settings/index', $data);
    }
}