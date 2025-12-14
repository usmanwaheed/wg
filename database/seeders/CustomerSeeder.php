<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Customer;
use App\Models\User;

class CustomerSeeder extends Seeder
{
    public function run(): void
    {
        if (!IsDemo()) {
            $companies = User::where('type', 'company')->get();
            foreach ($companies as $company) {
                Customer::firstOrCreate(
                    ['created_by' => $company->id, 'email' => 'customer@example.com'],
                    ['name' => 'Sample Customer', 'phone' => '+1234567890', 'status' => 'active']
                );
            }
        } else {
            $company = User::where('email', 'company@example.com')->first();

            if ($company) {
                Customer::create([
                    'created_by' => $company->id,
                    'name' => 'John Doe',
                    'email' => 'john.doe@example.com',
                    'phone' => '+1234567890',
                    'date_of_birth' => '1990-05-15',
                    'gender' => 'male',
                    'billing_address' => '123 Main Street',
                    'billing_city' => 'New York',
                    'billing_state' => 'NY',
                    'billing_postal_code' => '10001',
                    'billing_country' => 'USA',
                    'same_as_billing' => true,
                    'status' => 'active',
                    'notes' => 'VIP Customer'
                ]);

                Customer::create([
                    'created_by' => $company->id,
                    'name' => 'Jane Smith',
                    'email' => 'jane.smith@example.com',
                    'phone' => '+1234567891',
                    'date_of_birth' => '1985-08-22',
                    'gender' => 'female',
                    'billing_address' => '456 Oak Avenue',
                    'billing_city' => 'Los Angeles',
                    'billing_state' => 'CA',
                    'billing_postal_code' => '90210',
                    'billing_country' => 'USA',
                    'shipping_address' => '789 Pine Street',
                    'shipping_city' => 'San Francisco',
                    'shipping_state' => 'CA',
                    'shipping_postal_code' => '94102',
                    'shipping_country' => 'USA',
                    'same_as_billing' => false,
                    'status' => 'active'
                ]);

                Customer::create([
                    'created_by' => $company->id,
                    'name' => 'Bob Johnson',
                    'email' => 'bob.johnson@example.com',
                    'phone' => '+1234567892',
                    'date_of_birth' => '1992-12-03',
                    'gender' => 'male',
                    'billing_address' => '321 Elm Street',
                    'billing_city' => 'Chicago',
                    'billing_state' => 'IL',
                    'billing_postal_code' => '60601',
                    'billing_country' => 'USA',
                    'same_as_billing' => true,
                    'status' => 'active',
                    'notes' => 'Regular customer'
                ]);

                Customer::create([
                    'created_by' => $company->id,
                    'name' => 'Alice Brown',
                    'email' => 'alice.brown@example.com',
                    'phone' => '+1234567893',
                    'status' => 'active'
                ]);

                Customer::create([
                    'created_by' => $company->id,
                    'name' => 'Mike Wilson',
                    'email' => 'mike.wilson@example.com',
                    'phone' => '+1234567894',
                    'status' => 'active'
                ]);
            }
        }
    }
}