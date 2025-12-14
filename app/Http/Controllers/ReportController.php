<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Models\Product;
use App\Models\Customer;
use App\Models\Purchase;
use App\Models\Expense;
use App\Models\Tax;
use App\Models\SaleItem;
use App\Models\PurchaseItem;
use App\Models\Category;
use App\Models\Brand;
use App\Models\ExpenseCategory;
use App\Models\Branch;
use App\Models\CashRegister;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use Inertia\Inertia;

class ReportController extends Controller
{
    public function salesReport(Request $request)
    {
        $user = auth()->user();
        $dateFrom = $request->get('date_from', now()->startOfMonth()->format('Y-m-d'));
        $dateTo = $request->get('date_to', now()->format('Y-m-d'));
        $branchId = $request->get('branch_id');
        $cashRegisterId = $request->get('cash_register_id');
        $customerId = $request->get('customer_id');
        $chartView = $request->get('chart_view', 'daily'); // daily or monthly

        // Base query
        $query = Sale::where('created_by', createdBy())
            ->whereBetween('sale_date', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
            ->where('status', 'completed');

        if ($branchId) {
            $query->where('branch_id', $branchId);
        }

        if ($cashRegisterId) {
            $query->where('cash_register_id', $cashRegisterId);
        }

        if ($customerId) {
            $query->where('customer_id', $customerId);
        }

        // Summary statistics
        $totalSales = $query->sum('total_amount');
        $totalTransactions = $query->count();
        $avgTransactionValue = $totalTransactions > 0 ? $totalSales / $totalTransactions : 0;

        // Chart data based on view type
        if ($chartView === 'monthly') {
            $chartData = $query->clone()
                ->select(
                    DB::raw('DATE_FORMAT(sale_date, "%Y-%m") as period'),
                    DB::raw('SUM(total_amount) as total'),
                    DB::raw('COUNT(*) as transactions')
                )
                ->groupBy(DB::raw('DATE_FORMAT(sale_date, "%Y-%m")'))
                ->orderBy('period')
                ->get();
        } else {
            $chartData = $query->clone()
                ->select(
                    DB::raw('DATE(sale_date) as period'),
                    DB::raw('SUM(total_amount) as total'),
                    DB::raw('COUNT(*) as transactions')
                )
                ->groupBy(DB::raw('DATE(sale_date)'))
                ->orderBy('period')
                ->get();
        }

        // Top products with filters applied
        $topProductsQuery = DB::table('sale_items')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->where('sales.created_by', createdBy())
            ->whereBetween('sales.sale_date', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
            ->where('sales.status', 'completed');

        if ($branchId) {
            $topProductsQuery->where('sales.branch_id', $branchId);
        }

        if ($cashRegisterId) {
            $topProductsQuery->where('sales.cash_register_id', $cashRegisterId);
        }

        if ($customerId) {
            $topProductsQuery->where('sales.customer_id', $customerId);
        }

        $topProducts = $topProductsQuery
            ->select(
                'products.name',
                DB::raw('SUM(sale_items.quantity) as total_quantity'),
                DB::raw('SUM(COALESCE(sale_items.line_total, sale_items.quantity * sale_items.unit_price)) as total_revenue')
            )
            ->groupBy('products.id', 'products.name')
            ->orderBy('total_revenue', 'desc')
            ->limit(10)
            ->get();

        // Get branches and cash registers for dropdowns
        $branches = Branch::where('created_by', createdBy())
            ->where('status', 1)
            ->select('id', 'name')
            ->get();

        $cashRegisters = CashRegister::where('created_by', createdBy())
            ->where('status', 1)
            ->with('branch:id,name')
            ->select('id', 'name', 'branch_id')
            ->get();

        $customers = \App\Models\Customer::where('created_by', createdBy())
            ->where('status', 1)
            ->select('id', 'name')
            ->get();

        return Inertia::render('reports/sales', [
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'branch_id' => $branchId,
                'cash_register_id' => $cashRegisterId,
                'customer_id' => $customerId,
                'chart_view' => $chartView,
            ],
            'summary' => [
                'total_sales' => $totalSales,
                'total_transactions' => $totalTransactions,
                'avg_transaction_value' => $avgTransactionValue,
            ],
            'chartData' => $chartData,
            'topProducts' => $topProducts,
            'branches' => $branches,
            'cashRegisters' => $cashRegisters,
            'customers' => $customers,
        ]);
    }

    public function financialReport(Request $request)
    {
        try {
            $dateFrom = $request->get('date_from', now()->startOfMonth()->format('Y-m-d'));
            $dateTo = $request->get('date_to', now()->format('Y-m-d'));
            $branchId = $request->get('branch_id');
            $chartView = $request->get('chart_view', 'daily');

            // Sales data
            $salesQuery = Sale::where('created_by', createdBy())
                ->whereBetween('sale_date', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
                ->where('status', 'completed');
            
            if ($branchId) {
                $salesQuery->where('branch_id', $branchId);
            }

            $totalRevenue = (float) $salesQuery->sum('total_amount');
            $totalTax = (float) $salesQuery->sum('tax_amount');
            $totalDiscount = (float) $salesQuery->sum('discount_amount');

            // Expenses data
            $expensesQuery = Expense::where('created_by', createdBy())
                ->whereBetween('expense_date', [$dateFrom, $dateTo])
                ->where('status', 'approved');
            
            if ($branchId) {
                $expensesQuery->where('branch_id', $branchId);
            }

            $totalExpenses = (float) $expensesQuery->sum('amount');

            // Purchase costs
            $purchaseCosts = (float) Purchase::where('created_by', createdBy())
                ->whereBetween('purchase_date', [$dateFrom, $dateTo])
                ->where('status', 'received')
                ->sum('total_amount');

            // Calculations
            $grossProfit = $totalRevenue - $purchaseCosts;
            $netProfit = $grossProfit - $totalExpenses;
            $profitMargin = $totalRevenue > 0 ? ($netProfit / $totalRevenue) * 100 : 0;

            // Chart data based on view type
            if ($chartView === 'monthly') {
                $monthlyData = $salesQuery->clone()
                    ->select(
                        DB::raw('DATE_FORMAT(sale_date, "%Y-%m") as month'),
                        DB::raw('SUM(total_amount) as revenue'),
                        DB::raw('COUNT(*) as transactions')
                    )
                    ->groupBy(DB::raw('DATE_FORMAT(sale_date, "%Y-%m")'))
                    ->orderBy('month')
                    ->get();
            } else {
                $monthlyData = $salesQuery->clone()
                    ->select(
                        DB::raw('DATE(sale_date) as month'),
                        DB::raw('SUM(total_amount) as revenue'),
                        DB::raw('COUNT(*) as transactions')
                    )
                    ->groupBy(DB::raw('DATE(sale_date)'))
                    ->orderBy('month')
                    ->get();
            }

            // Simple expense breakdown without joins
            $expensesByCategory = collect([
                ['name' => 'Total Expenses', 'total' => $totalExpenses]
            ]);

            return Inertia::render('reports/financial', [
                'filters' => [
                    'date_from' => $dateFrom,
                    'date_to' => $dateTo,
                    'branch_id' => $branchId,
                    'chart_view' => $chartView,
                ],
                'summary' => [
                    'total_revenue' => $totalRevenue,
                    'total_expenses' => $totalExpenses,
                    'purchase_costs' => $purchaseCosts,
                    'gross_profit' => $grossProfit,
                    'net_profit' => $netProfit,
                    'profit_margin' => $profitMargin,
                    'total_tax' => $totalTax,
                    'total_discount' => $totalDiscount,
                ],
                'monthlyData' => $monthlyData,
                'expensesByCategory' => $expensesByCategory,
            ]);
        } catch (\Exception $e) {
            \Log::error('Financial Report Error: ' . $e->getMessage());
            return back()->withErrors(['error' => 'Unable to load financial report']);
        }
    }

    public function inventoryReport(Request $request)
    {
        $categoryId = $request->get('category_id');
        $brandId = $request->get('brand_id');
        $stockFilter = $request->get('stock_filter');

        $query = Product::where('created_by', createdBy())
            ->with(['category', 'brand', 'unit']);

        if ($categoryId) {
            $query->where('category_id', $categoryId);
        }

        if ($brandId) {
            $query->where('brand_id', $brandId);
        }

        if ($stockFilter === 'low_stock') {
            $query->where('stock_quantity', '>', 0)
                  ->whereRaw('stock_quantity <= min_stock_level');
        } elseif ($stockFilter === 'out_of_stock') {
            $query->where('stock_quantity', 0);
        }

        $products = $query->get();

        $totalProducts = $products->count();
        $totalStockValue = $products->sum(function ($product) {
            return $product->stock_quantity * $product->purchase_price;
        });
        $lowStockItems = $products->filter(function ($product) {
            return $product->stock_quantity > 0 && $product->stock_quantity <= $product->min_stock_level;
        })->count();
        $outOfStockItems = $products->where('stock_quantity', 0)->count();

        $topSellingProducts = DB::table('sale_items')
            ->join('sales', 'sale_items.sale_id', '=', 'sales.id')
            ->join('products', 'sale_items.product_id', '=', 'products.id')
            ->where('sales.created_by', createdBy())
            ->where('sales.sale_date', '>=', now()->subDays(30))
            ->where('sales.status', 'completed')
            ->select(
                'products.name',
                'products.sku',
                DB::raw('SUM(sale_items.quantity) as total_sold'),
                DB::raw('SUM(sale_items.quantity * sale_items.unit_price) as total_revenue')
            )
            ->groupBy('products.id', 'products.name', 'products.sku')
            ->orderBy('total_sold', 'desc')
            ->limit(10)
            ->get();

        // Get categories and brands for dropdowns
        $categories = Category::where('created_by', createdBy())
            ->where('status', 1)
            ->select('id', 'name')
            ->get();
            
        $brands = Brand::where('created_by', createdBy())
            ->where('status', 1)
            ->select('id', 'name')
            ->get();

        return Inertia::render('reports/inventory', [
            'filters' => [
                'category_id' => $categoryId,
                'brand_id' => $brandId,
                'stock_filter' => $stockFilter,
            ],
            'summary' => [
                'total_products' => $totalProducts,
                'total_stock_value' => $totalStockValue,
                'low_stock_items' => $lowStockItems,
                'out_of_stock_items' => $outOfStockItems,
            ],
            'products' => $products,
            'topSellingProducts' => $topSellingProducts,
            'categories' => $categories,
            'brands' => $brands,
        ]);
    }

    public function customerAnalytics(Request $request)
    {
        $dateFrom = $request->get('date_from', now()->startOfMonth()->format('Y-m-d'));
        $dateTo = $request->get('date_to', now()->format('Y-m-d'));
        $chartView = $request->get('chart_view', 'daily');

        $totalCustomers = Customer::where('created_by', createdBy())->count();
        $newCustomers = Customer::where('created_by', createdBy())
            ->whereBetween('created_at', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
            ->count();

        // Calculate repeat customers (customers with more than 1 sale in date range)
        $repeatCustomers = DB::table('sales')
            ->where('created_by', createdBy())
            ->whereBetween('sale_date', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
            ->where('status', 'completed')
            ->select('customer_id', DB::raw('COUNT(*) as order_count'))
            ->groupBy('customer_id')
            ->havingRaw('COUNT(*) > 1')
            ->get()
            ->count();

        $topCustomers = DB::table('sales')
            ->join('customers', 'sales.customer_id', '=', 'customers.id')
            ->where('sales.created_by', createdBy())
            ->whereBetween('sales.sale_date', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
            ->where('sales.status', 'completed')
            ->select(
                'customers.name',
                'customers.email',
                'customers.phone',
                DB::raw('COUNT(sales.id) as total_orders'),
                DB::raw('SUM(sales.total_amount) as total_spent'),
                DB::raw('AVG(sales.total_amount) as avg_order_value')
            )
            ->groupBy('customers.id', 'customers.name', 'customers.email', 'customers.phone')
            ->orderBy('total_spent', 'desc')
            ->limit(10)
            ->get();

        // Chart data based on view type
        if ($chartView === 'monthly') {
            $customerAcquisition = Customer::where('created_by', createdBy())
                ->whereBetween('created_at', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
                ->select(
                    DB::raw('DATE_FORMAT(created_at, "%Y-%m") as date'),
                    DB::raw('COUNT(*) as new_customers')
                )
                ->groupBy(DB::raw('DATE_FORMAT(created_at, "%Y-%m")'))
                ->orderBy('date')
                ->get();
        } else {
            $customerAcquisition = Customer::where('created_by', createdBy())
                ->whereBetween('created_at', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
                ->select(
                    DB::raw('DATE(created_at) as date'),
                    DB::raw('COUNT(*) as new_customers')
                )
                ->groupBy('date')
                ->orderBy('date')
                ->get();
        }

        return Inertia::render('reports/customer-analytics', [
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'chart_view' => $chartView,
            ],
            'summary' => [
                'total_customers' => $totalCustomers,
                'new_customers' => $newCustomers,
                'repeat_customers' => $repeatCustomers,
            ],
            'topCustomers' => $topCustomers,
            'customerAcquisition' => $customerAcquisition,
        ]);
    }

    public function taxReport(Request $request)
    {
        $dateFrom = $request->get('date_from', now()->startOfMonth()->format('Y-m-d'));
        $dateTo = $request->get('date_to', now()->format('Y-m-d'));
        $branchId = $request->get('branch_id');
        $cashRegisterId = $request->get('cash_register_id');

        $salesQuery = Sale::where('created_by', createdBy())
            ->whereBetween('sale_date', [$dateFrom . ' 00:00:00', $dateTo . ' 23:59:59'])
            ->where('status', 'completed');

        if ($branchId) {
            $salesQuery->where('branch_id', $branchId);
        }

        if ($cashRegisterId) {
            $salesQuery->where('cash_register_id', $cashRegisterId);
        }

        $totalTaxCollected = $salesQuery->sum('tax_amount');
        $totalSalesAmount = $salesQuery->sum('total_amount');
        $totalSubtotal = $salesQuery->sum('subtotal');
        $avgTaxRate = $totalSubtotal > 0 ? ($totalTaxCollected / $totalSubtotal) * 100 : 0;

        $dailyTaxCollection = $salesQuery->clone()
            ->select(
                DB::raw('DATE(sale_date) as date'),
                DB::raw('SUM(tax_amount) as tax_collected'),
                DB::raw('SUM(total_amount) as total_sales')
            )
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        // Get branches and cash registers for dropdowns
        $branches = Branch::where('created_by', createdBy())
            ->where('status', 1)
            ->select('id', 'name')
            ->get();

        $cashRegisters = CashRegister::where('created_by', createdBy())
            ->where('status', 1)
            ->with('branch:id,name')
            ->select('id', 'name', 'branch_id')
            ->get();

        return Inertia::render('reports/tax', [
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'branch_id' => $branchId,
                'cash_register_id' => $cashRegisterId,
            ],
            'summary' => [
                'total_tax_collected' => $totalTaxCollected,
                'total_sales_amount' => $totalSalesAmount,
                'avg_tax_rate' => $avgTaxRate,
            ],
            'dailyTaxCollection' => $dailyTaxCollection,
            'branches' => $branches,
            'cashRegisters' => $cashRegisters,
        ]);
    }

    public function purchaseReport(Request $request)
    {
        $dateFrom = $request->get('date_from', now()->startOfMonth()->format('Y-m-d'));
        $dateTo = $request->get('date_to', now()->format('Y-m-d'));
        $vendorId = $request->get('vendor_id');
        $status = $request->get('status');

        $query = Purchase::where('created_by', createdBy())
            ->whereBetween('purchase_date', [$dateFrom, $dateTo])
            ->with(['vendor', 'items.product']);

        if ($vendorId) {
            $query->where('vendor_id', $vendorId);
        }

        if ($status) {
            $query->where('status', $status);
        }

        $purchases = $query->get();

        // Get vendors for dropdown
        $vendors = \App\Models\Vendor::where('created_by', createdBy())
            ->where('status', 1)
            ->select('id', 'name')
            ->get();

        $totalPurchases = $purchases->count();
        $totalAmount = $purchases->sum('total_amount');
        $avgPurchaseValue = $totalPurchases > 0 ? $totalAmount / $totalPurchases : 0;

        $statusBreakdown = Purchase::where('created_by', createdBy())
            ->whereBetween('purchase_date', [$dateFrom, $dateTo])
            ->select('status', DB::raw('COUNT(*) as count'), DB::raw('SUM(total_amount) as total'))
            ->groupBy('status')
            ->get();

        // Chart data based on view type
        $chartView = $request->get('chart_view', 'daily');
        if ($chartView === 'monthly') {
            $monthlyTrend = $query->clone()
                ->select(
                    DB::raw('DATE_FORMAT(purchase_date, "%Y-%m") as month'),
                    DB::raw('COUNT(*) as purchase_count'),
                    DB::raw('SUM(total_amount) as total_amount')
                )
                ->groupBy(DB::raw('DATE_FORMAT(purchase_date, "%Y-%m")'))
                ->orderBy('month')
                ->get();
        } else {
            $monthlyTrend = $query->clone()
                ->select(
                    DB::raw('DATE(purchase_date) as month'),
                    DB::raw('COUNT(*) as purchase_count'),
                    DB::raw('SUM(total_amount) as total_amount')
                )
                ->groupBy(DB::raw('DATE(purchase_date)'))
                ->orderBy('month')
                ->get();
        }

        return Inertia::render('reports/purchase', [
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'vendor_id' => $vendorId,
                'status' => $status,
                'chart_view' => $chartView,
            ],
            'summary' => [
                'total_purchases' => $totalPurchases,
                'total_amount' => $totalAmount,
                'avg_purchase_value' => $avgPurchaseValue,
            ],
            'purchases' => $purchases,
            'monthlyTrend' => $monthlyTrend,
            'vendors' => $vendors,
        ]);
    }

    public function expenseReport(Request $request)
    {
        try {
            $dateFrom = $request->get('date_from', now()->startOfMonth()->format('Y-m-d'));
            $dateTo = $request->get('date_to', now()->format('Y-m-d'));
            $categoryId = $request->get('category_id');
            $branchId = $request->get('branch_id');
            $status = $request->get('status');

            $query = Expense::where('created_by', createdBy())
                ->whereBetween('expense_date', [$dateFrom, $dateTo])
                ->with(['expenseCategory', 'branch']);

            if ($categoryId) {
                $query->where('expense_category_id', $categoryId);
            }

            if ($branchId) {
                $query->where('branch_id', $branchId);
            }

            if ($status) {
                $query->where('status', $status);
            }

            $expenses = $query->get();

            // Get categories and branches for dropdowns
            $categories = \App\Models\ExpenseCategory::where('created_by', createdBy())
                ->where('status', 1)
                ->select('id', 'name')
                ->get();

            $branches = \App\Models\Branch::where('created_by', createdBy())
                ->where('status', 1)
                ->select('id', 'name')
                ->get();

            $totalExpenses = $expenses->count();
            $totalAmount = (float) $expenses->sum('amount');
            $approvedAmount = (float) $expenses->where('status', 'approved')->sum('amount');
            $pendingAmount = (float) $expenses->where('status', 'pending')->sum('amount');

            // Simple category breakdown
            $categoryBreakdown = collect([
                ['name' => 'All Categories', 'expense_count' => $totalExpenses, 'total_amount' => $totalAmount]
            ]);

            // Chart data based on view type
            $chartView = $request->get('chart_view', 'daily');
            if ($chartView === 'monthly') {
                $monthlyTrend = $query->clone()
                    ->select(
                        DB::raw('DATE_FORMAT(expense_date, "%Y-%m") as month'),
                        DB::raw('COUNT(*) as expense_count'),
                        DB::raw('SUM(amount) as total_amount')
                    )
                    ->groupBy(DB::raw('DATE_FORMAT(expense_date, "%Y-%m")'))
                    ->orderBy('month')
                    ->get();
            } else {
                $monthlyTrend = $query->clone()
                    ->select(
                        DB::raw('DATE(expense_date) as month'),
                        DB::raw('COUNT(*) as expense_count'),
                        DB::raw('SUM(amount) as total_amount')
                    )
                    ->groupBy(DB::raw('DATE(expense_date)'))
                    ->orderBy('month')
                    ->get();
            }

            // Status breakdown
            $statusBreakdown = Expense::where('created_by', createdBy())
                ->whereBetween('expense_date', [$dateFrom, $dateTo])
                ->select('status', DB::raw('COUNT(*) as count'), DB::raw('SUM(amount) as total'))
                ->groupBy('status')
                ->get();

            return Inertia::render('reports/expense', [
                'filters' => [
                    'date_from' => $dateFrom,
                    'date_to' => $dateTo,
                    'category_id' => $categoryId,
                    'branch_id' => $branchId,
                    'status' => $status,
                    'chart_view' => $chartView,
                ],
                'summary' => [
                    'total_expenses' => $totalExpenses,
                    'total_amount' => $totalAmount,
                    'approved_amount' => $approvedAmount,
                    'pending_amount' => $pendingAmount,
                ],
                'expenses' => $expenses,
                'categoryBreakdown' => $categoryBreakdown,
                'monthlyTrend' => $monthlyTrend,
                'statusBreakdown' => $statusBreakdown,
                'categories' => $categories,
                'branches' => $branches,
            ]);
        } catch (\Exception $e) {
            \Log::error('Expense Report Error: ' . $e->getMessage());
            return back()->withErrors(['error' => 'Unable to load expense report']);
        }
    }

    public function vendorReport(Request $request)
    {
        $dateFrom = $request->get('date_from', now()->startOfMonth()->format('Y-m-d'));
        $dateTo = $request->get('date_to', now()->format('Y-m-d'));
        $vendorId = $request->get('vendor_id');
        $chartView = $request->get('chart_view', 'daily');

        // Base query for purchases
        $purchaseQuery = Purchase::where('created_by', createdBy())
            ->whereBetween('purchase_date', [$dateFrom, $dateTo]);

        if ($vendorId) {
            $purchaseQuery->where('vendor_id', $vendorId);
        }

        // Summary statistics
        $totalVendors = \App\Models\Vendor::where('created_by', createdBy())->where('status', 1)->count();
        $totalPurchaseAmount = $purchaseQuery->sum('total_amount');
        $totalOrders = $purchaseQuery->count();
        $avgOrderValue = $totalOrders > 0 ? $totalPurchaseAmount / $totalOrders : 0;

        // Chart data based on view type
        if ($chartView === 'monthly') {
            $chartData = $purchaseQuery->clone()
                ->select(
                    DB::raw('DATE_FORMAT(purchase_date, "%Y-%m") as period'),
                    DB::raw('SUM(total_amount) as total'),
                    DB::raw('COUNT(*) as orders')
                )
                ->groupBy(DB::raw('DATE_FORMAT(purchase_date, "%Y-%m")'))
                ->orderBy('period')
                ->get();
        } else {
            $chartData = $purchaseQuery->clone()
                ->select(
                    DB::raw('DATE(purchase_date) as period'),
                    DB::raw('SUM(total_amount) as total'),
                    DB::raw('COUNT(*) as orders')
                )
                ->groupBy(DB::raw('DATE(purchase_date)'))
                ->orderBy('period')
                ->get();
        }

        // Top vendors by purchase amount
        $topVendorsQuery = DB::table('purchases')
            ->join('vendors', 'purchases.vendor_id', '=', 'vendors.id')
            ->where('purchases.created_by', createdBy())
            ->whereBetween('purchases.purchase_date', [$dateFrom, $dateTo]);

        if ($vendorId) {
            $topVendorsQuery->where('purchases.vendor_id', $vendorId);
        }

        $topVendors = $topVendorsQuery
            ->select(
                'vendors.name',
                'vendors.email',
                'vendors.phone',
                DB::raw('COUNT(purchases.id) as total_orders'),
                DB::raw('SUM(purchases.total_amount) as total_purchase_amount'),
                DB::raw('AVG(purchases.total_amount) as avg_order_value'),
                DB::raw('MAX(purchases.purchase_date) as last_order_date')
            )
            ->groupBy('vendors.id', 'vendors.name', 'vendors.email', 'vendors.phone')
            ->orderBy('total_purchase_amount', 'desc')
            ->limit(10)
            ->get();

        // Get vendors for dropdown
        $vendors = \App\Models\Vendor::where('created_by', createdBy())
            ->where('status', 1)
            ->select('id', 'name')
            ->get();

        return Inertia::render('reports/vendor', [
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'vendor_id' => $vendorId,
                'chart_view' => $chartView,
            ],
            'summary' => [
                'total_vendors' => $totalVendors,
                'total_purchase_amount' => $totalPurchaseAmount,
                'total_orders' => $totalOrders,
                'avg_order_value' => $avgOrderValue,
            ],
            'chartData' => $chartData,
            'topVendors' => $topVendors,
            'vendors' => $vendors,
        ]);
    }
}