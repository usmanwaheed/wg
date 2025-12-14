<?php

namespace App\Http\Controllers;

use App\Models\Vendor;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class VendorController extends Controller
{
    public function index(Request $request)
    {
        $query = Vendor::where('created_by', createdBy());

        if ($request->has('search') && !empty($request->search)) {
            $query->where(function($q) use ($request) {
                $q->where('name', 'like', '%' . $request->search . '%')
                  ->orWhere('company_name', 'like', '%' . $request->search . '%')
                  ->orWhere('email', 'like', '%' . $request->search . '%')
                  ->orWhere('phone', 'like', '%' . $request->search . '%');
            });
        }

        if ($request->has('sort_field') && !empty($request->sort_field)) {
            $query->orderBy($request->sort_field, $request->sort_direction ?? 'asc');
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $vendors = $query->paginate($request->per_page ?? 10);

        // Get plan limits for company users and staff users
        $authUser = auth()->user();
        $planLimits = null;
        if ($authUser->type === 'company' && $authUser->plan) {
            $currentVendorCount = Vendor::where('created_by', $authUser->id)->count();
            $planLimits = [
                'current_vendors' => $currentVendorCount,
                'max_vendors' => $authUser->plan->total_vendors,
                'can_create' => $currentVendorCount < $authUser->plan->total_vendors
            ];
        }
        // Check for staff users (created by company users)
        elseif ($authUser->type !== 'superadmin' && $authUser->created_by) {
            $companyUser = \App\Models\User::find($authUser->created_by);
            if ($companyUser && $companyUser->type === 'company' && $companyUser->plan) {
                $currentVendorCount = Vendor::where('created_by', $companyUser->id)->count();
                $planLimits = [
                    'current_vendors' => $currentVendorCount,
                    'max_vendors' => $companyUser->plan->total_vendors,
                    'can_create' => $currentVendorCount < $companyUser->plan->total_vendors
                ];
            }
        }

        return Inertia::render('vendors/index', [
            'vendors' => $vendors,
            'planLimits' => $planLimits,
            'filters' => $request->all(['search', 'sort_field', 'sort_direction', 'per_page']),
        ]);
    }

    public function store(Request $request)
    {
        try {
            // Check plan limits for company users
            $authUser = auth()->user();
            if ($authUser->type === 'company' && $authUser->plan) {
                $currentVendorCount = Vendor::where('created_by', $authUser->id)->count();
                $maxVendors = $authUser->plan->total_vendors;
                
                if ($currentVendorCount >= $maxVendors) {
                    return redirect()->back()->with('error', __('Vendor limit exceeded. Your plan allows maximum :max vendors. Please upgrade your plan.', ['max' => $maxVendors]));
                }
            }
            // Check plan limits for staff users (created by company users)
            elseif ($authUser->type !== 'superadmin' && $authUser->created_by) {
                $companyUser = \App\Models\User::find($authUser->created_by);
                if ($companyUser && $companyUser->type === 'company' && $companyUser->plan) {
                    $currentVendorCount = Vendor::where('created_by', $companyUser->id)->count();
                    $maxVendors = $companyUser->plan->total_vendors;
                    
                    if ($currentVendorCount >= $maxVendors) {
                        return redirect()->back()->with('error', __('Vendor limit exceeded. Your company plan allows maximum :max vendors. Please contact your administrator.', ['max' => $maxVendors]));
                    }
                }
            }

            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'company_name' => 'nullable|string|max:255',
                'email' => 'nullable|email|max:255',
                'phone' => 'nullable|string|max:20',
                'tax_number' => 'nullable|string|max:255',
                'billing_address' => 'nullable|string',
                'billing_city' => 'nullable|string|max:255',
                'billing_state' => 'nullable|string|max:255',
                'billing_postal_code' => 'nullable|string|max:20',
                'billing_country' => 'nullable|string|max:255',
                'shipping_address' => 'nullable|string',
                'shipping_city' => 'nullable|string|max:255',
                'shipping_state' => 'nullable|string|max:255',
                'shipping_postal_code' => 'nullable|string|max:20',
                'shipping_country' => 'nullable|string|max:255',
                'same_as_billing' => 'nullable|boolean',
                'status' => 'nullable|in:active,inactive',
                'notes' => 'nullable|string',
            ]);

            $validated['created_by'] = createdBy();
            $validated['status'] = $validated['status'] ?? 'active';

            $vendor = Vendor::create($validated);
            
            // Send notification
            $notificationService = app(NotificationService::class);
            $data = [
                'vendor_name' => $vendor->name,
                'vendor_email' => $vendor->email ?? '',
                'vendor_phone_number' => $vendor->phone ?? '',
                'user_name' => auth()->user()->name ?? auth()->user()->company_name ?? '',
                'app_name' => config('app.name')
            ];
            $notificationService->sendNotification('new_vendor', $data, $vendor->email);
            
            
            // Trigger email notification (non-blocking)
            if (!config('app.is_demo', true)) {
                try {
                    event(new \App\Events\VendorCreated($vendor));
                } catch (\Exception $e) {
                    if (session()->has('email_error')) {
                        return redirect()->back()->with('warning', __('User created successfully, but welcome email failed: ') . session('email_error'));
                    }
                }
            }

            return redirect()->back()->with('success', __('Vendor created successfully.'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to create vendor'));
        }
    }

    public function update(Request $request, $vendorId)
    {
        $vendor = Vendor::where('id', $vendorId)
            ->where('created_by', createdBy())
            ->first();

        if ($vendor) {
            try {
                $validated = $request->validate([
                    'name' => 'required|string|max:255',
                    'company_name' => 'nullable|string|max:255',
                    'email' => 'nullable|email|max:255',
                    'phone' => 'nullable|string|max:20',
                    'tax_number' => 'nullable|string|max:255',
                    'billing_address' => 'nullable|string',
                    'billing_city' => 'nullable|string|max:255',
                    'billing_state' => 'nullable|string|max:255',
                    'billing_postal_code' => 'nullable|string|max:20',
                    'billing_country' => 'nullable|string|max:255',
                    'shipping_address' => 'nullable|string',
                    'shipping_city' => 'nullable|string|max:255',
                    'shipping_state' => 'nullable|string|max:255',
                    'shipping_postal_code' => 'nullable|string|max:20',
                    'shipping_country' => 'nullable|string|max:255',
                    'same_as_billing' => 'nullable|boolean',
                    'status' => 'nullable|in:active,inactive',
                    'notes' => 'nullable|string',
                ]);

                $vendor->update($validated);

                return redirect()->back()->with('success', __('Vendor updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update vendor'));
            }
        } else {
            return redirect()->back()->with('error', __('Vendor Not Found.'));
        }
    }

    public function destroy($vendorId)
    {
        $vendor = Vendor::where('id', $vendorId)
            ->where('created_by', createdBy())
            ->first();

        if ($vendor) {
            try {
                $vendor->delete();
                return redirect()->back()->with('success', __('Vendor deleted successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to delete vendor'));
            }
        } else {
            return redirect()->back()->with('error', __('Vendor Not Found.'));
        }
    }

    public function toggleStatus($vendorId)
    {
        $vendor = Vendor::where('id', $vendorId)
            ->where('created_by', createdBy())
            ->first();

        if ($vendor) {
            try {
                $vendor->status = $vendor->status === 'active' ? 'inactive' : 'active';
                $vendor->save();

                return redirect()->back()->with('success', __('Vendor status updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update vendor status'));
            }
        } else {
            return redirect()->back()->with('error', __('Vendor Not Found.'));
        }
    }
}