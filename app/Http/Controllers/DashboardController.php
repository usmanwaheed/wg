<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Models\User;
use App\Models\Plan;
use App\Models\PlanOrder;
use App\Models\PlanRequest;
use App\Models\Notification;


class DashboardController extends Controller
{
    public function index()
    {
        $user = auth()->user();
        
        // Super admin always gets dashboard
        if ($user->type === 'superadmin' || $user->type === 'super admin') {
            return $this->renderDashboard();
        }
        
        // Check if user has dashboard permission (skip if permission doesn't exist)
        try {
            if ($user->hasPermissionTo('manage-dashboard')) {
                return $this->renderDashboard();
            }
        } catch (\Exception $e) {
            // Permission doesn't exist, continue to dashboard for authenticated users
            return $this->renderDashboard();
        }
        
        // Redirect to first available page
        return $this->redirectToFirstAvailablePage();
    }
    
    public function redirectToFirstAvailablePage()
    {
        $user = auth()->user();
        
        // Define available routes with their permissions
        $routes = [
            ['route' => 'users.index', 'permission' => 'manage-users'],
            ['route' => 'roles.index', 'permission' => 'manage-roles'],

            ['route' => 'plans.index', 'permission' => 'manage-plans'],
            ['route' => 'referral.index', 'permission' => 'manage-referral'],
            ['route' => 'settings.index', 'permission' => 'manage-settings'],
        ];
        
        // Find first available route
        foreach ($routes as $routeData) {
            if ($user->hasPermissionTo($routeData['permission'])) {
                return redirect()->route($routeData['route']);
            }
        }
        
        // If no permissions found, logout user
        auth()->logout();
        return redirect()->route('login')->with('error', __('No access permissions found.'));
    }
    
    private function renderDashboard()
    {
        $user = auth()->user();
        
        if ($user->type === 'superadmin' || $user->type === 'super admin') {
            return $this->renderSuperAdminDashboard();
        } else {
            return $this->renderCompanyDashboard();
        }
    }
    
    private function renderSuperAdminDashboard()
    {
        // Get system-wide statistics
        $totalCompanies = User::where('type', 'company')->count();
        $totalRevenue = PlanOrder::where('status', 'approved')->sum('final_price') ?? 0;
        $activePlans = Plan::where('is_plan_enable', 1)->count();
        $pendingRequests = PlanRequest::where('status', 'pending')->count();
        
        // Calculate monthly growth for companies
        $currentMonthCompanies = User::where('type', 'company')
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->count();
        $previousMonthCompanies = User::where('type', 'company')
            ->whereMonth('created_at', now()->subMonth()->month)
            ->whereYear('created_at', now()->subMonth()->year)
            ->count();
        $monthlyGrowth = $previousMonthCompanies > 0 
            ? round((($currentMonthCompanies - $previousMonthCompanies) / $previousMonthCompanies) * 100, 1)
            : ($currentMonthCompanies > 0 ? 100 : 0);
        
        $dashboardData = [
            'stats' => [
                'totalCompanies' => $totalCompanies,
                'totalRevenue' => $totalRevenue,
                'activePlans' => $activePlans,
                'pendingRequests' => $pendingRequests,
                'monthlyGrowth' => $monthlyGrowth,
            ],
            'recentActivity' => $this->getRecentActivity(),
            'topPlans' => Plan::withCount('users')
                ->orderBy('users_count', 'desc')
                ->take(3)
                ->get()
                ->map(function ($plan) {
                    return [
                        'name' => $plan->name,
                        'subscribers' => $plan->users_count,
                        'revenue' => $plan->users_count * $plan->price,
                    ];
                })
        ];

        return Inertia::render('superadmin/dashboard', [
            'dashboardData' => $dashboardData
        ]);
    }
    
    private function getRecentActivity()
    {
        $activities = collect();
        
        // Get recent companies
        $recentCompanies = User::where('type', 'company')
            ->orderBy('created_at', 'desc')
            ->limit(3)
            ->get()
            ->map(function ($user) {
                return [
                    'id' => $user->id,
                    'type' => 'company',
                    'message' => 'New company registered: ' . $user->name,
                    'time' => $user->created_at->diffForHumans(),
                    'status' => 'success'
                ];
            });
        
        // Get recent plan requests
        $recentRequests = PlanRequest::orderBy('created_at', 'desc')
            ->limit(3)
            ->get()
            ->map(function ($request) {
                return [
                    'id' => $request->id,
                    'type' => 'plan',
                    'message' => 'Plan upgrade request',
                    'time' => $request->created_at->diffForHumans(),
                    'status' => $request->status === 'pending' ? 'warning' : 'success'
                ];
            });
        
        // Get recent payments
        $recentPayments = PlanOrder::where('status', 'approved')
            ->orderBy('created_at', 'desc')
            ->limit(3)
            ->get()
            ->map(function ($order) {
                return [
                    'id' => $order->id,
                    'type' => 'payment',
                    'message' => 'Payment received: $' . number_format($order->final_price, 2),
                    'time' => $order->created_at->diffForHumans(),
                    'status' => 'success'
                ];
            });
        
        $activities = $activities->concat($recentCompanies)
            ->concat($recentRequests)
            ->concat($recentPayments)
            ->sortByDesc('id')
            ->take(3)
            ->values();
        
        // If no dynamic data, return static fallback
        if ($activities->isEmpty()) {
            return [
                ['id' => 1, 'type' => 'company', 'message' => 'New company registered', 'time' => '2 hours ago', 'status' => 'success'],
                ['id' => 2, 'type' => 'plan', 'message' => 'Plan upgrade request', 'time' => '4 hours ago', 'status' => 'warning'],
                ['id' => 3, 'type' => 'payment', 'message' => 'Payment received', 'time' => '6 hours ago', 'status' => 'success'],
            ];
        }
        
        return $activities->toArray();
    }
    
    private function renderCompanyDashboard()
    {
        $user = auth()->user();
        
        // Get POS statistics
        $totalProducts = \App\Models\Product::where('created_by', $user->id)->count();
        $totalSales = \App\Models\Sale::where('created_by', $user->id)->sum('total_amount') ?? 0;
        $totalCustomers = \App\Models\Customer::where('created_by', $user->id)->count();
        
        // Calculate monthly growth
        $currentMonthSales = \App\Models\Sale::where('created_by', $user->id)
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->sum('total_amount') ?? 0;
        $previousMonthSales = \App\Models\Sale::where('created_by', $user->id)
            ->whereMonth('created_at', now()->subMonth()->month)
            ->whereYear('created_at', now()->subMonth()->year)
            ->sum('total_amount') ?? 0;
        $monthlyGrowth = $previousMonthSales > 0 
            ? round((($currentMonthSales - $previousMonthSales) / $previousMonthSales) * 100, 1)
            : ($currentMonthSales > 0 ? 100 : 0);
        
        // Get total purchases, today sales, today purchases, total expenses, total vendors, and out of stock items
        $totalPurchases = \App\Models\Purchase::where('created_by', $user->id)->sum('total_amount') ?? 0;
        $todaySales = \App\Models\Sale::where('created_by', $user->id)
            ->whereDate('created_at', now())
            ->sum('total_amount') ?? 0;
        $todayPurchases = \App\Models\Purchase::where('created_by', $user->id)
            ->whereDate('created_at', now())
            ->sum('total_amount') ?? 0;
        $totalExpenses = \App\Models\Expense::where('created_by', $user->id)->sum('amount') ?? 0;
        $totalVendors = \App\Models\Vendor::where('created_by', $user->id)->count();
        $outOfStockItems = \App\Models\Product::where('created_by', $user->id)
            ->where('stock_quantity', 0)
            ->count();
        $lowStockItems = \App\Models\Product::where('created_by', $user->id)
            ->where('stock_quantity', '>', 0)
            ->whereRaw('stock_quantity <= min_stock_level')
            ->count();
        
        // Get monthly purchases
        $monthlyPurchases = \App\Models\Purchase::where('created_by', $user->id)
            ->whereMonth('created_at', now()->month)
            ->whereYear('created_at', now()->year)
            ->sum('total_amount') ?? 0;
        
        // Get last 10 days data
        if (config('app.is_demo') !== true) {
            $last10DaysData = [];
            for ($i = 9; $i >= 0; $i--) {
                $date = now()->subDays($i);
                $dayName = $date->format('M d');   
                $daySales = \App\Models\Sale::where('created_by', $user->id)
                    ->whereDate('created_at', $date)
                    ->sum('total_amount') ?? 0;
                $dayPurchases = \App\Models\Purchase::where('created_by', $user->id)
                    ->whereDate('created_at', $date)
                    ->sum('total_amount') ?? 0;
                $last10DaysData[] = [
                    'date' => $dayName,
                    'sales' => $daySales,
                    'purchases' => $dayPurchases,
                ];
            }
        }else{
            $last10DaysData = [];
            for ($i = 9; $i >= 0; $i--) {
                $date = now()->subDays($i);
                $dayName = $date->format('M d');
                $staticAmounts = [1200, 1450, 1100, 1800, 2100, 1650, 1900, 2300, 1750, 2500];
                $staticPurchases = [800, 950, 700, 1200, 1400, 1100, 1300, 1600, 1150, 1800];
                $last10DaysData[] = [
                    'date' => $dayName,
                    'sales' => $staticAmounts[9 - $i],
                    'purchases' => $staticPurchases[9 - $i],
                ];
            }
        }
        
        // Get recent transactions
        $recentSales = \App\Models\Sale::where('created_by', $user->id)
            ->orderBy('created_at', 'desc')
            ->limit(3)
            ->get()
            ->map(function ($sale) {
                return [
                    'type' => 'sale',
                    'reference' => $sale->sale_number,
                    'amount' => $sale->total_amount,
                    'date' => $sale->created_at,
                ];
            });
        
        $recentPurchases = \App\Models\Purchase::where('created_by', $user->id)
            ->orderBy('created_at', 'desc')
            ->limit(3)
            ->get()
            ->map(function ($purchase) {
                return [
                    'type' => 'purchase',
                    'reference' => $purchase->purchase_number,
                    'amount' => $purchase->total_amount,
                    'date' => $purchase->created_at,
                ];
            });
        
        $recentTransactions = $recentSales->concat($recentPurchases)
            ->sortByDesc('date')
            ->take(6)
            ->values();
        
        // Get storage usage data
        $storageUsedBytes = $user->getStorageUsage();
        $currentPlan = $user->getCurrentPlan();
        $planStorageLimit = $currentPlan ? $currentPlan->storage_limit : 5; // Default 5GB
        $storageUsagePercentage = $user->getStorageUsagePercentage();
        
        // Get active notifications
        $activeNotifications = Notification::where('created_by', $user->id)
            ->currentlyActive()
            ->orderBy('created_at', 'desc')
            ->get();

        $dashboardData = [
            'stats' => [
                'totalProducts' => $totalProducts,
                'totalSales' => $totalSales,
                'totalPurchases' => $totalPurchases,
                'totalCustomers' => $totalCustomers,
                'monthlyGrowth' => $monthlyGrowth,
                'monthlySales' => $currentMonthSales,
                'monthlyPurchases' => $monthlyPurchases,
                'todaySales' => $todaySales,
                'todayPurchases' => $todayPurchases,
                'totalExpenses' => $totalExpenses,
                'totalVendors' => $totalVendors,
                'outOfStockItems' => $outOfStockItems,
                'lowStockItems' => $lowStockItems,
                'last10DaysData' => $last10DaysData,
                'recentTransactions' => $recentTransactions,
                'storageUsedBytes' => $storageUsedBytes,
                'planStorageLimit' => $planStorageLimit,
                'storageUsagePercentage' => $storageUsagePercentage,
            ],
            'notifications' => $activeNotifications
        ];

        return Inertia::render('dashboard', [
            'dashboardData' => $dashboardData
        ]);
    }
}