<?php

namespace App\Http\Controllers;

use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\Vendor;
use App\Models\Product;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use App\Events\PurchaseCreated;

class PurchaseController extends Controller
{
    public function index(Request $request)
    {
        $query = Purchase::with(['vendor', 'items.product'])->where('created_by', createdBy());

        if ($request->has('search') && !empty($request->search)) {
            $searchTerm = $request->search;
            $query->where(function($q) use ($searchTerm) {
                $q->where('purchase_number', 'like', '%' . $searchTerm . '%')
                  ->orWhereHas('vendor', function($vendorQuery) use ($searchTerm) {
                      $vendorQuery->where('name', 'like', '%' . $searchTerm . '%');
                  })
                  ->orWhereHas('items.product', function($productQuery) use ($searchTerm) {
                      $productQuery->where('name', 'like', '%' . $searchTerm . '%');
                  })
                  ->orWhere('purchase_date', 'like', '%' . $searchTerm . '%');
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

        $purchases = $query->paginate($request->per_page ?? 10);
        $vendors = Vendor::where('created_by', createdBy())->where('status', 'active')->get(['id', 'name']);
        $products = Product::with('taxes')->where('created_by', createdBy())->where('status', 'active')->get(['id', 'name', 'purchase_price']);

        return Inertia::render('purchases/index', [
            'purchases' => $purchases,
            'vendors' => $vendors,
            'products' => $products,
            'filters' => $request->all(['search', 'status', 'sort_field', 'sort_direction', 'per_page']),
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'vendor_id' => 'required|exists:vendors,id',
            'purchase_date' => 'required|date',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'notes' => 'nullable|string',
        ]);

        DB::transaction(function () use ($validated) {
            $totalAmount = 0;
            foreach ($validated['items'] as $item) {
                $totalAmount += $item['quantity'] * $item['unit_price'];
            }

            $purchase = Purchase::create([
                'created_by' => createdBy(),
                'vendor_id' => $validated['vendor_id'],
                'purchase_date' => $validated['purchase_date'],
                'total_amount' => $totalAmount,
                'status' => 'active',
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($validated['items'] as $item) {
                PurchaseItem::create([
                    'purchase_id' => $purchase->id,
                    'product_id' => $item['product_id'],
                    'quantity' => $item['quantity'],
                    'unit_price' => $item['unit_price'],
                    'total_price' => $item['quantity'] * $item['unit_price'],
                ]);
                
                // Update product stock
                $product = Product::find($item['product_id']);
                if ($product) {
                    $product->increment('stock_quantity',$item['quantity']);
                }
            }
            
            // Send notification
            $notificationService = app(NotificationService::class);
            $vendor = Vendor::find($validated['vendor_id']);
            $data = [
                'vendor_name' => $vendor->name,
                'vendor_email' => $vendor->email ?? '',
                'purchase_reference' => $purchase->purchase_number,
                'user_name' => auth()->user()->name ?? auth()->user()->company_name ?? '',
                'app_name' => config('app.name')
            ];

            // Fire PurchaseCreated event for email notifications
            if (!config('app.is_demo', true)) {
                try {
                    $notificationService->sendNotification('new_purchase', $data, $vendor->email);
                    event(new PurchaseCreated($purchase->load('vendor')));
                } catch (\Exception $e) {
                    \Log::error('Purchase email notification failed: ' . $e->getMessage());
                }
            }

        });

        return redirect()->back()->with('success', __('Purchase created successfully.'));
    }

    public function update(Request $request, $purchaseId)
    {
        $purchase = Purchase::find($purchaseId);
        if (!$purchase) {
            return redirect()->back()->with('error', __('Purchase not found.'));
        }

        try {
            $validated = $request->validate([
                'vendor_id' => 'required|exists:vendors,id',
                'purchase_date' => 'required|date',
                'items' => 'required|array|min:1',
                'items.*.product_id' => 'required|exists:products,id',
                'items.*.quantity' => 'required|integer|min:1',
                'items.*.unit_price' => 'required|numeric|min:0',
                'notes' => 'nullable|string',
            ]);

            DB::transaction(function () use ($purchase, $validated) {
                // Revert old stock quantities
                foreach ($purchase->items as $oldItem) {
                    $product = Product::find($oldItem->product_id);
                    if ($product) {
                        $product->decrement('stock_quantity',$oldItem->quantity);
                    }
                }
                
                $totalAmount = 0;
                foreach ($validated['items'] as $item) {
                    $totalAmount += $item['quantity'] * $item['unit_price'];
                }

                $purchase->update([
                    'vendor_id' => $validated['vendor_id'],
                    'purchase_date' => $validated['purchase_date'],
                    'total_amount' => $totalAmount,
                    'notes' => $validated['notes'] ?? null,
                ]);

                $purchase->items()->delete();

                foreach ($validated['items'] as $item) {
                    PurchaseItem::create([
                        'purchase_id' => $purchase->id,
                        'product_id' => $item['product_id'],
                        'quantity' => $item['quantity'],
                        'unit_price' => $item['unit_price'],
                        'total_price' => $item['quantity'] * $item['unit_price'],
                    ]);
                    
                    // Update product stock with new quantities
                    $product = Product::find($item['product_id']);
                    if ($product) {
                        $product->increment('stock_quantity',$item['quantity']);
                    }
                }
            });

            if ($request->expectsJson() || $request->ajax() || $request->wantsJson()) {
                return response()->json(['message' => __('Purchase updated successfully')]);
            }
            return redirect()->back()->with('success', __('Purchase updated successfully'));
        } catch (\Exception $e) {
            if ($request->expectsJson() || $request->ajax() || $request->wantsJson()) {
                return response()->json(['message' => $e->getMessage() ?: __('Failed to update purchase')], 500);
            }
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update purchase'));
        }
    }

    public function destroy($purchaseId)
    {
        $purchase = Purchase::find($purchaseId);
        if (!$purchase) {
            return redirect()->back()->with('error', __('Purchase not found.'));
        }

        try {
            // Revert stock quantities before deleting
            foreach ($purchase->items as $item) {
                $product = Product::find($item->product_id);
                if ($product) {
                    $product->decrement('stock_quantity',$item->quantity);
                }
            }
            
            $purchase->items()->delete();
            $purchase->delete();
            
            if (request()->expectsJson() || request()->ajax() || request()->wantsJson()) {
                return response()->json(['message' => __('Purchase deleted successfully.')]);
            }
            return redirect()->back()->with('success', __('Purchase deleted successfully'));
        } catch (\Exception $e) {
            if (request()->expectsJson() || request()->ajax() || request()->wantsJson()) {
                return response()->json(['message' => $e->getMessage() ?: __('Failed to delete purchase')], 500);
            }
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to delete purchase'));
        }
    }

    public function toggleStatus($purchaseId)
    {
        $purchase = Purchase::find($purchaseId);
        if ($purchase) {
            try {
                $purchase->status = $purchase->status === 'active' ? 'inactive' : 'active';
                $purchase->save();

                if (request()->expectsJson() || request()->ajax() || request()->wantsJson()) {
                    return response()->json(['message' => __('Purchase status updated successfully')]);
                }

                return redirect()->back()->with('success', __('Purchase status updated successfully'));
            } catch (\Exception $e) {
                if (request()->expectsJson() || request()->ajax() || request()->wantsJson()) {
                    return response()->json(['message' => $e->getMessage() ?: __('Failed to update purchase status')], 500);
                }

                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update purchase status'));
            }
        } else {
            if (request()->expectsJson() || request()->ajax() || request()->wantsJson()) {
                return response()->json(['message' => __('Purchase Not Found.')], 500);
            }
            
            return redirect()->back()->with('error', __('Purchase Not Found.'));
        }
    }
}