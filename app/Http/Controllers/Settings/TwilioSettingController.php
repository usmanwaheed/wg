<?php

namespace App\Http\Controllers\Settings;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Services\TwilioService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class TwilioSettingController extends Controller
{
    public function update(Request $request)
    {
        $request->validate([
            'account_sid' => 'required|string',
            'auth_token' => 'required|string',
            'from_number' => 'required|string',
            'admin_phone' => 'nullable|string',
            'notification_settings' => 'nullable|array',
            'sms_notifications' => 'nullable|array'
        ]);

        try {
            $user = Auth::user();
            
            // Update Twilio settings
            Setting::updateOrCreate(
                ['user_id' => $user->id, 'key' => 'twilio_account_sid'],
                ['value' => $request->account_sid]
            );
            
            Setting::updateOrCreate(
                ['user_id' => $user->id, 'key' => 'twilio_auth_token'],
                ['value' => $request->auth_token]
            );
            
            Setting::updateOrCreate(
                ['user_id' => $user->id, 'key' => 'twilio_from_number'],
                ['value' => $request->from_number]
            );

            // Update notification settings
            if ($request->has('notification_settings')) {
                foreach ($request->notification_settings as $key => $enabled) {
                    Setting::updateOrCreate(
                        ['user_id' => $user->id, 'key' => $key],
                        ['value' => $enabled ? '1' : '0']
                    );
                }
            }

            // Update admin phone for SMS notifications
            if ($request->has('admin_phone')) {
                Setting::updateOrCreate(
                    ['user_id' => $user->id, 'key' => 'admin_phone'],
                    ['value' => $request->admin_phone]
                );
            }

            // Update SMS notification settings
            if ($request->has('sms_notifications')) {
                foreach ($request->sms_notifications as $key => $enabled) {
                    Setting::updateOrCreate(
                        ['user_id' => $user->id, 'key' => $key],
                        ['value' => $enabled ? '1' : '0']
                    );
                }
            }

            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json(['success' => true, 'message' => __('Twilio settings updated successfully')]);
            }
            return redirect()->back()->with('success', __('Twilio settings updated successfully'));
        } catch (\Exception $e) {
            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json(['success' => false, 'message' => __('Failed to update Twilio settings: :error', ['error' => $e->getMessage()])], 422);
            }
            return redirect()->back()->with('error', __('Failed to update Twilio settings: :error', ['error' => $e->getMessage()]));
        }
    }

    public function test(Request $request)
    {
        $request->validate([
            'phone' => 'required|string'
        ]);

        // Check if Twilio settings are configured
        $user = Auth::user();
        $settingsUserId = $user->id;
        if ($user->type !== 'company' && $user->created_by) {
            $settingsUserId = $user->created_by;
        }
        
        $accountSid = Setting::where('user_id', $settingsUserId)->where('key', 'twilio_account_sid')->value('value');
        $authToken = Setting::where('user_id', $settingsUserId)->where('key', 'twilio_auth_token')->value('value');
        $fromNumber = Setting::where('user_id', $settingsUserId)->where('key', 'twilio_from_number')->value('value');
        
        if (!$accountSid || !$authToken || !$fromNumber) {
            return redirect()->back()->with('error', __('Please configure Twilio settings first'));
        }

        try {
            $twilioService = app(TwilioService::class);
            $message = 'Test SMS from ' . config('app.name') . ' - ' . now()->format('Y-m-d H:i:s');
            
            $result = $twilioService->sendSms($request->phone, $message);

            if ($result) {
                if ($request->expectsJson() || $request->wantsJson()) {
                    return response()->json(['success' => true, 'message' => __('Test SMS sent successfully to :phone', ['phone' => $request->phone])]);
                }
                return redirect()->back()->with('success', __('Test SMS sent successfully to :phone', ['phone' => $request->phone]));
            } else {
                if ($request->expectsJson() || $request->wantsJson()) {
                    return response()->json(['success' => false, 'message' => __('Failed to send test SMS. Please check your Twilio credentials and try again.')], 422);
                }
                return redirect()->back()->with('error', __('Failed to send test SMS. Please check your Twilio credentials and try again.'));
            }
        } catch (\Exception $e) {
            if ($request->expectsJson() || $request->wantsJson()) {
                return response()->json(['success' => false, 'message' => __('Twilio Error: :error', ['error' => $e->getMessage()])], 422);
            }
            return redirect()->back()->with('error', __('Twilio Error: :error', ['error' => $e->getMessage()]));
        }
    }
}