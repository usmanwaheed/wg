<?php

namespace App\Http\Controllers;

use App\Models\Quotation;
use App\Models\QuotationItem;
use App\Models\Customer;
use App\Models\Branch;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use App\Events\QuotationCreated;

class QuotationController extends Controller
{
    public function index(Request $request)
    {
        $query = Quotation::where('created_by', createdBy())
            ->with(['customer', 'branch', 'items.product', 'creator'])
            ->orderBy('quotation_date', 'desc');

        if ($request->has('search') && $request->search) {
            $query->where(function($q) use ($request) {
                $q->where('quotation_number', 'like', '%' . $request->search . '%')
                  ->orWhereHas('customer', function($customerQuery) use ($request) {
                      $customerQuery->where('name', 'like', '%' . $request->search . '%');
                  });
            });
        }

        if ($request->has('status') && $request->status) {
            $query->where('status', $request->status);
        }

        $quotations = $query->paginate(10);
        
        $customers = Customer::where('created_by', createdBy())
            ->where('status', 'active')
            ->get();
            
        $branches = Branch::where('created_by', createdBy())
            ->get();

        $products = Product::where('created_by', createdBy())
            ->where('status', 'active')
            ->get();

        return Inertia::render('quotations/index', [
            'quotations' => $quotations,
            'customers' => $customers,
            'branches' => $branches,
            'products' => $products,
            'filters' => $request->all(['search', 'status'])
        ]);
    }

    public function create()
    {
        $customers = Customer::where('created_by', createdBy())
            ->where('status', 'active')
            ->get();
            
        $branches = Branch::where('created_by', createdBy())
            ->get();

        $products = Product::where('created_by', createdBy())
            ->where('status', 'active')
            ->with('taxes')
            ->get();

        return Inertia::render('quotations/create', [
            'customers' => $customers,
            'branches' => $branches,
            'products' => $products
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'branch_id' => 'required|exists:branches,id',
            'quotation_date' => 'required|date',
            'valid_until' => 'required|date|after:quotation_date',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.discount_amount' => 'nullable|numeric|min:0',
            'items.*.tax_rate' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string|max:1000',
            'terms_conditions' => 'nullable|string|max:2000',
        ]);

        try {
            return DB::transaction(function () use ($request) {
                $subtotal = 0;
                $totalDiscount = 0;
                $totalTax = 0;
                $quotationItems = [];

                foreach ($request->items as $item) {
                    $product = Product::findOrFail($item['product_id']);
                    $discountAmount = $item['discount_amount'] ?? 0;
                    $discountedPrice = $item['unit_price'] - ($discountAmount / $item['quantity']);
                    $lineSubtotal = $item['quantity'] * $discountedPrice;
                    $taxRate = $item['tax_rate'] ?? 0;
                    $lineTax = ($lineSubtotal * $taxRate) / 100;
                    $lineTotal = $lineSubtotal + $lineTax;

                    $quotationItems[] = [
                        'product_id' => $item['product_id'],
                        'product_name' => $product->name,
                        'product_sku' => $product->sku ?? 'SKU-' . $product->id,
                        'quantity' => $item['quantity'],
                        'unit_price' => $item['unit_price'],
                        'discount_amount' => $discountAmount,
                        'tax_rate' => $taxRate,
                        'tax_amount' => $lineTax,
                        'line_total' => $lineTotal,
                    ];

                    $subtotal += $lineSubtotal;
                    $totalDiscount += $discountAmount;
                    $totalTax += $lineTax;
                }

                $quotation = Quotation::create([
                    'customer_id' => $request->customer_id,
                    'branch_id' => $request->branch_id,
                    'quotation_date' => $request->quotation_date,
                    'valid_until' => $request->valid_until,
                    'subtotal' => $subtotal,
                    'discount_amount' => $totalDiscount,
                    'tax_amount' => $totalTax,
                    'total_amount' => $subtotal + $totalTax,
                    'notes' => $request->notes,
                    'terms_conditions' => $request->terms_conditions,
                    'created_by' => createdBy(),
                ]);

                foreach ($quotationItems as $quotationItem) {
                    $quotationItem['quotation_id'] = $quotation->id;
                    QuotationItem::create($quotationItem);
                }

                // Send notification
                $notificationService = app(NotificationService::class);
                $customer = Customer::find($request->customer_id);
                $data = [
                    'quotation_date' => $quotation->quotation_date,
                    'quotation_reference_no' => $quotation->quotation_number,
                    'quotation_customers' => $customer->name ?? '',
                    'customer_email' => $customer->email ?? '',
                    'user_name' => auth()->user()->name ?? auth()->user()->company_name ?? '',
                    'app_name' => config('app.name')
                ];

                // Fire QuotationCreated event for email notifications
                if (!config('app.is_demo', true)) {
                    try {
                        $notificationService->sendNotification('new_quotation', $data, $customer->email);
                        event(new QuotationCreated($quotation->load('customer')));
                    } catch (\Exception $e) {
                        \Log::error('Quotation email notification failed: ' . $e->getMessage());
                    }
                }

                return response()->json(['message' => __('Quotation created successfully')]);
            });
        } catch (\Exception $e) {
            return response()->json(['message' => __('Failed to create quotation: :error', ['error' => $e->getMessage()])], 500);
        }
    }

    public function show(Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        $customers = Customer::where('created_by', createdBy())
            ->where('status', 'active')
            ->get();
            
        $branches = Branch::where('created_by', createdBy())
            ->get();

        $products = Product::where('created_by', createdBy())
            ->where('status', 'active')
            ->with('taxes')
            ->get();

        return Inertia::render('quotations/view', [
            'quotation' => $quotation->load(['customer', 'branch', 'items.product', 'creator']),
            'customers' => $customers,
            'branches' => $branches,
            'products' => $products
        ]);
    }

    public function edit(Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        if ($quotation->status === 'converted') {
            return redirect()->route('quotations.index')->with('error', __('Cannot edit converted quotation'));
        }

        $customers = Customer::where('created_by', createdBy())
            ->where('status', 'active')
            ->get();
            
        $branches = Branch::where('created_by', createdBy())
            ->get();

        $products = Product::where('created_by', createdBy())
            ->where('status', 'active')
            ->with('taxes')
            ->get();

        return Inertia::render('quotations/edit', [
            'quotation' => $quotation->load(['customer', 'branch', 'items.product']),
            'customers' => $customers,
            'branches' => $branches,
            'products' => $products
        ]);
    }

    public function update(Request $request, Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        if ($quotation->status === 'converted') {
            return response()->json(['message' => __('Cannot edit converted quotation')], 400);
        }

        $request->validate([
            'customer_id' => 'required|exists:customers,id',
            'branch_id' => 'required|exists:branches,id',
            'quotation_date' => 'required|date',
            'valid_until' => 'required|date|after:quotation_date',
            'items' => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity' => 'required|integer|min:1',
            'items.*.unit_price' => 'required|numeric|min:0',
            'items.*.discount_amount' => 'nullable|numeric|min:0',
            'items.*.tax_rate' => 'nullable|numeric|min:0|max:100',
            'notes' => 'nullable|string|max:1000',
            'terms_conditions' => 'nullable|string|max:2000',
        ]);

        try {
            return DB::transaction(function () use ($request, $quotation) {
                $subtotal = 0;
                $totalDiscount = 0;
                $totalTax = 0;
                $quotationItems = [];

                foreach ($request->items as $item) {
                    $product = Product::findOrFail($item['product_id']);
                    $discountAmount = $item['discount_amount'] ?? 0;
                    $discountedPrice = $item['unit_price'] - ($discountAmount / $item['quantity']);
                    $lineSubtotal = $item['quantity'] * $discountedPrice;
                    $taxRate = $item['tax_rate'] ?? 0;
                    $lineTax = ($lineSubtotal * $taxRate) / 100;
                    $lineTotal = $lineSubtotal + $lineTax;

                    $quotationItems[] = [
                        'product_id' => $item['product_id'],
                        'product_name' => $product->name,
                        'product_sku' => $product->sku ?? 'SKU-' . $product->id,
                        'quantity' => $item['quantity'],
                        'unit_price' => $item['unit_price'],
                        'discount_amount' => $discountAmount,
                        'tax_rate' => $taxRate,
                        'tax_amount' => $lineTax,
                        'line_total' => $lineTotal,
                    ];

                    $subtotal += $lineSubtotal;
                    $totalDiscount += $discountAmount;
                    $totalTax += $lineTax;
                }

                $quotation->update([
                    'customer_id' => $request->customer_id,
                    'branch_id' => $request->branch_id,
                    'quotation_date' => $request->quotation_date,
                    'valid_until' => $request->valid_until,
                    'subtotal' => $subtotal,
                    'discount_amount' => $totalDiscount,
                    'tax_amount' => $totalTax,
                    'total_amount' => $subtotal + $totalTax,
                    'notes' => $request->notes,
                    'terms_conditions' => $request->terms_conditions,
                ]);

                $quotation->items()->delete();
                foreach ($quotationItems as $quotationItem) {
                    $quotationItem['quotation_id'] = $quotation->id;
                    QuotationItem::create($quotationItem);
                }

                return response()->json(['message' => __('Quotation updated successfully')]);
            });
        } catch (\Exception $e) {
            return response()->json(['message' => __('Failed to update quotation: :error', ['error' => $e->getMessage()])], 500);
        }
    }

    public function destroy(Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        if ($quotation->status === 'converted') {
            return response()->json(['message' => __('Cannot delete converted quotation')], 400);
        }

        try {
            $quotation->delete();
            return response()->json(['message' => __('Quotation deleted successfully')]);
        } catch (\Exception $e) {
            return response()->json(['message' => __('Failed to delete quotation')], 500);
        }
    }

    public function approve(Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        if ($quotation->status !== 'sent') {
            return response()->json(['message' => __('Only sent quotations can be approved')], 400);
        }

        $quotation->update(['status' => 'approved']);
        return response()->json(['message' => __('Quotation approved successfully')]);
    }

    public function reject(Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        if (!in_array($quotation->status, ['sent', 'approved'])) {
            return response()->json(['message' => __('Only sent or approved quotations can be rejected')], 400);
        }

        $quotation->update(['status' => 'rejected']);
        return response()->json(['message' => __('Quotation rejected successfully')]);
    }

    public function send(Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        if ($quotation->status !== 'draft') {
            return response()->json(['message' => __('Only draft quotations can be sent')], 400);
        }

        $quotation->update(['status' => 'sent']);
        return response()->json(['message' => __('Quotation sent successfully')]);
    }

    public function convertToSale(Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        if (!$quotation->canBeConverted()) {
            return response()->json(['message' => __('Quotation cannot be converted to sale')], 400);
        }

        try {
            return DB::transaction(function () use ($quotation) {
                $sale = Sale::create([
                    'customer_id' => $quotation->customer_id,
                    'branch_id' => $quotation->branch_id,
                    'sale_date' => now(),
                    'subtotal' => $quotation->subtotal,
                    'discount_amount' => $quotation->discount_amount,
                    'tax_amount' => $quotation->tax_amount,
                    'total_amount' => $quotation->total_amount,
                    'payment_status' => 'pending',
                    'status' => 'pending',
                    'notes' => __('Converted from quotation: :number', ['number' => $quotation->quotation_number]),
                    'created_by' => createdBy(),
                ]);

                foreach ($quotation->items as $quotationItem) {
                    SaleItem::create([
                        'sale_id' => $sale->id,
                        'product_id' => $quotationItem->product_id,
                        'product_name' => $quotationItem->product_name,
                        'product_sku' => $quotationItem->product_sku,
                        'quantity' => $quotationItem->quantity,
                        'unit_price' => $quotationItem->unit_price,
                        'discount_amount' => $quotationItem->discount_amount,
                        'tax_rate' => $quotationItem->tax_rate,
                        'tax_amount' => $quotationItem->tax_amount,
                        'line_total' => $quotationItem->line_total,
                    ]);
                }

                $quotation->update(['status' => 'converted']);

                return response()->json([
                    'message' => __('Quotation converted to sale successfully'),
                    'sale_id' => $sale->id
                ]);
            });
        } catch (\Exception $e) {
            return response()->json(['message' => __('Failed to convert quotation: :error', ['error' => $e->getMessage()])], 500);
        }
    }

    public function share(Quotation $quotation)
    {
        if ($quotation->created_by !== createdBy()) {
            abort(403, __('Unauthorized access to quotation.'));
        }

        if ($quotation->status === 'draft') {
            $quotation->update(['status' => 'sent']);
        }

        $shareUrl = \Illuminate\Support\Facades\URL::temporarySignedRoute(
            'public.quotations.show',
            now()->addDays(30),
            ['id' => $quotation->id]
        );

        return response()->json([
            'share_url' => $shareUrl,
            'message' => __('Share link generated successfully')
        ]);
    }
}