<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Unit;
use App\Models\User;

class UnitSeeder extends Seeder
{
    public function run(): void
    {
        if (!IsDemo()) {
            $companies = User::where('type', 'company')->get();
            foreach ($companies as $company) {
                Unit::firstOrCreate(
                    ['created_by' => $company->id, 'name' => 'Piece'],
                    ['short_name' => 'pcs', 'description' => 'Individual pieces', 'status' => 'active']
                );
            }
        } else {
            $company = User::where('email', 'company@example.com')->first();

            if ($company) {
                Unit::create([
                    'created_by' => $company->id,
                    'name' => 'Piece',
                    'short_name' => 'pcs',
                    'description' => 'Individual pieces or items',
                    'status' => 'active'
                ]);

                Unit::create([
                    'created_by' => $company->id,
                    'name' => 'Kilogram',
                    'short_name' => 'kg',
                    'description' => 'Weight measurement in kilograms',
                    'status' => 'active'
                ]);

                Unit::create([
                    'created_by' => $company->id,
                    'name' => 'Liter',
                    'short_name' => 'L',
                    'description' => 'Volume measurement in liters',
                    'status' => 'active'
                ]);

                Unit::create([
                    'created_by' => $company->id,
                    'name' => 'Meter',
                    'short_name' => 'm',
                    'description' => 'Length measurement in meters',
                    'status' => 'active'
                ]);
            }
        }
    }
}