<?php

namespace Database\Seeders;

use App\Models\PlanOrder;
use App\Models\Plan;
use App\Models\User;
use Illuminate\Database\Seeder;

class PlanOrderSeeder extends Seeder
{
    public function run(): void
    {
        // Only run in demo mode
        if (!IsDemo()) {
            return;
        }
        
        // Get some plans and users
        $plans = Plan::where('is_plan_enable', 'on')->orWhere('is_plan_enable', 1)->get();
        $users = User::where('type', 'company')->take(10)->get();
        
        if ($plans->isEmpty() || $users->isEmpty()) {
            return;
        }
        
        $orders = [
            [
                'plan_id' => $plans->where('name', 'Starter')->first()?->id ?? $plans->first()->id,
                'user_id' => $users->first()?->id ?? 1,
                'order_number' => 'PO-' . strtoupper(substr(md5(rand()), 0, 8)),
                'original_price' => 19.99,
                'final_price' => 19.99,
                'billing_cycle' => 'monthly',
                'payment_method' => 'stripe',
                'status' => 'pending',
                'ordered_at' => now()->subDays(5),
                'processed_at' => now()->subDays(5),
                'created_at' => now()->subDays(5),
                'updated_at' => now()->subDays(5)
            ],
            [
                'plan_id' => $plans->where('name', 'Pro')->first()?->id ?? $plans->first()->id,
                'user_id' => $users->skip(1)->first()?->id ?? 1,
                'order_number' => 'PO-' . strtoupper(substr(md5(rand()), 0, 8)),
                'original_price' => 49.99,
                'final_price' => 49.99,
                'billing_cycle' => 'monthly',
                'payment_method' => 'paypal',
                'status' => 'pending',
                'ordered_at' => now()->subDays(10),
                'processed_at' => now()->subDays(10),
                'created_at' => now()->subDays(10),
                'updated_at' => now()->subDays(10)
            ],
            [
                'plan_id' => $plans->where('name', 'Enterprise')->first()?->id ?? $plans->first()->id,
                'user_id' => $users->skip(2)->first()?->id ?? 1,
                'order_number' => 'PO-' . strtoupper(substr(md5(rand()), 0, 8)),
                'original_price' => 99.99,
                'final_price' => 99.99,
                'billing_cycle' => 'monthly',
                'payment_method' => 'stripe',
                'status' => 'rejected',
                'ordered_at' => now()->subDays(15),
                'processed_at' => now()->subDays(15),
                'created_at' => now()->subDays(15),
                'updated_at' => now()->subDays(15)
            ],
            [
                'plan_id' => $plans->where('name', 'Starter')->first()?->id ?? $plans->first()->id,
                'user_id' => $users->skip(3)->first()?->id ?? 1,
                'order_number' => 'PO-' . strtoupper(substr(md5(rand()), 0, 8)),
                'original_price' => 191.90,
                'final_price' => 191.90,
                'billing_cycle' => 'yearly',
                'payment_method' => 'stripe',
                'status' => 'cancelled',
                'ordered_at' => now()->subDays(20),
                'processed_at' => now()->subDays(20),
                'created_at' => now()->subDays(20),
                'updated_at' => now()->subDays(20)
            ],
            [
                'plan_id' => $plans->where('name', 'Pro')->first()?->id ?? $plans->first()->id,
                'user_id' => $users->skip(4)->first()?->id ?? 1,
                'order_number' => 'PO-' . strtoupper(substr(md5(rand()), 0, 8)),
                'original_price' => 479.90,
                'final_price' => 479.90,
                'billing_cycle' => 'yearly',
                'payment_method' => 'paypal',
                'status' => 'approved',
                'ordered_at' => now()->subDays(25),
                'processed_at' => now()->subDays(25),
                'created_at' => now()->subDays(25),
                'updated_at' => now()->subDays(25)
            ]
        ];
        
        foreach ($orders as $orderData) {
            PlanOrder::create($orderData);
        }
    }
}