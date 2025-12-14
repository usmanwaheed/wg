<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class ManagerRoleSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Get company user for role ownership - create if doesn't exist
        $company = \App\Models\User::where('email', 'company@example.com')->first();
        if (!$company) {
            $company = \App\Models\User::create([
                'name' => 'Company',
                'email' => 'company@example.com',
                'password' => \Illuminate\Support\Facades\Hash::make('password'),
                'type' => 'company',
                'email_verified_at' => now(),
            ]);
        }
        $companyId = $company->id;

        $managerRole = Role::firstOrCreate(
            ['name' => 'manager', 'guard_name' => 'web'],
            [
                'label' => 'Manager',
                'description' => 'Manager can manage assigned branch and cash registers',
                'created_by' => $companyId,
            ]
        );

        $branchManagerPermissions = Permission::whereIn('name', [
            'manage-dashboard',
            'view-branches',
            'edit-branches',
            'view-cash-registers',
            'create-cash-registers',
            'edit-cash-registers',
            'manage-cash-register-status',
            'manage-cash-register-balance',
            'view-pos',
            'create-sales',
            'view-sales',
            'manage-pos-sessions',
            'apply-discounts',
            'view-customers',
            'create-customers',
            'edit-customers',
            'view-products',
            'view-expenses',
            'create-expenses',
            'approve-expenses',
            'view-reports',
        ])->get();

        $managerRole->syncPermissions($branchManagerPermissions);

        // Create Branch Manager User
        $branchManager = \App\Models\User::firstOrCreate(
            ['email' => 'manager@example.com'],
            [
                'name' => 'Branch Manager',
                'email_verified_at' => now(),
                'password' => \Illuminate\Support\Facades\Hash::make('password'),
                'type' => 'manager',
                'lang' => 'en',
                'created_by' => $companyId,
            ]
        );

        // Assign role to manager user
        $branchManager->assignRole('manager');
    }
}