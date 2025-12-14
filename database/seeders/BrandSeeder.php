<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Brand;
use App\Models\User;

class BrandSeeder extends Seeder
{
    public function run(): void
    {
        if (!IsDemo()) {
            $companies = User::where('type', 'company')->get();
            foreach ($companies as $company) {
                Brand::firstOrCreate(
                    ['created_by' => $company->id, 'name' => 'Generic'],
                    ['slug' => 'generic', 'description' => 'Generic brand', 'status' => 'active']
                );
            }
        } else {
            $company = User::where('email', 'company@example.com')->first();

            if ($company) {
                Brand::create([
                    'created_by' => $company->id,
                    'name' => 'Apple',
                    'slug' => 'apple',
                    'description' => 'Technology company known for innovative products',
                    'website' => 'https://apple.com',
                    'status' => 'active'
                ]);

                Brand::create([
                    'created_by' => $company->id,
                    'name' => 'Samsung',
                    'slug' => 'samsung',
                    'description' => 'Electronics and technology manufacturer',
                    'website' => 'https://samsung.com',
                    'status' => 'active'
                ]);

                Brand::create([
                    'created_by' => $company->id,
                    'name' => 'Nike',
                    'slug' => 'nike',
                    'description' => 'Sports apparel and equipment brand',
                    'website' => 'https://nike.com',
                    'status' => 'active'
                ]);
            }
        }
    }
}