<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Expense;
use App\Models\User;
use App\Models\Branch;
use App\Models\ExpenseCategory;

class ExpenseSeeder extends Seeder
{
    public function run(): void
    {
        if (!IsDemo()) {
            $companies = User::where('type', 'company')->get();
            foreach ($companies as $company) {
                $branch = Branch::where('created_by', $company->id)->first();
                $category = ExpenseCategory::where('created_by', $company->id)->first();

                if ($branch && $category) {
                    Expense::firstOrCreate(
                        ['created_by' => $company->id, 'title' => 'Sample Expense'],
                        [
                            'branch_id' => $branch->id,
                            'expense_category_id' => $category->id,
                            'description' => 'Sample business expense',
                            'amount' => 100.00,
                            'expense_date' => now(),
                            'status' => 'approved'
                        ]
                    );
                }
            }
        } else {
            $company = User::where('email', 'company@example.com')->first();
            $branches = Branch::where('created_by', $company->id)->get();
            $categories = ExpenseCategory::where('created_by', $company->id)->get();

            if ($company && $branches->count() > 0 && $categories->count() > 0) {
                Expense::create([
                    'created_by' => $company->id,
                    'branch_id' => $branches->first()->id,
                    'expense_category_id' => $categories->first()->id,
                    'title' => 'Office Supplies Purchase',
                    'description' => 'Purchased stationery and office equipment',
                    'amount' => 250.00,
                    'expense_date' => now()->subDays(5),
                    'status' => 'approved'
                ]);

                Expense::create([
                    'created_by' => $company->id,
                    'branch_id' => $branches->count() > 1 ? $branches->skip(1)->first()->id : $branches->first()->id,
                    'expense_category_id' => $categories->count() > 1 ? $categories->skip(1)->first()->id : $categories->first()->id,
                    'title' => 'Business Travel',
                    'description' => 'Travel expenses for client meeting',
                    'amount' => 450.00,
                    'expense_date' => now()->subDays(3),
                    'status' => 'pending'
                ]);

                Expense::create([
                    'created_by' => $company->id,
                    'branch_id' => $branches->first()->id,
                    'expense_category_id' => $categories->count() > 2 ? $categories->skip(2)->first()->id : $categories->first()->id,
                    'title' => 'Marketing Campaign',
                    'description' => 'Social media advertising costs',
                    'amount' => 800.00,
                    'expense_date' => now()->subDays(1),
                    'status' => 'rejected'
                ]);

                Expense::create([
                    'created_by' => $company->id,
                    'branch_id' => $branches->count() > 1 ? $branches->skip(1)->first()->id : $branches->first()->id,
                    'expense_category_id' => $categories->first()->id,
                    'title' => 'Equipment Maintenance',
                    'description' => 'Monthly maintenance for office equipment',
                    'amount' => 320.00,
                    'expense_date' => now()->subDays(7),
                    'status' => 'approved'
                ]);

                Expense::create([
                    'created_by' => $company->id,
                    'branch_id' => $branches->count() > 2 ? $branches->skip(2)->first()->id : $branches->first()->id,
                    'expense_category_id' => $categories->count() > 1 ? $categories->skip(1)->first()->id : $categories->first()->id,
                    'title' => 'Utility Bills',
                    'description' => 'Electricity and internet bills for the month',
                    'amount' => 180.00,
                    'expense_date' => now()->subDays(10),
                    'status' => 'approved'
                ]);
            }
        }
    }
}