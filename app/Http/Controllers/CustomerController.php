<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $query = Customer::where('created_by', createdBy());

        // Handle search
        if ($request->has('search') && !empty($request->search)) {
            $query->where(function($q) use ($request) {
                $q->where('name', 'like', '%' . $request->search . '%')
                  ->orWhere('email', 'like', '%' . $request->search . '%')
                  ->orWhere('phone', 'like', '%' . $request->search . '%');
            });
        }

        // Handle sorting
        if ($request->has('sort_field') && !empty($request->sort_field)) {
            $query->orderBy($request->sort_field, $request->sort_direction ?? 'asc');
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $customers = $query->paginate($request->per_page ?? 10);

        // Get plan limits for company users and staff users
        $authUser = auth()->user();
        $planLimits = null;
        if ($authUser->type === 'company' && $authUser->plan) {
            $currentCustomerCount = Customer::where('created_by', $authUser->id)->count();
            $planLimits = [
                'current_customers' => $currentCustomerCount,
                'max_customers' => $authUser->plan->total_customers,
                'can_create' => $currentCustomerCount < $authUser->plan->total_customers
            ];
        }
        // Check for staff users (created by company users)
        elseif ($authUser->type !== 'superadmin' && $authUser->created_by) {
            $companyUser = \App\Models\User::find($authUser->created_by);
            if ($companyUser && $companyUser->type === 'company' && $companyUser->plan) {
                $currentCustomerCount = Customer::where('created_by', $companyUser->id)->count();
                $planLimits = [
                    'current_customers' => $currentCustomerCount,
                    'max_customers' => $companyUser->plan->total_customers,
                    'can_create' => $currentCustomerCount < $companyUser->plan->total_customers
                ];
            }
        }

        return Inertia::render('customers/index', [
            'customers' => $customers,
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
                $currentCustomerCount = Customer::where('created_by', $authUser->id)->count();
                $maxCustomers = $authUser->plan->total_customers;
                
                if ($currentCustomerCount >= $maxCustomers) {
                    return redirect()->back()->with('error', __('Customer limit exceeded. Your plan allows maximum :max customers. Please upgrade your plan.', ['max' => $maxCustomers]));
                }
            }
            // Check plan limits for staff users (created by company users)
            elseif ($authUser->type !== 'superadmin' && $authUser->created_by) {
                $companyUser = \App\Models\User::find($authUser->created_by);
                if ($companyUser && $companyUser->type === 'company' && $companyUser->plan) {
                    $currentCustomerCount = Customer::where('created_by', $companyUser->id)->count();
                    $maxCustomers = $companyUser->plan->total_customers;
                    
                    if ($currentCustomerCount >= $maxCustomers) {
                        return redirect()->back()->with('error', __('Customer limit exceeded. Your company plan allows maximum :max customers. Please contact your administrator.', ['max' => $maxCustomers]));
                    }
                }
            }

            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'nullable|email|max:255',
                'phone' => 'nullable|string|max:20',
                'date_of_birth' => 'nullable|date',
                'gender' => 'nullable|in:male,female,other',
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

            $customer = Customer::create($validated);
            
            // Fire CustomerCreated event for email notifications
            if (!config('app.is_demo', true)) {
                try {
                    event(new \App\Events\CustomerCreated($customer));
                } catch (\Exception $e) {
                    \Log::error('Customer email notification failed: ' . $e->getMessage());
                }
            }

            return redirect()->back()->with('success', __('Customer created successfully.'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to create customer'));
        }
    }

    public function update(Request $request, $customerId)
    {
        $customer = Customer::where('id', $customerId)
            ->where('created_by', createdBy())
            ->first();

        if ($customer) {
            try {
                $validated = $request->validate([
                    'name' => 'required|string|max:255',
                    'email' => 'nullable|email|max:255',
                    'phone' => 'nullable|string|max:20',
                    'date_of_birth' => 'nullable|date',
                    'gender' => 'nullable|in:male,female,other',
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

                $customer->update($validated);

                return redirect()->back()->with('success', __('Customer updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update customer'));
            }
        } else {
            return redirect()->back()->with('error', __('Customer Not Found.'));
        }
    }

    public function destroy($customerId)
    {
        $customer = Customer::where('id', $customerId)
            ->where('created_by', createdBy())
            ->first();

        if ($customer) {
            try {
                $customer->delete();
                return redirect()->back()->with('success', __('Customer deleted successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to delete customer'));
            }
        } else {
            return redirect()->back()->with('error', __('Customer Not Found.'));
        }
    }

    public function toggleStatus($customerId)
    {
        $customer = Customer::where('id', $customerId)
            ->where('created_by', createdBy())
            ->first();

        if ($customer) {
            try {
                $customer->status = $customer->status === 'active' ? 'inactive' : 'active';
                $customer->save();

                return redirect()->back()->with('success', __('Customer status updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update customer status'));
            }
        } else {
            return redirect()->back()->with('error', __('Customer Not Found.'));
        }
    }
}