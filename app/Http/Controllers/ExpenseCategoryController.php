<?php

namespace App\Http\Controllers;

use App\Models\ExpenseCategory;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ExpenseCategoryController extends Controller
{
    public function index(Request $request)
    {
        $query = ExpenseCategory::where('created_by', createdBy());

        if ($request->has('search') && !empty($request->search)) {
            $query->where(function($q) use ($request) {
                $q->where('name', 'like', '%' . $request->search . '%')
                  ->orWhere('description', 'like', '%' . $request->search . '%');
            });
        }

        if ($request->has('sort_field') && !empty($request->sort_field)) {
            $query->orderBy($request->sort_field, $request->sort_direction ?? 'asc');
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $expenseCategories = $query->paginate($request->per_page ?? 10);

        return Inertia::render('expense-categories/index', [
            'expenseCategories' => $expenseCategories,
            'filters' => $request->all(['search', 'sort_field', 'sort_direction', 'per_page']),
        ]);
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'slug' => 'nullable|string|max:255|unique:expense_categories,slug',
                'description' => 'nullable|string',
                'status' => 'nullable|in:active,inactive',
            ]);

            $validated['created_by'] = createdBy();
            $validated['status'] = $validated['status'] ?? 'active';

            ExpenseCategory::create($validated);
            return redirect()->back()->with('success', __('Expense category created successfully.'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to create expense category'));
        }
    }

    public function update(Request $request, $categoryId)
    {
        $category = ExpenseCategory::where('id', $categoryId)
            ->where('created_by', createdBy())
            ->first();

        if ($category) {
            try {
                $validated = $request->validate([
                    'name' => 'required|string|max:255',
                    'slug' => 'nullable|string|max:255|unique:expense_categories,slug,' . $categoryId,
                    'description' => 'nullable|string',
                    'status' => 'nullable|in:active,inactive',
                ]);

                $category->update($validated);
                return redirect()->back()->with('success', __('Expense category updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update expense category'));
            }
        } else {
            return redirect()->back()->with('error', __('Expense Category Not Found.'));
        }
    }

    public function destroy($categoryId)
    {
        $category = ExpenseCategory::where('id', $categoryId)
            ->where('created_by', createdBy())
            ->first();

        if ($category) {
            try {
                $category->delete();
                return redirect()->back()->with('success', __('Expense category deleted successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to delete expense category'));
            }
        } else {
            return redirect()->back()->with('error', __('Expense Category Not Found.'));
        }
    }

    public function toggleStatus($categoryId)
    {
        $category = ExpenseCategory::where('id', $categoryId)
            ->where('created_by', createdBy())
            ->first();

        if ($category) {
            try {
                $category->status = $category->status === 'active' ? 'inactive' : 'active';
                $category->save();

                return redirect()->back()->with('success', __('Expense category status updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update expense category status'));
            }
        } else {
            return redirect()->back()->with('error', __('Expense Category Not Found.'));
        }
    }
}