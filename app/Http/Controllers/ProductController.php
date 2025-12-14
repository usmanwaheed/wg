<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Category;
use App\Models\Brand;
use App\Models\Unit;
use App\Models\Tax;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $query = Product::with(['category', 'brand', 'unit', 'taxes'])->where('created_by', createdBy());

        if ($request->has('search') && !empty($request->search)) {
            $query->where(function($q) use ($request) {
                $q->where('name', 'like', '%' . $request->search . '%')
                  ->orWhere('sku', 'like', '%' . $request->search . '%')
                  ->orWhere('description', 'like', '%' . $request->search . '%');
            });
        }

        if ($request->has('sort_field') && !empty($request->sort_field)) {
            $query->orderBy($request->sort_field, $request->sort_direction ?? 'asc');
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $products = $query->paginate($request->per_page ?? 10);
        $categories = Category::where('created_by', createdBy())->where('status', 'active')->get(['id', 'name']);
        $brands = Brand::where('created_by', createdBy())->where('status', 'active')->get(['id', 'name']);
        $units = Unit::where('created_by', createdBy())->where('status', 'active')->get(['id', 'name']);
        $taxes = Tax::where('created_by', createdBy())->where('status', 'active')->get(['id', 'name', 'rate', 'type']);

        return Inertia::render('products/index', [
            'products' => $products,
            'categories' => $categories,
            'brands' => $brands,
            'units' => $units,
            'taxes' => $taxes,
            'filters' => $request->all(['search', 'sort_field', 'sort_direction', 'per_page']),
        ]);
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'sku' => 'required|string|max:255|unique:products,sku',
                'description' => 'nullable|string',
                'category_id' => 'required|exists:categories,id',
                'brand_id' => 'nullable|exists:brands,id',
                'unit_id' => 'required|exists:units,id',
                'purchase_price' => 'required|numeric|min:0',
                'selling_price' => 'required|numeric|min:0',
                'stock_quantity' => 'required|integer|min:0',
                'min_stock_level' => 'required|integer|min:0',
                'image' => 'nullable|string',
                'status' => 'nullable|in:active,inactive',
                'tax_ids' => 'nullable|array',
                'tax_ids.*' => 'exists:taxes,id',
            ]);

            // Handle MediaPicker URLs - convert to relative paths
            if (!empty($validated['image'])) {
                $validated['image'] = $this->convertToRelativePath($validated['image']);
            }

            $validated['created_by'] = createdBy();
            $validated['status'] = $validated['status'] ?? 'active';
            $taxIds = $validated['tax_ids'] ?? [];
            unset($validated['tax_ids']);

            $product = Product::create($validated);
            if (!empty($taxIds)) {
                $product->taxes()->attach($taxIds);
            }

            return redirect()->back()->with('success', __('Product created successfully.'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to create product'));
        }
    }

    public function update(Request $request, $productId)
    {
        $product = Product::where('id', $productId)
            ->where('created_by', createdBy())
            ->first();

        if ($product) {
            try {
                $validated = $request->validate([
                    'name' => 'required|string|max:255',
                    'sku' => 'required|string|max:255|unique:products,sku,' . $productId,
                    'description' => 'nullable|string',
                    'category_id' => 'required|exists:categories,id',
                    'brand_id' => 'nullable|exists:brands,id',
                    'unit_id' => 'required|exists:units,id',
                    'purchase_price' => 'required|numeric|min:0',
                    'selling_price' => 'required|numeric|min:0',
                    'stock_quantity' => 'required|integer|min:0',
                    'min_stock_level' => 'required|integer|min:0',
                    'image' => 'nullable|string',
                    'status' => 'nullable|in:active,inactive',
                    'tax_ids' => 'nullable|array',
                    'tax_ids.*' => 'exists:taxes,id',
                ]);

                // Handle MediaPicker URLs - convert to relative paths
                if (isset($validated['image'])) {
                    if (!empty($validated['image'])) {
                        $validated['image'] = $this->convertToRelativePath($validated['image']);
                    } else {
                        $validated['image'] = null;
                    }
                }

                $taxIds = $validated['tax_ids'] ?? [];
                unset($validated['tax_ids']);

                $product->update($validated);
                $product->taxes()->sync($taxIds);

                return redirect()->back()->with('success', __('Product updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update product'));
            }
        } else {
            return redirect()->back()->with('error', __('Product Not Found.'));
        }
    }

    public function destroy($productId)
    {
        $product = Product::where('id', $productId)
            ->where('created_by', createdBy())
            ->first();

        if ($product) {
            try {
                $product->taxes()->detach();
                $product->delete();
                return redirect()->back()->with('success', __('Product deleted successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to delete product'));
            }
        } else {
            return redirect()->back()->with('error', __('Product Not Found.'));
        }
    }

    public function toggleStatus($productId)
    {
        $product = Product::where('id', $productId)
            ->where('created_by', createdBy())
            ->first();

        if ($product) {
            try {
                $product->status = $product->status === 'active' ? 'inactive' : 'active';
                $product->save();

                return redirect()->back()->with('success', __('Product status updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update product status'));
            }
        } else {
            return redirect()->back()->with('error', __('Product Not Found.'));
        }
    }

    /**
     * Convert full URL to relative path for storage
     */
    private function convertToRelativePath(string $url): string
    {
        if (!$url) return $url;
        
        // If it's already a relative path, return as is
        if (!str_starts_with($url, 'http')) {
            return $url;
        }
        
        // Extract the path after /storage/
        $storageIndex = strpos($url, '/storage/');
        if ($storageIndex !== false) {
            return substr($url, $storageIndex);
        }
        
        return $url;
    }
}