<?php

namespace App\Http\Controllers;

use App\Models\Expense;
use App\Models\Branch;
use App\Models\ExpenseCategory;
use Illuminate\Http\Request;
use Inertia\Inertia;
use App\Events\ExpenseCreated;

class ExpenseController extends Controller
{
    public function index(Request $request)
    {
        $query = Expense::with(['branch', 'expenseCategory'])->where('created_by', createdBy());

        if ($request->has('search') && !empty($request->search)) {
            $query->where(function($q) use ($request) {
                $q->where('title', 'like', '%' . $request->search . '%')
                  ->orWhere('description', 'like', '%' . $request->search . '%');
            });
        }

        if ($request->has('sort_field') && !empty($request->sort_field)) {
            $query->orderBy($request->sort_field, $request->sort_direction ?? 'asc');
        } else {
            $query->orderBy('expense_date', 'desc');
        }

        $expenses = $query->paginate($request->per_page ?? 10);
        
        $branches = Branch::where('created_by', createdBy())->where('status', 'active')->get(['id', 'name']);
        $expenseCategories = ExpenseCategory::where('created_by', createdBy())->where('status', 'active')->get(['id', 'name']);

        return Inertia::render('expenses/index', [
            'expenses' => $expenses,
            'branches' => $branches,
            'expenseCategories' => $expenseCategories,
            'filters' => $request->all(['search', 'sort_field', 'sort_direction', 'per_page']),
        ]);
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'branch_id' => 'required|exists:branches,id',
                'expense_category_id' => 'required|exists:expense_categories,id',
                'title' => 'required|string|max:255',
                'description' => 'nullable|string',
                'amount' => 'required|numeric|min:0',
                'expense_date' => 'required|date',
                'receipt' => 'nullable|string',
                'status' => 'nullable|in:pending,approved,rejected',
            ]);

            $validated['created_by'] = createdBy();
            $validated['status'] = $validated['status'] ?? 'pending';

            $expense = Expense::create($validated);

            // Fire expense created event for email notifications
            if (!config('app.is_demo', true)) {
                try {
                    ExpenseCreated::dispatch($expense);
                } catch (\Exception $e) {
                    \Log::error('Expense email notification failed: ' . $e->getMessage());
                }
            }

            return redirect()->back()->with('success', __('Expense created successfully.'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to create expense'));
        }
    }

    public function update(Request $request, $expenseId)
    {
        $expense = Expense::where('id', $expenseId)
            ->where('created_by', createdBy())
            ->first();

        if ($expense) {
            try {
                $validated = $request->validate([
                    'branch_id' => 'required|exists:branches,id',
                    'expense_category_id' => 'required|exists:expense_categories,id',
                    'title' => 'required|string|max:255',
                    'description' => 'nullable|string',
                    'amount' => 'required|numeric|min:0',
                    'expense_date' => 'required|date',
                    'receipt' => 'nullable|string',
                    'status' => 'nullable|in:pending,approved,rejected',
                ]);

                $expense->update($validated);
                return redirect()->back()->with('success', __('Expense updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update expense'));
            }
        } else {
            return redirect()->back()->with('error', __('Expense Not Found.'));
        }
    }

    public function destroy($expenseId)
    {
        $expense = Expense::where('id', $expenseId)
            ->where('created_by', createdBy())
            ->first();

        if ($expense) {
            try {
                $expense->delete();
                return redirect()->back()->with('success', __('Expense deleted successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to delete expense'));
            }
        } else {
            return redirect()->back()->with('error', __('Expense Not Found.'));
        }
    }

    public function approve($expenseId)
    {
        $expense = Expense::where('id', $expenseId)
            ->where('created_by', createdBy())
            ->first();

        if ($expense) {
            try {
                $expense->status = 'approved';
                $expense->save();

                return redirect()->back()->with('success', __('Expense approved successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to approve expense'));
            }
        } else {
            return redirect()->back()->with('error', __('Expense Not Found.'));
        }
    }

    public function reject($expenseId)
    {
        $expense = Expense::where('id', $expenseId)
            ->where('created_by', createdBy())
            ->first();

        if ($expense) {
            try {
                $expense->status = 'rejected';
                $expense->save();

                return redirect()->back()->with('success', __('Expense rejected successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to reject expense'));
            }
        } else {
            return redirect()->back()->with('error', __('Expense Not Found.'));
        }
    }
}