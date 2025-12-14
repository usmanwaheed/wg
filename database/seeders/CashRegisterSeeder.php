<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\CashRegister;
use App\Models\Branch;

class CashRegisterSeeder extends Seeder
{
    public function run(): void
    {
        $branches = Branch::all();

        foreach ($branches as $branch) {
            if (!IsDemo()) {
                CashRegister::firstOrCreate(
                    ['created_by' => $branch->created_by, 'branch_id' => $branch->id, 'name' => 'Main Register'],
                    ['description' => 'Main cash register', 'opening_balance' => 1000.00, 'current_balance' => 1000.00, 'status' => 'active']
                );
            } else {
                CashRegister::create([
                    'created_by' => $branch->created_by,
                    'branch_id' => $branch->id,
                    'name' => 'Main Counter',
                    'description' => 'Main cash register for ' . $branch->name,
                    'opening_balance' => 1000.00,
                    'current_balance' => 1000.00,
                    'status' => 'active'
                ]);

                CashRegister::create([
                    'created_by' => $branch->created_by,
                    'branch_id' => $branch->id,
                    'name' => 'Express Lane',
                    'description' => 'Secondary cash register for ' . $branch->name,
                    'opening_balance' => 500.00,
                    'current_balance' => 500.00,
                    'status' => 'active'
                ]);
            }
        }
    }
}