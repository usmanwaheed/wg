<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Category;
use App\Models\User;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        if (!IsDemo()) {
            $companies = User::where('type', 'company')->get();
            foreach ($companies as $company) {
                Category::firstOrCreate(
                    ['created_by' => $company->id, 'name' => 'General'],
                    ['slug' => 'general', 'description' => 'General category', 'status' => 'active']
                );
            }
        } else {
            $company = User::where('email', 'company@example.com')->first();

            if ($company) {
                Category::create([
                    'created_by' => $company->id,
                    'name' => 'Electronics',
                    'slug' => 'electronics',
                    'description' => 'Electronic devices and gadgets',
                    'status' => 'active'
                ]);

                Category::create([
                    'created_by' => $company->id,
                    'name' => 'Clothing',
                    'slug' => 'clothing',
                    'description' => 'Apparel and fashion items',
                    'status' => 'active'
                ]);

                Category::create([
                    'created_by' => $company->id,
                    'name' => 'Books',
                    'slug' => 'books',
                    'description' => 'Books and educational materials',
                    'status' => 'active'
                ]);
            }
        }
    }
}