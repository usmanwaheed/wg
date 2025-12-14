<?php

namespace App\Http\Controllers;

use App\Models\SaleReturn;
use App\Models\SaleReturnItem;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\Product;
use App\Models\Customer;
use App\Models\Branch;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use App\Events\SaleReturnCreated;


class SaleReturnController extends Controller
{
    public function index(Request $request)
    {
        $query = SaleReturn::where('created_by', createdBy())
            ->with(['sale', 'customer', 'branch', 'items.product', 'creator'])
            ->orderBy('return_date', 'desc');

        if ($request->has('search') && $request->search) {
            $query->where(function($q) use ($request) {
                $q->where('return_number', 'like', '%' . $request->search . '%')
                  ->orWhereHas('sale', function($saleQuery) use ($request) {
                      $saleQuery->where('sale_number', 'like', '%' . $request->search . '%');
                  })
                  ->orWhereHas('customer', function($customerQuery) use ($request) {
                      $customerQuery->where('name', 'like', '%' . $request->search . '%');
                  });
            });
        }

        if ($request->has('status') && $request->status) {
            $query->where('status', $request->status);
        }

        $saleReturns = $query->paginate(10);
        
        $sales = Sale::where('created_by', createdBy())
            ->where('status', 'completed')
            ->with(['customer', 'branch', 'items.product'])
            ->get();
            
        $customers = Customer::where('created_by', createdBy())
            ->where('status', 'active')
            ->get();
            
        $branches = Branch::where('created_by', createdBy())
            ->get();

        return Inertia::render('sale-returns/index', [
            'saleReturns' => $saleReturns,
            'sales' => $sales,
            'customers' => $customers,
            'branches' => $branches,
            'filters' => $request->all(['search', 'status'])
        ]);
    }

    public function create()
    {
        $sales = Sale::where('created_by', createdBy())
            ->where('status', 'completed')
            ->with(['customer', 'items.product'])
            ->orderBy('sale_date', 'desc')
            ->get();

        $customers = Customer::where('created_by', createdBy())
            ->where('status', 'active')
            ->orderBy('name')
            ->get();

        return response()->json([
            'sales' => $sales,
            'customers' => $customers
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'sale_id' => 'required|exists:sales,id',
            'branch_id' => 'required|exists:branches,id',
            'return_date' => 'required|date',
            'reason' => 'nullable|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.sale_item_id' => 'required|exists:sale_items,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.tax_rate' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string|max:1000',
        ]);

        try {
            return DB::transaction(function () use ($request) {
                $sale = Sale::where('created_by', createdBy())->findOrFail($request->sale_id);

                // Validate items belong to the sale and have sufficient quantity
                foreach ($request->items as $item) {
                    $saleItem = SaleItem::where('sale_id', $sale->id)
                        ->where('id', $item['sale_item_id'])
                        ->where('product_id', $item['product_id'])
                        ->firstOrFail();

                    // Check if return quantity doesn't exceed sold quantity
                    $alreadyReturned = SaleReturnItem::whereHas('saleReturn', function($q) {
                        $q->where('status', '!=', 'rejected');
                    })->where('sale_item_id', $saleItem->id)->sum('quantity');

                    $availableQuantity = $saleItem->quantity - $alreadyReturned;
                    if ($item['quantity'] > $availableQuantity) {
                        throw new \Exception("Cannot return {$item['quantity']} units of {$saleItem->product_name}. Only {$availableQuantity} units available for return.");
                    }
                }

                // Calculate totals
                $subtotal = 0;
                $totalTax = 0;
                $returnItems = [];

                foreach ($request->items as $item) {
                    $saleItem = SaleItem::findOrFail($item['sale_item_id']);
                    $lineSubtotal = $item['quantity'] * $item['unit_price'];
                    $lineTax = ($lineSubtotal * $saleItem->tax_rate) / 100;
                    $lineTotal = $lineSubtotal + $lineTax;

                    $subtotal += $lineSubtotal;
                    $totalTax += $lineTax;

                    $returnItems[] = [
                        'product_id' => $item['product_id'],
                        'sale_item_id' => $item['sale_item_id'],
                        'product_name' => $saleItem->product_name,
                        'product_sku' => $saleItem->product_sku,
                        'quantity' => $item['quantity'],
                        'unit_price' => $item['unit_price'],
                        'tax_rate' => $saleItem->tax_rate,
                        'tax_amount' => $lineTax,
                        'line_total' => $lineTotal,
                    ];
                }

                $totalAmount = $subtotal + $totalTax;

                // Create sale return
                $saleReturn = SaleReturn::create([
                    'sale_id' => $request->sale_id,
                    'customer_id' => $sale->customer_id,
                    'branch_id' => $request->branch_id,
                    'return_date' => $request->return_date,
                    'created_by' => createdBy(),
                    'subtotal' => $subtotal,
                    'tax_amount' => $totalTax,
                    'total_amount' => $totalAmount,
                    'status' => 'pending',
                    'reason' => $request->reason,
                    'notes' => $request->notes,
                ]);

                // Create sale return items
                foreach ($returnItems as $returnItem) {
                    $returnItem['sale_return_id'] = $saleReturn->id;
                    SaleReturnItem::create($returnItem);
                }

                // Send notification
                $notificationService = app(NotificationService::class);
                $customer = Customer::find($sale->customer_id);
                $data = [
                    'customer_name' => $customer->name ?? '',
                    'vendor_name' => '',
                    'return_note' => $request->reason ?? '',
                    'staff_note' => $request->notes ?? '',
                    'user_name' => auth()->user()->name ?? auth()->user()->company_name ?? '',
                    'app_name' => config('app.name')
                ];

                // Fire SaleReturnCreated event for email notifications
                if (!config('app.is_demo', true)) {
                    try {
                        $notificationService->sendNotification('new_return', $data, $customer->email);
                        event(new SaleReturnCreated($saleReturn->load('sale.customer')));
                    } catch (\Exception $e) {
                        \Log::error('Sale Return email notification failed: ' . $e->getMessage());
                    }
                }

                return response()->json(['message' => __('Sale return created successfully')]);
            });
        } catch (\Exception $e) {
            return response()->json(['message' => __('Failed to create sale return: :error', ['error' => $e->getMessage()])], 500);
        }
    }

    public function show(SaleReturn $saleReturn)
    {
        if ($saleReturn->created_by !== createdBy()) {
            abort(403, 'Unauthorized access to sale return.');
        }

        return response()->json(
            $saleReturn->load(['sale.items.product', 'customer', 'branch', 'items.product', 'items.saleItem', 'creator'])
        );
    }

    public function edit(SaleReturn $saleReturn)
    {
        if ($saleReturn->created_by !== createdBy()) {
            abort(403, 'Unauthorized access to sale return.');
        }

        $sales = Sale::where('created_by', createdBy())
            ->where('status', 'completed')
            ->with(['customer', 'items.product'])
            ->orderBy('sale_date', 'desc')
            ->get();

        $customers = Customer::where('created_by', createdBy())
            ->where('status', 'active')
            ->orderBy('name')
            ->get();

        return response()->json([
            'saleReturn' => $saleReturn->load(['sale.items.product', 'customer', 'items.product', 'items.saleItem']),
            'sales' => $sales,
            'customers' => $customers
        ]);
    }

    public function update(Request $request, SaleReturn $saleReturn)
    {
        if ($saleReturn->created_by !== createdBy()) {
            abort(403, 'Unauthorized access to sale return.');
        }

        // Handle status changes for approved/rejected returns
        if (in_array($saleReturn->status, ['approved', 'rejected'])) {
            $request->validate([
                'status' => ['required', Rule::in(['approved', 'rejected'])],
            ]);

            try {
                return DB::transaction(function () use ($request, $saleReturn) {
                    $oldStatus = $saleReturn->status;
                    $newStatus = $request->status;

                    // Handle stock adjustments based on status change
                    if ($oldStatus === 'approved' && $newStatus === 'rejected') {
                        // Remove stock (was previously added back)
                        foreach ($saleReturn->items as $item) {
                            $product = Product::where('id', $item->product_id)
                                ->where('created_by', createdBy())
                                ->first();
                            if ($product) {
                                $product->decrement('stock_quantity', $item->quantity);
                            }
                        }
                    } elseif ($oldStatus === 'rejected' && $newStatus === 'approved') {
                        // Add stock back (return to inventory)
                        foreach ($saleReturn->items as $item) {
                            $product = Product::where('id', $item->product_id)
                                ->where('created_by', createdBy())
                                ->first();
                            if ($product) {
                                $product->increment('stock_quantity', $item->quantity);
                            }
                        }
                    }

                    $saleReturn->update(['status' => $newStatus]);

                    return response()->json(['message' => __('Sale return status updated successfully')]);
                });
            } catch (\Exception $e) {
                return response()->json(['message' => __('Failed to update status: :error', ['error' => $e->getMessage()])], 500);
            }
        }

        // Handle full updates for pending returns
        if ($saleReturn->status !== 'pending') {
            return redirect()->back()->with('error', 'Only pending sale returns can be fully edited');
        }

        $request->validate([
            'sale_id' => 'required|exists:sales,id',
            'customer_id' => 'required|exists:customers,id',
            'reason' => 'required|string|max:500',
            'items' => 'required|array|min:1',
            'items.*.sale_item_id' => 'required|exists:sale_items,id',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'notes' => 'nullable|string|max:1000',
        ]);

        try {
            return DB::transaction(function () use ($request, $saleReturn) {
                $sale = Sale::where('created_by', createdBy())->findOrFail($request->sale_id);
                $customer = Customer::where('created_by', createdBy())->findOrFail($request->customer_id);

                // Validate items belong to the sale and have sufficient quantity
                foreach ($request->items as $item) {
                    $saleItem = SaleItem::where('sale_id', $sale->id)
                        ->where('id', $item['sale_item_id'])
                        ->where('product_id', $item['product_id'])
                        ->firstOrFail();

                    // Check if return quantity doesn't exceed sold quantity (excluding current return)
                    $alreadyReturned = SaleReturnItem::whereHas('saleReturn', function($q) use ($saleReturn) {
                        $q->where('status', '!=', 'rejected')
                          ->where('id', '!=', $saleReturn->id);
                    })->where('sale_item_id', $saleItem->id)->sum('quantity');

                    $availableQuantity = $saleItem->quantity - $alreadyReturned;
                    if ($item['quantity'] > $availableQuantity) {
                        throw new \Exception("Cannot return {$item['quantity']} units of {$saleItem->product_name}. Only {$availableQuantity} units available for return.");
                    }
                }

                // Calculate totals
                $subtotal = 0;
                $totalTax = 0;
                $returnItems = [];

                foreach ($request->items as $item) {
                    $saleItem = SaleItem::findOrFail($item['sale_item_id']);
                    $lineSubtotal = $item['quantity'] * $item['unit_price'];
                    $lineTax = ($lineSubtotal * $saleItem->tax_rate) / 100;
                    $lineTotal = $lineSubtotal + $lineTax;

                    $subtotal += $lineSubtotal;
                    $totalTax += $lineTax;

                    $returnItems[] = [
                        'product_id' => $item['product_id'],
                        'sale_item_id' => $item['sale_item_id'],
                        'product_name' => $saleItem->product_name,
                        'product_sku' => $saleItem->product_sku,
                        'quantity' => $item['quantity'],
                        'unit_price' => $item['unit_price'],
                        'tax_rate' => $saleItem->tax_rate,
                        'tax_amount' => $lineTax,
                        'line_total' => $lineTotal,
                    ];
                }

                $totalAmount = $subtotal + $totalTax;

                // Update sale return
                $saleReturn->update([
                    'sale_id' => $request->sale_id,
                    'customer_id' => $request->customer_id,
                    'branch_id' => $sale->branch_id,
                    'subtotal' => $subtotal,
                    'tax_amount' => $totalTax,
                    'total_amount' => $totalAmount,
                    'reason' => $request->reason,
                    'notes' => $request->notes,
                ]);

                // Delete existing items and create new ones
                $saleReturn->items()->delete();
                foreach ($returnItems as $returnItem) {
                    $returnItem['sale_return_id'] = $saleReturn->id;
                    SaleReturnItem::create($returnItem);
                }

                return redirect()->route('sale-returns.index')->with('success', 'Sale return updated successfully');
            });
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage());
        }
    }

    public function destroy(SaleReturn $saleReturn)
    {
        if ($saleReturn->created_by !== createdBy()) {
            abort(403, 'Unauthorized access to sale return.');
        }



        try {
            $saleReturn->delete();
            return response()->json(['message' => __('Sale return deleted successfully')]);
        } catch (\Exception $e) {
            return response()->json(['message' => __('Failed to delete sale return')], 500);
        }
    }

    public function approve(SaleReturn $saleReturn)
    {
        if ($saleReturn->created_by !== createdBy()) {
            abort(403, 'Unauthorized access to sale return.');
        }

        if ($saleReturn->status !== 'pending') {
            return response()->json(['message' => __('Only pending sale returns can be approved')], 400);
        }

        try {
            return DB::transaction(function () use ($saleReturn) {
                // Load items if not already loaded
                $saleReturn->load('items');
                
                // Add stock back to inventory
                foreach ($saleReturn->items as $item) {
                    $product = Product::where('id', $item->product_id)
                        ->where('created_by', createdBy())
                        ->first();
                    
                    if ($product) {
                        $product->increment('stock_quantity', $item->quantity);
                        \Log::info('Stock incremented for product: ' . $product->name . ' by ' . $item->quantity . ' units');
                    } else {
                        \Log::error('Product not found for stock increment: ' . $item->product_id);
                    }
                }

                $saleReturn->update(['status' => 'approved']);

                return response()->json(['message' => __('Sale return approved successfully')]);
            });
        } catch (\Exception $e) {
            return response()->json(['message' => __('Failed to approve sale return: :error', ['error' => $e->getMessage()])], 500);
        }
    }

    public function reject(SaleReturn $saleReturn)
    {
        if ($saleReturn->created_by !== createdBy()) {
            abort(403, 'Unauthorized access to sale return.');
        }

        if ($saleReturn->status !== 'pending') {
            return response()->json(['message' => __('Only pending sale returns can be rejected')], 400);
        }

        $saleReturn->update(['status' => 'rejected']);

        return response()->json(['message' => __('Sale return rejected successfully')]);
    }
}