<?php

namespace App\Services;

use App\Models\NotificationTemplate;
use App\Models\NotificationTemplateLang;
use App\Models\Setting;
use App\Models\User;
use Twilio\Rest\Client;

class NotificationTemplateService
{
    public static function send_twilio_msg($to, $slug, $obj, $user_id = null)
    {
        $notification_template = NotificationTemplate::where('slug', $slug)->first();
        
        if (!empty($notification_template) && !empty($obj)) {
            if (!empty($user_id)) {
                $user = User::find($user_id);
            } else {
                $user = \Auth::user();
            }
            
            // Get template content for user's language and created_by
            $curr_noti_tempLang = NotificationTemplateLang::where('parent_id', '=', $notification_template->id)
                ->where('lang', $user->lang ?? 'en')
                ->where('created_by', '=', $user->id)
                ->first();
            
            // Fallback to user's language without created_by filter
            if (empty($curr_noti_tempLang)) {
                $curr_noti_tempLang = NotificationTemplateLang::where('parent_id', '=', $notification_template->id)
                    ->where('lang', $user->lang ?? 'en')
                    ->first();
            }
            
            // Fallback to English
            if (empty($curr_noti_tempLang)) {
                $curr_noti_tempLang = NotificationTemplateLang::where('parent_id', '=', $notification_template->id)
                    ->where('lang', 'en')
                    ->first();
            }
            
            if (!empty($curr_noti_tempLang) && !empty($curr_noti_tempLang->content)) {
                $msg = self::replaceVariable($curr_noti_tempLang->content, $obj);
            }
        }

        if (isset($msg)) {
            // Get Twilio settings
            $account_sid = Setting::where('user_id', $user->id)->where('key', 'twilio_account_sid')->value('value');
            $auth_token = Setting::where('user_id', $user->id)->where('key', 'twilio_auth_token')->value('value');
            $twilio_number = Setting::where('user_id', $user->id)->where('key', 'twilio_from_number')->value('value');
            
            try {
                $client = new Client($account_sid, $auth_token);
                $client->messages->create($to, [
                    'from' => $twilio_number,
                    'body' => $msg,
                ]);
                return true;
            } catch (\Exception $e) {
                \Log::error('Twilio SMS failed: ' . $e->getMessage());
                return false;
            }
        }
        
        return false;
    }

    // Keep new method for backward compatibility
    public static function sendSMS($templateSlug, $data, $language = 'en')
    {
        // Check if SMS notifications are enabled for this template
        $settingKey = 'sms_' . $templateSlug . '_enabled';
        $isEnabled = Setting::where('user_id', createdBy())
            ->where('key', $settingKey)
            ->value('value');

        if (!$isEnabled || $isEnabled !== '1') {
            return false;
        }

        // Get admin phone number for SMS
        $adminPhone = Setting::where('user_id', createdBy())
            ->where('key', 'admin_phone')
            ->value('value');

        if (!$adminPhone) {
            return false;
        }

        // Use the original method
        return self::send_twilio_msg($adminPhone, $templateSlug, $data, createdBy());
    }

    private static function replaceVariable($content, $obj)
    {
        $variables = [
            '{customer_name}' => $obj->name ?? $obj->customer->name ?? '',
            '{customer_email}' => $obj->email ?? $obj->customer->email ?? '',
            '{customer_phone_number}' => $obj->phone ?? $obj->customer->phone ?? '',
            '{vendor_name}' => $obj->name ?? $obj->vendor->name ?? '',
            '{vendor_email}' => $obj->email ?? $obj->vendor->email ?? '',
            '{vendor_phone_number}' => $obj->phone ?? $obj->vendor->phone ?? '',
            '{quotation_reference_no}' => $obj->quotation_number ?? '',
            '{purchase_reference}' => $obj->purchase_number ?? '',
            '{sale_reference}' => $obj->sale_number ?? '',
            '{return_note}' => $obj->return_number ?? '',
            '{user_name}' => auth()->user()->name ?? 'Company',
            '{app_name}' => config('app.name', 'POS System')
        ];

        return str_replace(array_keys($variables), array_values($variables), $content);
    }
}