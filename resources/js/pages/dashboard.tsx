import React from 'react';
import { PageTemplate } from '@/components/page-template';
import { RefreshCw, BarChart3, Users, Activity, DollarSign, TrendingUp, Plus, HardDrive, Bell, X } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useTranslation } from 'react-i18next';
import { Link, usePage } from '@inertiajs/react';
import { DashboardOverview } from '@/components/dashboard/dashboard-overview';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, LineChart, Line, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { useState } from 'react';

interface CompanyDashboardData {
  stats: {
    totalViews: number;
    monthlyGrowth: number;
    storageUsedBytes?: number;
    planStorageLimit?: number;
    storageUsagePercentage?: number;
  };
}

interface PageAction {
  label: string;
  icon: React.ReactNode;
  variant: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  onClick: () => void;
}

export default function Dashboard({ dashboardData }: { dashboardData: CompanyDashboardData }) {
  const { t } = useTranslation();
  const { auth } = usePage().props as any;
  const [dismissedNotifications, setDismissedNotifications] = useState<number[]>([]);
  
  const notifications = dashboardData?.notifications || [];
  const activeNotifications = notifications.filter((n: any) => !dismissedNotifications.includes(n.id));
  
  const dismissNotification = (id: number) => {
    setDismissedNotifications(prev => [...prev, id]);
  };

  const pageActions: PageAction[] = [
    {
      label: t('Refresh'),
      icon: <RefreshCw className="h-4 w-4" />,
      variant: 'outline',
      onClick: () => window.location.reload()
    },

  ];

  const stats = dashboardData?.stats || {
    totalViews: 1234,
    monthlyGrowth: 8.5
  };




  // ShareModal state variables removed



  return (
    <PageTemplate 
      title={t('Dashboard')}
      url="/dashboard"
      actions={pageActions}
    >
      <div className="space-y-8">
        {/* Active Notifications */}
        {activeNotifications.length > 0 && (
          <div className="space-y-3">
            {activeNotifications.map((notification: any) => (
              <div 
                key={notification.id}
                className="p-4 rounded-lg border-l-4 bg-gray-50 dark:bg-gray-800/50 relative"
                style={{ borderLeftColor: notification.color }}
              >
                <button
                  onClick={() => dismissNotification(notification.id)}
                  className="absolute top-2 right-2 p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-full transition-colors"
                >
                  <X className="h-4 w-4 text-gray-500" />
                </button>
                <div className="flex items-start space-x-3 pr-8">
                  <div 
                    className="w-3 h-3 rounded-full mt-1 flex-shrink-0" 
                    style={{ backgroundColor: notification.color }}
                  ></div>
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-1">{notification.title}</h4>
                    <p className="text-gray-600 dark:text-gray-300 text-sm">{notification.description}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                      {t('Valid until')}: {new Date(notification.to_date).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        {/* Key Metrics */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Total Customers')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{stats.totalCustomers?.toLocaleString() || 0}</h3>
                </div>
                <div className="rounded-full bg-purple-100 p-3 dark:bg-purple-900">
                  <Users className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Total Vendors')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{stats.totalVendors?.toLocaleString() || 0}</h3>
                </div>
                <div className="rounded-full bg-indigo-100 p-3 dark:bg-indigo-900">
                  <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Total Products')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{stats.totalProducts?.toLocaleString() || 0}</h3>
                </div>
                <div className="rounded-full bg-blue-100 p-3 dark:bg-blue-900">
                  <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Out Of Stock Items')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{stats.outOfStockItems || 0}</h3>
                </div>
                <div className="rounded-full bg-red-100 p-3 dark:bg-red-900">
                  <Activity className="h-5 w-5 text-red-600 dark:text-red-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Low Stock Items')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{stats.lowStockItems || 0}</h3>
                </div>
                <div className="rounded-full bg-yellow-100 p-3 dark:bg-yellow-900">
                  <BarChart3 className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Additional Metrics */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Total Sales')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{window.appSettings?.formatCurrency(stats.totalSales || 0) || `$${(stats.totalSales || 0).toLocaleString()}`}</h3>
                </div>
                <div className="rounded-full bg-green-100 p-3 dark:bg-green-900">
                  <DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Total Purchases')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{window.appSettings?.formatCurrency(stats.totalPurchases || 0) || `$${(stats.totalPurchases || 0).toLocaleString()}`}</h3>
                </div>
                <div className="rounded-full bg-orange-100 p-3 dark:bg-orange-900">
                  <TrendingUp className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Total Expenses')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{window.appSettings?.formatCurrency(stats.totalExpenses || 0) || `$${(stats.totalExpenses || 0).toLocaleString()}`}</h3>
                </div>
                <div className="rounded-full bg-slate-100 p-3 dark:bg-slate-900">
                  <Activity className="h-5 w-5 text-slate-600 dark:text-slate-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Today Sales')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{window.appSettings?.formatCurrency(stats.todaySales || 0) || `$${(stats.todaySales || 0).toLocaleString()}`}</h3>
                </div>
                <div className="rounded-full bg-emerald-100 p-3 dark:bg-emerald-900">
                  <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{t('Today Purchase')}</p>
                  <h3 className="mt-2 text-2xl font-bold">{window.appSettings?.formatCurrency(stats.todayPurchases || 0) || `$${(stats.todayPurchases || 0).toLocaleString()}`}</h3>
                </div>
                <div className="rounded-full bg-cyan-100 p-3 dark:bg-cyan-900">
                  <DollarSign className="h-5 w-5 text-cyan-600 dark:text-cyan-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Last 10 Days Chart */}
          <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                  <BarChart3 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                </div>
                {t('Last 10 Days Trend')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={stats.last10DaysData || []}>
                  <XAxis dataKey="date" fontSize={10} angle={-45} textAnchor="end" height={60} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Line type="monotone" dataKey="sales" stroke="#10b981" strokeWidth={3} name={t('Sales')} />
                  <Line type="monotone" dataKey="purchases" stroke="#3b82f6" strokeWidth={3} name={t('Purchases')} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
          
          {/* Recent Transactions */}
          <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center">
                  <Activity className="h-4 w-4 text-green-600 dark:text-green-400" />
                </div>
                {t('Recent Transactions')}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="max-h-64 overflow-y-auto">
                {stats.recentTransactions && stats.recentTransactions.length > 0 ? (
                  stats.recentTransactions.map((transaction, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border-b border-gray-50 dark:border-gray-800 last:border-b-0 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors duration-150">
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          transaction.type === 'sale' 
                            ? 'bg-green-50 dark:bg-green-900/20'
                            : 'bg-blue-50 dark:bg-blue-900/20'
                        }`}>
                          {transaction.type === 'sale' ? (
                            <TrendingUp className="h-5 w-5 text-green-500 dark:text-green-400" />
                          ) : (
                            <DollarSign className="h-5 w-5 text-blue-500 dark:text-blue-400" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-sm text-gray-900 dark:text-white truncate">
                              {transaction.reference}
                            </p>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              transaction.type === 'sale' 
                                ? 'bg-green-50 text-green-600 dark:bg-green-950/20 dark:text-green-400'
                                : 'bg-blue-50 text-blue-600 dark:bg-blue-950/20 dark:text-blue-400'
                            }`}>
                              {transaction.type === 'sale' ? t('Sale') : t('Purchase')}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {window.appSettings?.formatDateTime(transaction.date, false) || new Date(transaction.date).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className={`font-bold text-sm ${
                          transaction.type === 'sale' 
                            ? 'text-green-500 dark:text-green-400'
                            : 'text-blue-500 dark:text-blue-400'
                        }`}>
                          {window.appSettings?.formatCurrency(transaction.amount) || `$${transaction.amount.toLocaleString()}`}
                        </p>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-16 text-muted-foreground">
                    <div className="w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center mx-auto mb-4">
                      <Activity className="h-8 w-8 opacity-50" />
                    </div>
                    <h4 className="font-medium mb-1">{t('No transactions yet')}</h4>
                    <p className="text-sm">{t('Transactions will appear here once you start selling')}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Storage Usage */}
          <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
            <CardHeader className="pb-4">
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center">
                  <HardDrive className="h-4 w-4 text-purple-600 dark:text-purple-400" />
                </div>
                {t('Storage Usage')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {(() => {
                const storageUsedBytes = stats.storageUsedBytes || 0;
                const planStorageLimit = stats.planStorageLimit || 5;
                const usedPercentage = stats.storageUsagePercentage || 0;
                const remainingPercentage = Math.max(100 - usedPercentage, 0);
                
                const formatStorage = (bytes: number) => {
                  if (bytes < 1024) return `${bytes} B`;
                  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
                  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
                  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
                };
                
                return (
                  <>
                    <div className="flex items-center justify-center mb-6 relative">
                      <PieChart width={140} height={140}>
                        <Pie
                          data={[
                            { name: 'Used', value: usedPercentage },
                            { name: 'Free', value: remainingPercentage }
                          ]}
                          cx={70}
                          cy={70}
                          innerRadius={45}
                          outerRadius={60}
                          dataKey="value"
                        >
                          <Cell fill="var(--theme-color)" />
                          <Cell fill="#e5e7eb" />
                        </Pie>
                        <Tooltip formatter={(value) => [`${value}%`, 'Storage']} />
                      </PieChart>
                      <div className="absolute flex flex-col items-center">
                        <span className="text-xl font-bold text-primary">{usedPercentage}%</span>
                        <span className="text-sm text-muted-foreground">{t("Used")}</span>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <Progress value={usedPercentage} className="h-3" />
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground">
                          {formatStorage(storageUsedBytes)} of {planStorageLimit} GB used
                        </p>
                      </div>
                    </div>
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </div>

        {/* Monthly Summary */}
        <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <div className="w-6 h-6 rounded-full bg-emerald-100 dark:bg-emerald-900 flex items-center justify-center">
                <TrendingUp className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              </div>
              {t('Monthly Summary')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-3">
              <div className="p-4 rounded-lg bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/20 dark:to-green-900/20 border border-green-200 dark:border-green-800">
                <p className="font-medium text-green-700 dark:text-green-400 text-sm mb-1">{t('Monthly Sales')}</p>
                <p className="text-xl font-bold text-green-700 dark:text-green-400">
                  {window.appSettings?.formatCurrency(stats.monthlySales || 0) || `$${(stats.monthlySales || 0).toLocaleString()}`}
                </p>
              </div>
              
              <div className="p-4 rounded-lg bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/20 dark:to-purple-900/20 border border-purple-200 dark:border-purple-800">
                <p className="font-medium text-purple-700 dark:text-purple-400 text-sm mb-1">{t('Monthly Purchases')}</p>
                <p className="text-xl font-bold text-purple-700 dark:text-purple-400">
                  {window.appSettings?.formatCurrency(stats.monthlyPurchases || 0) || `$${(stats.monthlyPurchases || 0).toLocaleString()}`}
                </p>
              </div>
              
              <div className="p-4 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/20 dark:to-blue-900/20 border border-blue-200 dark:border-blue-800">
                <p className="font-medium text-blue-700 dark:text-blue-400 text-sm mb-1">{t('Net Profit')}</p>
                <p className="text-xl font-bold text-blue-700 dark:text-blue-400">
                  {window.appSettings?.formatCurrency((stats.monthlySales || 0) - (stats.monthlyPurchases || 0)) || `$${((stats.monthlySales || 0) - (stats.monthlyPurchases || 0)).toLocaleString()}`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Quick Actions Grid */}
        <Card className="shadow-sm hover:shadow-md transition-shadow duration-200">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="w-10 h-10 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
                <Plus className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              {t('Quick Actions')}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Link href={route('pos.index')} className="group flex items-center gap-4 p-4 rounded-xl border-2 border-dashed border-blue-200 hover:border-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/20 transition-all duration-200">
                <div className="w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <BarChart3 className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h4 className="font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors duration-200">{t('Start POS')}</h4>
                  <p className="text-sm text-muted-foreground group-hover:text-blue-500 dark:group-hover:text-blue-300 transition-colors duration-200">{t('Begin selling')}</p>
                </div>
              </Link>
              
              <Link href={route('products.index')} className="group flex items-center gap-4 p-4 rounded-xl border-2 border-dashed border-green-200 hover:border-green-400 hover:bg-green-50 dark:hover:bg-green-950/20 transition-all duration-200">
                <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <Plus className="h-6 w-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h4 className="font-semibold group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors duration-200">{t('Add Product')}</h4>
                  <p className="text-sm text-muted-foreground group-hover:text-green-500 dark:group-hover:text-green-300 transition-colors duration-200">{t('New inventory')}</p>
                </div>
              </Link>
              
              <Link href={route('customers.index')} className="group flex items-center gap-4 p-4 rounded-xl border-2 border-dashed border-purple-200 hover:border-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/20 transition-all duration-200">
                <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-900 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <Users className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h4 className="font-semibold group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors duration-200">{t('Add Customer')}</h4>
                  <p className="text-sm text-muted-foreground group-hover:text-purple-500 dark:group-hover:text-purple-300 transition-colors duration-200">{t('New customer')}</p>
                </div>
              </Link>
              
              <Link href={route('reports.sales')} className="group flex items-center gap-4 p-4 rounded-xl border-2 border-dashed border-orange-200 hover:border-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/20 transition-all duration-200">
                <div className="w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center group-hover:scale-110 transition-transform duration-200">
                  <TrendingUp className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <h4 className="font-semibold group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors duration-200">{t('View Reports')}</h4>
                  <p className="text-sm text-muted-foreground group-hover:text-orange-500 dark:group-hover:text-orange-300 transition-colors duration-200">{t('Analytics')}</p>
                </div>
              </Link>
            </div>
          </CardContent>
        </Card>


      </div>
      
      {/* Share Modal removed */}
    </PageTemplate>
  );
}