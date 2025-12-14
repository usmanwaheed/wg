<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Customer;
use App\Models\CashRegister;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Brand;
use App\Models\PosSession;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PosController extends Controller
{
    public function index(Request $request)
    {
        $user = auth()->user();
        
        // Get all cash registers for user
        $cashRegisters = CashRegister::where('created_by', createdBy())
            ->where('status', 'active')
            ->with('branch')
            ->get();
        
        // Get default walk-in customer
        $defaultCustomer = Customer::where('created_by', createdBy())
            ->where('email', 'walkin@default.com')
            ->first();
        
        // Get active POS session if exists
        $activeSession = PosSession::where('user_id', $user->id)
            ->where('status', 'active')
            ->with(['cashRegister.branch'])
            ->first();

        // Get products with company filtering
        $query = Product::where('created_by', createdBy())
            ->where('status', 'active')
            ->where('stock_quantity', '>', 0)
            ->with(['category', 'brand', 'unit', 'taxes']);

        // Search functionality
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        // Category filter
        if ($request->has('category_id') && $request->category_id) {
            $query->where('category_id', $request->category_id);
        }

        // Brand filter
        if ($request->has('brand_id') && $request->brand_id) {
            $query->where('brand_id', $request->brand_id);
        }

        $products = $query->paginate(20);

        // Get filters data
        $categories = Category::where('created_by', createdBy())
            ->where('status', 'active')
            ->get(['id', 'name']);
        
        $brands = Brand::where('created_by', createdBy())
            ->where('status', 'active')
            ->get(['id', 'name']);

        // Get customers for search
        $customers = Customer::where('created_by', createdBy())
            ->where('status', 'active')
            ->get(['id', 'name', 'email', 'phone']);
        
        return Inertia::render('pos/index', [
            'cashRegisters' => $cashRegisters,
            'defaultCustomer' => $defaultCustomer,
            'activeSession' => $activeSession,
            'products' => $products,
            'categories' => $categories,
            'brands' => $brands,
            'customers' => $customers,
            'filters' => $request->all(['search', 'category_id', 'brand_id']),
        ]);
    }

    public function getProducts(Request $request)
    {
        // This method is kept for backward compatibility but should use Inertia
        $query = Product::where('created_by', createdBy())
            ->where('status', 'active')
            ->where('stock_quantity', '>', 0)
            ->with(['category', 'brand', 'unit', 'taxes']);

        // Search functionality
        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('sku', 'like', "%{$search}%");
            });
        }

        // Category filter
        if ($request->has('category_id') && $request->category_id) {
            $query->where('category_id', $request->category_id);
        }

        // Brand filter
        if ($request->has('brand_id') && $request->brand_id) {
            $query->where('brand_id', $request->brand_id);
        }

        $products = $query->paginate(20);

        return response()->json($products);
    }

    public function getCustomers(Request $request)
    {
        // Ensure company filtering for customers
        $query = Customer::where('created_by', createdBy())->where('status', 'active');

        if ($request->has('search') && $request->search) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        $customers = $query->limit(10)->get();

        return response()->json($customers);
    }

    public function getFilters()
    {
        // Ensure company filtering for filters
        $categories = Category::where('created_by', createdBy())
            ->where('status', 'active')
            ->get(['id', 'name']);
        
        $brands = Brand::where('created_by', createdBy())
            ->where('status', 'active')
            ->get(['id', 'name']);

        return response()->json([
            'categories' => $categories,
            'brands' => $brands,
        ]);
    }
}