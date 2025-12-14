<?php

namespace App\Http\Controllers;

use App\Models\Quotation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\URL;
use Inertia\Inertia;

class PublicQuotationController extends Controller
{
    public function show(Request $request, $id)
    {
        if (!URL::hasValidSignature($request)) {
            abort(401, 'Invalid or expired link');
        }

        $quotation = Quotation::with(['customer', 'branch', 'items.product'])
            ->findOrFail($id);

        return Inertia::render('PublicQuotation/Show', [
            'quotation' => $quotation
        ]);
    }

    public function approve(Request $request, $id)
    {
        $quotation = Quotation::findOrFail($id);
        
        if ($quotation->status !== 'sent') {
            return response()->json(['message' => 'Quotation already processed'], 400);
        }

        $quotation->update(['status' => 'approved']);

        return response()->json(['message' => 'Quotation approved successfully']);
    }

    public function reject(Request $request, $id)
    {
        $quotation = Quotation::findOrFail($id);
        
        if ($quotation->status !== 'sent') {
            return response()->json(['message' => 'Quotation already processed'], 400);
        }

        $quotation->update(['status' => 'rejected']);

        return response()->json(['message' => 'Quotation rejected successfully']);
    }
}