<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Tax;
use App\Models\User;

class TaxSeeder extends Seeder
{
    public function run(): void
    {
        if (!IsDemo()) {
            $companies = User::where('type', 'company')->get();
            foreach ($companies as $company) {
                Tax::firstOrCreate(
                    ['created_by' => $company->id, 'name' => 'Standard Tax'],
                    ['rate' => 10.00, 'type' => 'percentage', 'description' => 'Standard tax', 'status' => 'active']
                );
            }
        } else {
            $company = User::where('email', 'company@example.com')->first();

            if ($company) {
                Tax::create([
                    'created_by' => $company->id,
                    'name' => 'VAT',
                    'rate' => 10.00,
                    'type' => 'percentage',
                    'description' => 'Value Added Tax',
                    'status' => 'active'
                ]);

                Tax::create([
                    'created_by' => $company->id,
                    'name' => 'Sales Tax',
                    'rate' => 8.25,
                    'type' => 'percentage',
                    'description' => 'State sales tax',
                    'status' => 'active'
                ]);

                Tax::create([
                    'created_by' => $company->id,
                    'name' => 'Fixed Fee',
                    'rate' => 5.00,
                    'type' => 'fixed',
                    'description' => 'Fixed processing fee',
                    'status' => 'inactive'
                ]);
            }
        }
    }
}