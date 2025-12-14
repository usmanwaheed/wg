<?php

namespace App\Http\Controllers;

use App\Models\Unit;
use Illuminate\Http\Request;
use Inertia\Inertia;

class UnitController extends Controller
{
    public function index(Request $request)
    {
        $query = Unit::where('created_by', createdBy());

        if ($request->has('search') && !empty($request->search)) {
            $query->where(function($q) use ($request) {
                $q->where('name', 'like', '%' . $request->search . '%')
                  ->orWhere('short_name', 'like', '%' . $request->search . '%')
                  ->orWhere('description', 'like', '%' . $request->search . '%');
            });
        }

        if ($request->has('sort_field') && !empty($request->sort_field)) {
            $query->orderBy($request->sort_field, $request->sort_direction ?? 'asc');
        } else {
            $query->orderBy('created_at', 'desc');
        }

        $units = $query->paginate($request->per_page ?? 10);

        return Inertia::render('units/index', [
            'units' => $units,
            'filters' => $request->all(['search', 'sort_field', 'sort_direction', 'per_page']),
        ]);
    }

    public function store(Request $request)
    {
        try {
            $validated = $request->validate([
                'name' => 'required|string|max:255',
                'short_name' => 'required|string|max:10',
                'description' => 'nullable|string',
                'status' => 'nullable|in:active,inactive',
            ]);

            $validated['created_by'] = createdBy();
            $validated['status'] = $validated['status'] ?? 'active';

            Unit::create($validated);
            return redirect()->back()->with('success', __('Unit created successfully.'));
        } catch (\Exception $e) {
            return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to create unit'));
        }
    }

    public function update(Request $request, $unitId)
    {
        $unit = Unit::where('id', $unitId)
            ->where('created_by', createdBy())
            ->first();

        if ($unit) {
            try {
                $validated = $request->validate([
                    'name' => 'required|string|max:255',
                    'short_name' => 'required|string|max:10',
                    'description' => 'nullable|string',
                    'status' => 'nullable|in:active,inactive',
                ]);

                $unit->update($validated);
                return redirect()->back()->with('success', __('Unit updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update unit'));
            }
        } else {
            return redirect()->back()->with('error', __('Unit Not Found.'));
        }
    }

    public function destroy($unitId)
    {
        $unit = Unit::where('id', $unitId)
            ->where('created_by', createdBy())
            ->first();

        if ($unit) {
            try {
                $unit->delete();
                return redirect()->back()->with('success', __('Unit deleted successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to delete unit'));
            }
        } else {
            return redirect()->back()->with('error', __('Unit Not Found.'));
        }
    }

    public function toggleStatus($unitId)
    {
        $unit = Unit::where('id', $unitId)
            ->where('created_by', createdBy())
            ->first();

        if ($unit) {
            try {
                $unit->status = $unit->status === 'active' ? 'inactive' : 'active';
                $unit->save();

                return redirect()->back()->with('success', __('Unit status updated successfully'));
            } catch (\Exception $e) {
                return redirect()->back()->with('error', $e->getMessage() ?: __('Failed to update unit status'));
            }
        } else {
            return redirect()->back()->with('error', __('Unit Not Found.'));
        }
    }
}