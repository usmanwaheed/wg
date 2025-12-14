<?php

namespace App\Http\Controllers;

use App\Models\NotificationTemplate;
use App\Models\NotificationTemplateLang;
use Illuminate\Http\Request;
use Inertia\Inertia;

class NotificationTemplateController extends Controller
{
    public function index(Request $request)
    {
        $query = NotificationTemplate::where('created_by', createdBy())
            ->with(['languages', 'creator']);

        if ($request->has('search') && $request->search) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        if ($request->has('sort_field') && $request->has('sort_direction')) {
            $query->orderBy($request->sort_field, $request->sort_direction);
        } else {
            $query->orderBy('name');
        }

        $templates = $query->paginate($request->get('per_page', 10));

        return Inertia::render('notification-templates/index', [
            'templates' => $templates,
            'filters' => $request->all(['search', 'sort_field', 'sort_direction', 'per_page'])
        ]);
    }

    public function show(NotificationTemplate $notificationTemplate)
    {
        if ($notificationTemplate->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to notification template.'));
        }

        $template = $notificationTemplate->load(['languages', 'creator']);
        
        $languages = [
            ['code' => 'en', 'name' => 'English'],
            ['code' => 'es', 'name' => 'Spanish'],
            ['code' => 'ar', 'name' => 'Arabic'],
            ['code' => 'da', 'name' => 'Danish'],
            ['code' => 'de', 'name' => 'German'],
            ['code' => 'fr', 'name' => 'French'],
            ['code' => 'he', 'name' => 'Hebrew'],
            ['code' => 'it', 'name' => 'Italian'],
            ['code' => 'ja', 'name' => 'Japanese'],
            ['code' => 'nl', 'name' => 'Dutch'],
            ['code' => 'pl', 'name' => 'Polish'],
            ['code' => 'pt', 'name' => 'Portuguese'],
            ['code' => 'pt-br', 'name' => 'Portuguese (Brazil)'],
            ['code' => 'ru', 'name' => 'Russian'],
            ['code' => 'tr', 'name' => 'Turkish'],
            ['code' => 'zh', 'name' => 'Chinese']
        ];

        $variables = [];
        
        // Try to parse variables from template's variables field first
        if ($template->variables) {
            try {
                $templateVars = json_decode($template->variables, true);
                if (is_array($templateVars)) {
                    foreach ($templateVars as $description => $variable) {
                        $variables['{' . $variable . '}'] = __($description);
                    }
                }
            } catch (\Exception $e) {
                // Fallback to hardcoded variables if JSON parsing fails
            }
        }
        
        // Fallback to hardcoded variables if no variables found
        if (empty($variables)) {
            $baseSlug = str_replace('_' . createdBy(), '', $template->slug);
            
            if ($baseSlug === 'new_customer') {
                $variables = [
                    '{customer_name}' => __('Customer Name'),
                    '{customer_email}' => __('Customer Email'),
                    '{customer_phone_number}' => __('Customer Phone Number'),
                    '{user_name}' => __('Company Name'),
                    '{app_name}' => __('App Name')
                ];
            } elseif ($baseSlug === 'new_vendor') {
                $variables = [
                    '{vendor_name}' => __('Vendor Name'),
                    '{vendor_email}' => __('Vendor Email'),
                    '{vendor_phone_number}' => __('Vendor Phone Number'),
                    '{user_name}' => __('Company Name'),
                    '{app_name}' => __('App Name')
                ];
            } elseif ($baseSlug === 'new_quotation') {
                $variables = [
                    '{quotation_date}' => __('Quotation Date'),
                    '{quotation_reference_no}' => __('Quotation Reference No'),
                    '{quotation_customers}' => __('Quotation Customers'),
                    '{customer_email}' => __('Customer Email'),
                    '{user_name}' => __('Company Name'),
                    '{app_name}' => __('App Name')
                ];
            } elseif ($baseSlug === 'new_sales') {
                $variables = [
                    '{customer_name}' => __('Customer Name'),
                    '{customer_email}' => __('Customer Email'),
                    '{sale_reference}' => __('Sale Reference'),
                    '{user_name}' => __('Company Name'),
                    '{app_name}' => __('App Name')
                ];
            } elseif ($baseSlug === 'new_return') {
                $variables = [
                    '{customer_name}' => __('Customer Name'),
                    '{vendor_name}' => __('Vendor Name'),
                    '{return_note}' => __('Return Note'),
                    '{staff_note}' => __('Staff Note'),
                    '{user_name}' => __('Company Name'),
                    '{app_name}' => __('App Name')
                ];
            } elseif ($baseSlug === 'new_purchase') {
                $variables = [
                    '{vendor_name}' => __('Vendor Name'),
                    '{vendor_email}' => __('Vendor Email'),
                    '{purchase_reference}' => __('Purchase Reference'),
                    '{user_name}' => __('Company Name'),
                    '{app_name}' => __('App Name')
                ];
            }
        }
        
        return Inertia::render('notification-templates/show', [
            'template' => $template,
            'languages' => $languages,
            'variables' => $variables
        ]);
    }

    public function updateContent(Request $request, NotificationTemplate $notificationTemplate)
    {
        if ($notificationTemplate->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to notification template.'));
        }

        $request->validate([
            'lang' => 'required|string|max:10',
            'subject' => 'required|string|max:255',
            'content' => 'required|string'
        ]);

        try {
            $templateLang = NotificationTemplateLang::updateOrCreate(
                [
                    'parent_id' => $notificationTemplate->id,
                    'lang' => $request->lang
                ],
                [
                    'subject' => $request->subject,
                    'content' => $request->content,
                    'created_by' => createdBy()
                ]
            );

            return redirect()->back()->with('success', __('Notification template content updated successfully'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', __('Failed to update notification template content'));
        }
    }

    public function updateSettings(Request $request, NotificationTemplate $notificationTemplate)
    {
        if ($notificationTemplate->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to notification template.'));
        }

        $request->validate([
            'name' => 'required|string|max:255',
            'status' => 'required|in:active,inactive',
            'variables' => 'nullable|json'
        ]);

        try {
            $notificationTemplate->update([
                'name' => $request->name,
                'status' => $request->status,
                'variables' => $request->variables
            ]);

            return redirect()->back()->with('success', __('Notification template settings updated successfully'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', __('Failed to update notification template settings'));
        }
    }
}