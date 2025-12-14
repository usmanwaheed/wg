<?php

namespace App\Http\Controllers;

use App\Models\CashRegister;
use App\Models\Branch;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CashRegisterController extends Controller
{
    public function index(Request $request)
    {
        $query = CashRegister::with(['creator', 'branch'])->where('created_by', createdBy());

        // Handle search
        if ($request->has('search') && !empty($request->search)) {
            $query->where('name', 'like', '%' . $request->search . '%')
                ->orWhere('register_code', 'like', '%' . $request->search . '%')
                ->orWhere('description', 'like', '%' . $request->search . '%');
        }

        // Handle sorting
        if ($request->has('sort_field') && !empty($request->sort_field)) {
            $query->orderBy($request->sort_field, $request->sort_direction ?? 'asc');
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $cashRegisters = $query->paginate($request->per_page ?? 10);
        $branches = Branch::where('created_by', createdBy())->where('status', 'active')->get(['id', 'name']);

        return Inertia::render('cash-registers/index', [
            'cashRegisters' => $cashRegisters,
            'branches' => $branches,
            'filters' => $request->all(['search', 'sort_field', 'sort_direction', 'per_page']),
        ]);
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'branch_id' => 'required|exists:branches,id',
                'description' => 'nullable|string',
                'opening_balance' => 'nullable|numeric|min:0',
                'status' => 'nullable|in:active,inactive,maintenance',
            ]);

            $validated['created_by'] = createdBy();
            $validated['current_balance'] = $validated['opening_balance'] ?? 0;
            $validated['register_code'] = 'CR-' . strtoupper(uniqid());
            $validated['status'] = $validated['status'] ?? 'active';



            CashRegister::create($validated);

            return redirect()->back()->with('success', __('Cash register created successfully.'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to create cash register'));
        }
    }

    public function update(Request $request, $cashRegisterId)
    {
        $cashRegister = CashRegister::where('id', $cashRegisterId)
            ->where('created_by', createdBy())
            ->first();

        if ($cashRegister) {
            try {
                $validated = $request->validate([
                    'name' => 'required|string|max:255',
                    'branch_id' => 'required|exists:branches,id',
                    'description' => 'nullable|string',
                    'opening_balance' => 'nullable|numeric|min:0',
                    'status' => 'nullable|in:active,inactive,maintenance',
                ]);



                $cashRegister->update($validated);

                return redirect()->back()->with('success', __('Cash register updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update cash register'));
            }
        } else {
            return redirect()->back()->with('error', __('Cash register Not Found.'));
        }
    }

    public function destroy($cashRegisterId)
    {
        $cashRegister = CashRegister::where('id', $cashRegisterId)
            ->where('created_by', createdBy())
            ->first();

        if ($cashRegister) {
            try {
                $cashRegister->delete();
                return redirect()->back()->with('success', __('Cash register deleted successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to delete cash register'));
            }
        } else {
            return redirect()->back()->with('error', __('Cash register Not Found.'));
        }
    }

    public function toggleStatus($cashRegisterId)
    {
        $cashRegister = CashRegister::where('id', $cashRegisterId)
            ->where('created_by', createdBy())
            ->first();

        if ($cashRegister) {
            try {
                $cashRegister->status = $cashRegister->status === 'active' ? 'inactive' : 'active';
                $cashRegister->save();

                return redirect()->back()->with('success', __('Cash register status updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update cash register status'));
            }
        } else {
            return redirect()->back()->with('error', __('Cash register Not Found.'));
        }
    }

}