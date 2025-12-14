<?php

namespace App\Services;

use App\Models\User;
use App\Models\Setting;
use Twilio\Rest\Client;
use Illuminate\Support\Facades\Log;

class TwilioService
{
    public function sendSms($to, $message)
    {
        try {
            // Get authenticated user (company/staff user)
            $authUser = auth()->user();
            if (!$authUser) {
                return false;
            }
            
            // If staff user, get company user's settings
            $settingsUserId = $authUser->id;
            if ($authUser->type !== 'company' && $authUser->created_by) {
                $settingsUserId = $authUser->created_by;
            }
            
            // Get Twilio settings from Setting model
            $accountSid = Setting::where('user_id', $settingsUserId)->where('key', 'twilio_account_sid')->value('value');
            $authToken = Setting::where('user_id', $settingsUserId)->where('key', 'twilio_auth_token')->value('value');
            $fromNumber = Setting::where('user_id', $settingsUserId)->where('key', 'twilio_from_number')->value('value');
            
            if (!$accountSid || !$authToken || !$fromNumber) {
                return false;
            }

            // Initialize Twilio client
            $client = new Client($accountSid, $authToken);

            // Send SMS
            $message = $client->messages->create($to, [
                'from' => $fromNumber,
                'body' => $message
            ]);

            return true;

        } catch (\Exception $e) {
            Log::error('SMS send failed: ' . $e->getMessage());
            return false;
        }
    }
}