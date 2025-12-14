<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Branch;
use App\Models\User;

class BranchSeeder extends Seeder
{
    public function run(): void
    {
        if (!IsDemo()) {
            $companies = User::where('type', 'company')->get();
            foreach ($companies as $company) {
                Branch::firstOrCreate(
                    ['created_by' => $company->id, 'name' => 'Main Branch'],
                    ['address' => '123 Main Street', 'phone' => '+1234567890', 'email' => 'main@company.com', 'status' => 'active']
                );
            }
        } else {
            $company = User::where('email', 'company@example.com')->first();
            $manager = User::where('email', 'manager@example.com')->first();
            $staff = User::where('email', 'staff@example.com')->first();

            if ($company) {
                $mainBranch = Branch::create([
                    'created_by' => $company->id,
                    'name' => 'Main Branch',
                    'address' => '123 Main Street, City Center',
                    'phone' => '+1234567890',
                    'email' => 'main@company.com',
                    'manager_id' => $manager ? $manager->id : null,
                    'status' => 'active'
                ]);

                $downtownBranch = Branch::create([
                    'created_by' => $company->id,
                    'name' => 'Downtown Branch',
                    'address' => '456 Downtown Ave, Business District',
                    'phone' => '+1234567891',
                    'email' => 'downtown@company.com',
                    'manager_id' => $manager ? $manager->id : null,
                    'status' => 'active'
                ]);

                if ($staff && $mainBranch) {
                    $staff->update(['branch_id' => $mainBranch->id]);
                }
            }
        }
    }
}