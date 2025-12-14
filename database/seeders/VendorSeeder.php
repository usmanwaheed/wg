<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Vendor;
use App\Models\User;

class VendorSeeder extends Seeder
{
    public function run(): void
    {
        if (!IsDemo()) {
            $companies = User::where('type', 'company')->get();
            foreach ($companies as $company) {
                Vendor::firstOrCreate(
                    ['created_by' => $company->id, 'email' => 'vendor@example.com'],
                    ['name' => 'Sample Vendor', 'phone' => '+1234567890', 'status' => 'active']
                );
            }
        } else {
            $company = User::where('email', 'company@example.com')->first();

            if ($company) {
                Vendor::create([
                    'created_by' => $company->id,
                    'name' => 'ABC Supplies',
                    'company_name' => 'ABC Supplies Inc.',
                    'email' => 'contact@abcsupplies.com',
                    'phone' => '+1234567890',
                    'tax_number' => 'TAX123456789',
                    'billing_address' => '123 Business Street',
                    'billing_city' => 'New York',
                    'billing_state' => 'NY',
                    'billing_postal_code' => '10001',
                    'billing_country' => 'USA',
                    'same_as_billing' => true,
                    'status' => 'active'
                ]);

                Vendor::create([
                    'created_by' => $company->id,
                    'name' => 'XYZ Corporation',
                    'company_name' => 'XYZ Corp Ltd.',
                    'email' => 'sales@xyzcorp.com',
                    'phone' => '+1234567891',
                    'tax_number' => 'TAX987654321',
                    'billing_address' => '456 Corporate Ave',
                    'billing_city' => 'Los Angeles',
                    'billing_state' => 'CA',
                    'billing_postal_code' => '90210',
                    'billing_country' => 'USA',
                    'shipping_address' => '789 Warehouse Blvd',
                    'shipping_city' => 'San Francisco',
                    'shipping_state' => 'CA',
                    'shipping_postal_code' => '94102',
                    'shipping_country' => 'USA',
                    'same_as_billing' => false,
                    'status' => 'active',
                    'notes' => 'Preferred vendor for electronics'
                ]);

                Vendor::create([
                    'created_by' => $company->id,
                    'name' => 'Local Vendor',
                    'company_name' => 'Local Vendor LLC',
                    'email' => 'info@localvendor.com',
                    'phone' => '+1234567892',
                    'billing_address' => '321 Local Street',
                    'billing_city' => 'Chicago',
                    'billing_state' => 'IL',
                    'billing_postal_code' => '60601',
                    'billing_country' => 'USA',
                    'same_as_billing' => true,
                    'status' => 'inactive',
                    'notes' => 'Temporarily inactive'
                ]);
            }
        }
    }
}