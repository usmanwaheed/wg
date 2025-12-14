<?php

namespace App\Http\Controllers;

use App\Models\PurchaseReturn;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\Vendor;
use App\Models\Branch;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use App\Events\PurchaseReturnCreated;

class PurchaseReturnController extends Controller
{
    public function index(Request $request)
    {
        $query = PurchaseReturn::with(['purchase', 'vendor', 'branch', 'creator', 'items.product'])
            ->where('created_by', createdBy());

        if ($request->has('search') && !empty($request->search)) {
            $query->where(function ($q) use ($request) {
                $q->where('return_number', 'like', '%' . $request->search . '%')
                  ->orWhereHas('vendor', function ($vendor) use ($request) {
                      $vendor->where('name', 'like', '%' . $request->search . '%');
                  });
            });
        }

        if ($request->has('status') && !empty($request->status)) {
            $query->where('status', $request->status);
        }

        if ($request->has('sort_field') && !empty($request->sort_field)) {
            $query->orderBy($request->sort_field, $request->sort_direction ?? 'asc');
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $purchaseReturns = $query->paginate($request->per_page ?? 10);

        $purchases = Purchase::with(['vendor', 'items.product'])
            ->where('created_by', createdBy())
            ->where('status', 'active')
            ->get();

        $vendors = Vendor::where('created_by', createdBy())->get();
        $branches = Branch::where('created_by', createdBy())->get();

        return Inertia::render('purchase-returns/index', [
            'purchaseReturns' => $purchaseReturns,
            'purchases' => $purchases,
            'vendors' => $vendors,
            'branches' => $branches,
            'filters' => $request->all(['search', 'status', 'sort_field', 'sort_direction', 'per_page']),
        ]);
    }



    public function store(Request $request)
    {
        $validated = $request->validate([
            'purchase_id' => 'required|exists:purchases,id',
            'branch_id' => 'required|exists:branches,id',
            'return_date' => 'required|date',
            'reason' => 'nullable|string|max:500',
            'notes' => 'nullable|string|max:1000',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.purchase_item_id' => 'required|exists:purchase_items,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.tax_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        try {
            DB::beginTransaction();

            // Get purchase and vendor info
            $purchase = Purchase::findOrFail($validated['purchase_id']);
            
            $totalAmount = 0;
            $totalTaxAmount = 0;

            // Calculate totals
            foreach ($validated['items'] as $item) {
                $itemTotal = $item['quantity'] * $item['unit_price'];
                $taxAmount = $itemTotal * ($item['tax_rate'] ?? 0) / 100;
                $totalAmount += $itemTotal;
                $totalTaxAmount += $taxAmount;
            }

            $purchaseReturn = PurchaseReturn::create([
                'purchase_id' => $validated['purchase_id'],
                'vendor_id' => $purchase->vendor_id,
                'branch_id' => $validated['branch_id'],
                'return_date' => $validated['return_date'],
                'reason' => $validated['reason'] ?? null,
                'notes' => $validated['notes'] ?? null,
                'total_amount' => $totalAmount,
                'tax_amount' => $totalTaxAmount,
                'grand_total' => $totalAmount + $totalTaxAmount,
                'created_by' => createdBy(),
            ]);

            // Validate and create return items
            foreach ($validated['items'] as $item) {
                $purchaseItem = \App\Models\PurchaseItem::findOrFail($item['purchase_item_id']);
                
                // Check if return quantity exceeds purchased quantity
                if ($item['quantity'] > $purchaseItem->quantity) {
                    throw new \Exception(__("Cannot return :qty units of :product. Maximum available: :max", [
                        'qty' => $item['quantity'],
                        'product' => $purchaseItem->product->name ?? 'Unknown Product',
                        'max' => $purchaseItem->quantity
                    ]));
                }
                
                $itemTotal = $item['quantity'] * $item['unit_price'];
                $taxAmount = $itemTotal * ($item['tax_rate'] ?? 0) / 100;

                $purchaseReturn->items()->create([
                    'product_id' => $item['product_id'],
                    'purchase_item_id' => $item['purchase_item_id'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'total_price' => $itemTotal,
                    'tax_rate' => $item['tax_rate'] ?? 0,
                    'tax_amount' => $taxAmount,
                ]);
            }

            // Fire PurchaseReturnCreated event for email notifications
            if (!config('app.is_demo', true)) {
                try {
                    event(new PurchaseReturnCreated($purchaseReturn->load('purchase.vendor')));
                } catch (\Exception $e) {
                    \Log::error('Purchase return email notification failed: ' . $e->getMessage());
                }
            }

            DB::commit();
            return response()->json(['message' => __('Purchase return created successfully')]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => __('Failed to create purchase return: :error', ['error' => $e->getMessage()])], 500);
        }
    }

    public function show(PurchaseReturn $purchaseReturn)
    {
        $purchaseReturn->load(['purchase', 'vendor', 'branch', 'creator', 'items.product']);

        return Inertia::render('purchase-returns/show', [
            'purchaseReturn' => $purchaseReturn,
        ]);
    }

    public function update(Request $request, PurchaseReturn $purchaseReturn)
    {
        // Simple status update for approved and rejected returns
        if (in_array($purchaseReturn->status, ['approved', 'rejected']) && $request->has('status')) {
            $validated = $request->validate([
                'status' => 'required|in:approved,rejected'
            ]);
            
            try {
                $oldStatus = $purchaseReturn->status;
                $purchaseReturn->update(['status' => $validated['status']]);
                
                // Handle stock adjustments based on status change
                if ($oldStatus === 'approved' && $validated['status'] === 'rejected') {
                    // Restore stock (was previously reduced when approved)
                    foreach ($purchaseReturn->items as $returnItem) {
                        $product = $returnItem->product;
                        if ($product) {
                            $product->increment('stock_quantity', $returnItem->quantity);
                        }
                    }
                } elseif ($oldStatus === 'rejected' && $validated['status'] === 'approved') {
                    // Reduce stock (approving the return)
                    foreach ($purchaseReturn->items as $returnItem) {
                        $product = $returnItem->product;
                        if ($product) {
                            $product->decrement('stock_quantity', $returnItem->quantity);
                        }
                    }
                }
                
                return response()->json(['message' => __('Purchase return status updated successfully')]);
            } catch (\Exception $e) {
                return response()->json(['message' => __('Failed to update status: :error', ['error' => $e->getMessage()])], 500);
            }
        }

        // Full update for pending returns
        $validated = $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'return_date' => 'required|date',
            'reason' => 'nullable|string',
            'notes' => 'nullable|string',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.purchase_item_id' => 'required|exists:purchase_items,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.tax_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        try {
            DB::beginTransaction();

            $totalAmount = 0;
            $totalTaxAmount = 0;

            // Calculate totals
            foreach ($validated['items'] as $item) {
                $itemTotal = $item['quantity'] * $item['unit_price'];
                $taxAmount = $itemTotal * ($item['tax_rate'] ?? 0) / 100;
                $totalAmount += $itemTotal;
                $totalTaxAmount += $taxAmount;
            }

            // Update purchase return
            $purchaseReturn->update([
                'branch_id' => $validated['branch_id'],
                'return_date' => $validated['return_date'],
                'reason' => $validated['reason'],
                'notes' => $validated['notes'],
                'total_amount' => $totalAmount,
                'tax_amount' => $totalTaxAmount,
                'grand_total' => $totalAmount + $totalTaxAmount,
            ]);

            // Delete existing items and create new ones
            $purchaseReturn->items()->delete();
            
            foreach ($validated['items'] as $item) {
                $itemTotal = $item['quantity'] * $item['unit_price'];
                $taxAmount = $itemTotal * ($item['tax_rate'] ?? 0) / 100;

                $purchaseReturn->items()->create([
                    'product_id' => $item['product_id'],
                    'purchase_item_id' => $item['purchase_item_id'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'total_price' => $itemTotal,
                    'tax_rate' => $item['tax_rate'] ?? 0,
                    'tax_amount' => $taxAmount,
                ]);
            }

            DB::commit();
            return response()->json(['message' => __('Purchase return updated successfully')]);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['message' => __('Failed to update purchase return: :error', ['error' => $e->getMessage()])], 500);
        }
    }

    public function destroy(PurchaseReturn $purchaseReturn)
    {

        try {
            $purchaseReturn->delete();
            return response()->json(['message' => __('Purchase return deleted successfully')]);
        } catch (\Exception $e) {
            return response()->json(['message' => __('Failed to delete purchase return: :error', ['error' => $e->getMessage()])], 500);
        }
    }

    public function approve(PurchaseReturn $purchaseReturn)
    {
        try {
            DB::beginTransaction();
            
            // Update status to approved
            $purchaseReturn->update(['status' => 'approved']);
            
            // Reduce stock for each returned item
            foreach ($purchaseReturn->items as $returnItem) {
                $product = $returnItem->product;
                if ($product) {
                    // Reduce stock quantity (returning items to vendor)
                    $product->decrement('stock_quantity', $returnItem->quantity);
                }
            }
            
            DB::commit();
            
            if (request()->expectsJson()) {
                return response()->json(['message' => __('Purchase return approved successfully')]);
            }
            
            return redirect()->back()
                ->with('success', 'Purchase return approved successfully.');

        } catch (\Exception $e) {
            DB::rollBack();
            
            if (request()->expectsJson()) {
                return response()->json(['message' => __('Failed to approve purchase return: :error', ['error' => $e->getMessage()])], 500);
            }
            
            return redirect()->back()
                ->with('error', 'Failed to approve purchase return: ' . $e->getMessage());
        }
    }

    public function reject(PurchaseReturn $purchaseReturn)
    {
        try {
            $purchaseReturn->update(['status' => 'rejected']);

            if (request()->expectsJson()) {
                return response()->json(['message' => __('Purchase return rejected successfully')]);
            }
            
            return redirect()->back()
                ->with('success', 'Purchase return rejected successfully.');

        } catch (\Exception $e) {
            if (request()->expectsJson()) {
                return response()->json(['message' => __('Failed to reject purchase return: :error', ['error' => $e->getMessage()])], 500);
            }
            
            return redirect()->back()
                ->with('error', 'Failed to reject purchase return: ' . $e->getMessage());
        }
    }
}