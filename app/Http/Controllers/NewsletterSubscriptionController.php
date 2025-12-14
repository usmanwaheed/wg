<?php

namespace App\Http\Controllers;

use App\Models\NewsletterSubscription;
use Illuminate\Http\Request;
use Inertia\Inertia;

class NewsletterSubscriptionController extends Controller
{
    public function index(Request $request)
    {
        $query = NewsletterSubscription::query();
            
        // Apply search filter
        if ($request->has('search') && !empty($request->search)) {
            $query->where('email', 'like', "%{$request->search}%");
        }
        
        // Apply sorting
        $sortField = $request->input('sort_field', 'created_at');
        $sortDirection = $request->input('sort_direction', 'desc');
        $query->orderBy($sortField, $sortDirection);
        
        // Get paginated results
        $perPage = $request->input('per_page', 10);
        $subscribers = $query->paginate($perPage)->withQueryString();

        return Inertia::render('newsletter-subscribers/index', [
            'subscribers' => $subscribers,
            'filters' => $request->only(['search', 'sort_field', 'sort_direction', 'per_page'])
        ]);
    }

    public function destroy(NewsletterSubscription $newsletterSubscription)
    {
        $newsletterSubscription->delete();
        
        return back()->with('success', 'Newsletter subscriber deleted successfully.');
    }
}