<?php

namespace App\Services;

use App\Models\NotificationTemplate;
use App\Models\Setting;
use App\Services\TwilioService;
use Illuminate\Support\Facades\Log;

class NotificationService
{
    protected $channels = [
        'sms' => TwilioService::class,
        // Future integrations can be added here
        // 'slack' => SlackService::class,
        // 'discord' => DiscordService::class,
    ];

    public function sendNotification($templateSlug, $data, $channels = ['sms'])
    {
        try {
            // Check if template exists and is active
            $template = NotificationTemplate::where('slug', $templateSlug)
                ->where('created_by', createdBy())
                ->where('status', 'active')
                ->with('languages')
                ->first();

            if (!$template) {
                Log::info("Template not found or inactive: {$templateSlug}");
                return false;
            }

            // Check if specific channel is enabled for this template
            if (!$this->isChannelEnabled($templateSlug, 'sms')) {
                Log::info("SMS channel disabled for template: {$templateSlug}");
                return false;
            }

            $results = [];
            foreach ($channels as $channel) {
                if (isset($this->channels[$channel])) {
                    $results[$channel] = $this->sendToChannel($channel, $template, $data);
                }
            }

            return in_array(true, $results);

        } catch (\Exception $e) {
            Log::error('Notification send failed: ' . $e->getMessage());
            return false;
        }
    }

    protected function sendToChannel($channel, $template, $data)
    {
        try {
            switch ($channel) {
                case 'sms':
                    return $this->sendSms($template, $data);
                // Future channels can be added here
                default:
                    return false;
            }
        } catch (\Exception $e) {
            Log::error("Failed to send to {$channel}: " . $e->getMessage());
            return false;
        }
    }

    protected function sendSms($template, $data)
    {
        // Get phone number from data
        $phone = $data['customer_phone_number'] ?? $data['vendor_phone_number'] ?? null;
        if (!$phone) {
            return false;
        }

        // Get template content
        $content = $this->getTemplateContent($template, $data);
        if (!$content) {
            return false;
        }

        // Send SMS
        $twilioService = app(TwilioService::class);
        return $twilioService->sendSms($phone, $content);
    }

    protected function getTemplateContent($template, $data)
    {
        // Get template content for current language
        $language = $template->languages->where('lang', app()->getLocale())->first();
        if (!$language) {
            $language = $template->languages->where('lang', 'en')->first();
        }
        
        if (!$language) {
            return null;
        }

        // Replace variables in content
        return $this->replaceVariables($language->content, $data);
    }

    protected function replaceVariables($text, $data)
    {
        foreach ($data as $key => $value) {
            $text = str_replace('{' . $key . '}', $value, $text);
        }
        return $text;
    }

    protected function isChannelEnabled($templateSlug, $channel)
    {
        $user = auth()->user();
        $settingsUserId = $user->id;
        
        if ($user->type !== 'company' && $user->created_by) {
            $settingsUserId = $user->created_by;
        }

        $settingKey = "notification_{$templateSlug}_{$channel}_enabled";
        $enabled = Setting::where('user_id', $settingsUserId)
            ->where('key', $settingKey)
            ->value('value');

        // Default to enabled if no setting exists
        return $enabled !== '0' && $enabled !== 'false';
    }
}