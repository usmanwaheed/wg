<?php

namespace App\Http\Controllers;

use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Product;
use App\Models\Customer;
use App\Models\CashRegister;
use App\Models\PosSession;
use App\Models\Setting;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Carbon\Carbon;

class SaleController extends Controller
{
    public function store(Request $request)
    {
        try {
            $request->validate([
                'customer_id' => 'required|exists:customers,id',
                'cash_register_id' => 'required|exists:cash_registers,id',
                'items' => 'required|array|min:1',
                'items.*.product_id' => 'required|exists:products,id',
                'items.*.quantity' => 'required|integer|min:1',
                'items.*.unit_price' => 'required|numeric|min:0',
                'payment_method' => ['required', Rule::in(['cash', 'card', 'digital_wallet', 'bank_transfer', 'mixed'])],
                'paid_amount' => 'required|numeric|min:0',
                'discount_amount' => 'nullable|numeric|min:0',
            ]);

            return DB::transaction(function () use ($request) {
                $user = auth()->user();
                
                // Ensure cash register belongs to the company
                $cashRegister = CashRegister::where('created_by', createdBy())
                    ->findOrFail($request->cash_register_id);
                
                // Ensure customer belongs to the company
                $customer = Customer::where('created_by', createdBy())
                    ->findOrFail($request->customer_id);
                
                // Validate stock availability and ensure products belong to company
                foreach ($request->items as $item) {
                    $product = Product::where('created_by', createdBy())
                        ->findOrFail($item['product_id']);
                    if ($product->stock_quantity < $item['quantity']) {
                        throw new \Exception(__('Insufficient stock for product') . ": {$product->name}");
                    }
                }

                // Calculate totals
                $subtotal = 0;
                $totalTax = 0;
                $saleItems = [];

                foreach ($request->items as $item) {
                    $product = Product::where('created_by', createdBy())
                        ->with('taxes')->findOrFail($item['product_id']);
                    $lineSubtotal = $item['quantity'] * $item['unit_price'];
                    
                    // Calculate tax for this line item
                    $lineTax = 0;
                    foreach ($product->taxes as $tax) {
                        if ($tax->type === 'percentage') {
                            $lineTax += ($lineSubtotal * $tax->rate / 100);
                        } else { // fixed
                            $lineTax += ($tax->rate * $item['quantity']);
                        }
                    }

                    $lineTotal = $lineSubtotal + $lineTax;
                    $subtotal += $lineSubtotal;
                    $totalTax += $lineTax;

                    // Calculate combined tax rate for display (percentage taxes only)
                    $displayTaxRate = $product->taxes->where('type', 'percentage')->sum('rate');
                    
                    $saleItems[] = [
                        'product_id' => $product->id,
                        'product_name' => $product->name,
                        'product_sku' => $product->sku,
                        'quantity' => $item['quantity'],
                        'unit_price' => $item['unit_price'],
                        'tax_rate' => $displayTaxRate,
                        'tax_amount' => $lineTax,
                        'discount_amount' => 0, // Individual item discounts can be added later
                        'line_total' => $lineTotal,
                    ];
                }

                $discountAmount = $request->discount_amount ?? 0;
                $totalAmount = $subtotal + $totalTax - $discountAmount;
                $changeAmount = max(0, $request->paid_amount - $totalAmount);

                // Create sale
                $sale = Sale::create([
                    'created_by' => createdBy(),
                    'branch_id' => $cashRegister->branch_id,
                    'cash_register_id' => $request->cash_register_id,
                    'customer_id' => $request->customer_id,
                    'subtotal' => $subtotal,
                    'tax_amount' => $totalTax,
                    'discount_amount' => $discountAmount,
                    'total_amount' => $totalAmount,
                    'paid_amount' => $request->paid_amount,
                    'change_amount' => $changeAmount,
                    'payment_method' => $request->payment_method,
                    'status' => 'completed',
                    'notes' => $request->notes,
                    'payment_details' => $request->payment_details,
                ]);

                // Create sale items and update stock
                foreach ($saleItems as $saleItem) {
                    $saleItem['sale_id'] = $sale->id;
                    SaleItem::create($saleItem);

                    // Update product stock - ensure company filtering and stock maintenance
                    $product = Product::where('created_by', createdBy())
                        ->findOrFail($saleItem['product_id']);
                    
                    // Calculate new stock and update
                    $oldStock = $product->stock_quantity;
                    $newStock = max(0, $oldStock - $saleItem['quantity']);
                    
                    // Update stock using direct database update
                    Product::where('id', $saleItem['product_id'])
                        ->where('created_by', createdBy())
                        ->update(['stock_quantity' => $newStock]);
                }

                // Update cash register balance for cash payments
                if ($request->payment_method === 'cash') {
                    $cashRegister->increment('current_balance', $totalAmount);
                }

                // Update POS session statistics
                $activeSession = PosSession::forUser($user->id)
                    ->forCashRegister($request->cash_register_id)
                    ->active()
                    ->first();

                if ($activeSession) {
                    $activeSession->increment('total_sales');
                    $activeSession->increment('total_sales_amount', $totalAmount);
                }

                // Send notification
                $notificationService = app(NotificationService::class);
                $data = [
                    'customer_name' => $customer->name,
                    'customer_email' => $customer->email ?? '',
                    'sale_reference' => $sale->sale_number,
                    'user_name' => auth()->user()->name ?? auth()->user()->company_name ?? '',
                    'app_name' => config('app.name')
                ];


                if (!config('app.is_demo', true)) {
                    try {
                        $notificationService->sendNotification('new_sales', $data, $customer->email);
                    } catch (\Exception $e) {
                        \Log::error('Sale Return email notification failed: ' . $e->getMessage());
                    }
                }

                return redirect()->back()->with('success', __('Sale completed successfully'));
            });
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to complete sale'));
        }
    }

    public function index(Request $request)
    {
        $user = auth()->user();
        $query = Sale::where('created_by', createdBy())
            ->with(['customer', 'cashRegister.branch', 'items'])
            ->orderBy('sale_date', 'desc');

        if ($request->has('date_from') && $request->date_from) {
            $query->whereDate('sale_date', '>=', $request->date_from);
        }

        if ($request->has('date_to') && $request->date_to) {
            $query->whereDate('sale_date', '<=', $request->date_to);
        }

        if ($request->has('cash_register_id') && $request->cash_register_id) {
            $query->where('cash_register_id', $request->cash_register_id);
        }

        if ($request->has('search') && $request->search) {
            $query->where(function($q) use ($request) {
                $q->where('sale_number', 'like', '%' . $request->search . '%')
                  ->orWhereHas('customer', function($customerQuery) use ($request) {
                      $customerQuery->where('name', 'like', '%' . $request->search . '%');
                  });
            });
        }

        // For web requests, return Inertia response
        if ($request->wantsJson()) {
            $sales = $query->paginate(20);
            return response()->json($sales);
        }

        $sales = $query->paginate(10);
        return \Inertia\Inertia::render('sales/index', [
            'sales' => $sales,
            'filters' => $request->all(['search', 'date_from', 'date_to', 'cash_register_id'])
        ]);
    }

    public function show(Sale $sale)
    {
        // Ensure sale belongs to the company
        if ($sale->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to sale.'));
        }
        
        return response()->json(
            $sale->load(['items.product', 'customer', 'cashRegister.branch', 'creator'])
        );
    }

}