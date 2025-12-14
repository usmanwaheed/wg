import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { useLayout } from '@/contexts/LayoutContext';
import { useSidebarSettings } from '@/contexts/SidebarContext';
import { useBrand } from '@/contexts/BrandContext';
import { type NavItem } from '@/types';
import { Link, usePage, router } from '@inertiajs/react';
import { BookOpen, Folder, LayoutGrid, ShoppingBag, Users, Tag, FileIcon, Settings, BarChart, Barcode, FileText, Briefcase, CheckSquare, Calendar, CreditCard, Ticket, Gift, DollarSign, MessageSquare, CalendarDays, Palette, Image, Mail, ChevronDown, Building2, Globe, Calculator, Receipt } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import AppLogo from './app-logo';
import { useEffect, useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { hasPermission } from '@/utils/authorization';
import { toast } from '@/components/custom-toast';


export function AppSidebar() {
    const { t, i18n } = useTranslation();
    const { auth } = usePage().props as any;
    const userRole = auth.user?.type || auth.user?.role;
    const permissions = auth?.permissions || [];
    
    // Get current direction
    const isRtl = document.documentElement.dir === 'rtl';
    

    const getSuperAdminNavItems = (): NavItem[] => [
        {
            title: t('Dashboard'),
            href: route('dashboard'),
            icon: LayoutGrid,
        },

        {
            title: t('Companies'),
            href: route('companies.index'),
            icon: Briefcase,
        },
        {
            title: t('Media Library'),
            href: route('media-library'),
            icon: Image,
        },


        {
            title: t('Plans'),
            icon: CreditCard,
            children: [
                {
                    title: t('Plan'),
                    href: route('plans.index')
                },
                {
                    title: t('Plan Request'),
                    href: route('plan-requests.index')
                },
                {
                    title: t('Plan Orders'),
                    href: route('plan-orders.index')
                }
            ]
        },
        {
            title: t('Coupons'),
            href: route('coupons.index'),
            icon: Settings,
        },

        {
            title: t('Currencies'),
            href: route('currencies.index'),
            icon: DollarSign,
        },
        {
            title: t('Referral Program'),
            href: route('referral.index'),
            icon: Gift,
        },
        {
            title: t('Landing Page'),
            icon: Palette,
            children: [
                {
                    title: t('Landing Page'),
                    href: route('landing-page')
                },
                {
                    title: t('Custom Pages'),
                    href: route('landing-page.custom-pages.index')
                }
            ]
        },
        {
            title: t('Contact Messages'),
            href: route('contacts.index'),
            icon: MessageSquare,
        },
        {
            title: t('Newsletter Subscribers'),
            href: route('newsletter-subscribers.index'),
            icon: Mail,
        },
        {
            title: t('Email Templates'),
            href: route('email-templates.index'),
            icon: Mail,
        },
        {
            title: t('Settings'),
            href: route('settings'),
            icon: Settings,
        }
    ];

    const getCompanyNavItems = (): NavItem[] => {
        const items: NavItem[] = [];
        
        // Dashboard
        if (hasPermission(permissions, 'manage-dashboard')) {
            items.push({
                title: t('Dashboard'),
                href: route('dashboard'),
                icon: LayoutGrid,
            });
        }

        // POS
        if (hasPermission(permissions, 'view-pos')) {
            items.push({
                title: t('POS'),
                href: route('pos.index'),
                icon: Calculator,
            });
        }

        // POS Sales is handled separately above, no need for duplicate Sales entry here

        // Purchase Management
        const purchaseChildren = [];
        if (hasPermission(permissions, 'view-purchases')) {
            purchaseChildren.push({
                title: t('Purchases'),
                href: route('purchases.index')
            });
        }
        if (hasPermission(permissions, 'view-purchase-returns')) {
            purchaseChildren.push({
                title: t('Purchase Returns'),
                href: route('purchase-returns.index')
            });
        }
        if (purchaseChildren.length > 0) {
            items.push({
                title: t('Purchase Management'),
                icon: FileText,
                children: purchaseChildren
            });
        }

        // Quotations
        if (hasPermission(permissions, 'view-quotations')) {
            items.push({
                title: t('Quotations'),
                href: route('quotations.index'),
                icon: BookOpen,
            });
        }

        // Sales Management
        const salesChildren = [];
        if (hasPermission(permissions, 'view-sales')) {
            salesChildren.push({
                title: t('Sales'),
                href: route('sales.index')
            });
        }
        if (hasPermission(permissions, 'view-sale-returns')) {
            salesChildren.push({
                title: t('Sale Returns'),
                href: route('sale-returns.index')
            });
        }
        if (salesChildren.length > 0) {
            items.push({
                title: t('Sales Management'),
                icon: Receipt,
                children: salesChildren
            });
        }

        // Reports
        if (hasPermission(permissions, 'view-reports')) {
            items.push({
                title: t('Reports'),
                icon: BarChart,
                children: [
                    {
                        title: t('Sales Report'),
                        href: route('reports.sales')
                    },
                    {
                        title: t('Financial Report'),
                        href: route('reports.financial')
                    },
                    {
                        title: t('Inventory Report'),
                        href: route('reports.inventory')
                    },
                    {
                        title: t('Customer Report'),
                        href: route('reports.customer-analytics')
                    },
                    {
                        title: t('Tax Report'),
                        href: route('reports.tax')
                    },
                    {
                        title: t('Purchase Report'),
                        href: route('reports.purchase')
                    },
                    {
                        title: t('Expense Report'),
                        href: route('reports.expense')
                    },
                    {
                        title: t('Vendor Report'),
                        href: route('reports.vendor')
                    }
                ]
            });
        }

        // Staff Management
        const staffChildren = [];
        if (hasPermission(permissions, 'manage-users')) {
            staffChildren.push({
                title: t('Users'),
                href: route('users.index')
            });
        }
        if (hasPermission(permissions, 'manage-roles')) {
            staffChildren.push({
                title: t('Roles'),
                href: route('roles.index')
            });
        }
        if (staffChildren.length > 0) {
            items.push({
                title: t('Staff Management'),
                icon: Users,
                children: staffChildren
            });
        }

        // POS Management
        const posChildren = [];
        if (hasPermission(permissions, 'view-branches')) {
            posChildren.push({
                title: t('Branches'),
                href: route('branches.index')
            });
        }
        if (hasPermission(permissions, 'view-cash-registers')) {
            posChildren.push({
                title: t('Cash Registers'),
                href: route('cash-registers.index')
            });
        }
        if (posChildren.length > 0) {
            items.push({
                title: t('POS Management'),
                icon: Building2,
                children: posChildren
            });
        }

        // Contacts
        const contactChildren = [];
        if (hasPermission(permissions, 'view-customers')) {
            contactChildren.push({
                title: t('Customers'),
                href: route('customers.index')
            });
        }
        if (hasPermission(permissions, 'view-vendors')) {
            contactChildren.push({
                title: t('Vendors'),
                href: route('vendors.index')
            });
        }
        if (contactChildren.length > 0) {
            items.push({
                title: t('Contacts'),
                icon: Users,
                children: contactChildren
            });
        }

        // Product Management
        const productChildren = [];
        if (hasPermission(permissions, 'view-categories')) {
            productChildren.push({
                title: t('Categories'),
                href: route('categories.index')
            });
        }
        if (hasPermission(permissions, 'view-brands')) {
            productChildren.push({
                title: t('Brands'),
                href: route('brands.index')
            });
        }
        if (hasPermission(permissions, 'view-units')) {
            productChildren.push({
                title: t('Units'),
                href: route('units.index')
            });
        }
        if (hasPermission(permissions, 'view-taxes')) {
            productChildren.push({
                title: t('Taxes'),
                href: route('taxes.index')
            });
        }
        if (hasPermission(permissions, 'view-products')) {
            productChildren.push({
                title: t('Products'),
                href: route('products.index')
            });
        }
        if (hasPermission(permissions, 'view-products')) {
            productChildren.push({
                title: t('Barcode Print'),
                href: route('barcode-print.index')
            });
        }
        if (productChildren.length > 0) {
            items.push({
                title: t('Product Management'),
                icon: ShoppingBag,
                children: productChildren
            });
        }

        // Expense Management
        const expenseChildren = [];
        if (hasPermission(permissions, 'view-expense-categories')) {
            expenseChildren.push({
                title: t('Expense Categories'),
                href: route('expense-categories.index')
            });
        }
        if (hasPermission(permissions, 'view-expenses')) {
            expenseChildren.push({
                title: t('Expenses'),
                href: route('expenses.index')
            });
        }
        if (expenseChildren.length > 0) {
            items.push({
                title: t('Expense Management'),
                icon: Receipt,
                children: expenseChildren
            });
        }

        // Plans
        // Plans - available to all company users
        const planChildren = [];
        if (hasPermission(permissions, 'manage-plans')) {
            planChildren.push({
                title: t('Plan'),
                href: route('plans.index')
            });
        }
        if (hasPermission(permissions, 'manage-plan-requests')) {
            planChildren.push({
                title: t('My Plan Request'),
                href: route('plan-requests.index')
            });
        }
        if (hasPermission(permissions, 'manage-plan-orders')) {
            planChildren.push({
                title: t('My Plan Order'),
                href: route('plan-orders.index')
            });
        }
        if (planChildren.length > 0) {
            items.push({
                title: t('Plans'),
                icon: CreditCard,
                children: planChildren
            });
        }
        // Referral Program
        if (hasPermission(permissions, 'manage-referral')) {
            items.push({
                title: t('Referral Program'),
                href: route('referral.index'),
                icon: Gift,
            });
        }
        // Media Library
        if (hasPermission(permissions, 'manage-media')) {
            items.push({
                title: t('Media Library'),
                href: route('media-library'),
                icon: Image,
            });
        }
        // Notifications
        if (hasPermission(permissions, 'view-notifications')) {
            items.push({
                title: t('Notifications'),
                href: route('notifications.index'),
                icon: MessageSquare,
            });
        }

        // Notification Templates
        if (hasPermission(permissions, 'view-notification-templates')) {
            items.push({
                title: t('Notification Templates'),
                href: route('notification-templates.index'),
                icon: FileText,
            });
        }

        // System
        if (hasPermission(permissions, 'manage-settings')) {
            items.push({
                title: t('Settings'),
                href: route('settings'),
                icon: Settings,
            });
        }

        return items;
    };

    const mainNavItems = userRole === 'superadmin' ? getSuperAdminNavItems() : getCompanyNavItems();

    const { position, effectivePosition } = useLayout();
    const { variant, collapsible, style } = useSidebarSettings();
    const { logoLight, logoDark, favicon, updateBrandSettings } = useBrand();
    const [sidebarStyle, setSidebarStyle] = useState({});

    useEffect(() => {

        // Apply styles based on sidebar style
        if (style === 'colored') {
            setSidebarStyle({ backgroundColor: 'var(--primary)', color: 'white' });
        } else if (style === 'gradient') {
            setSidebarStyle({
                background: 'linear-gradient(to bottom, var(--primary), color-mix(in srgb, var(--primary), transparent 20%))',
                color: 'white'
            });
        } else {
            setSidebarStyle({});
        }
    }, [style]);

    const filteredNavItems = mainNavItems;
    
    // Get the first available menu item's href for logo link
    const getFirstAvailableHref = () => {
        if (filteredNavItems.length === 0) return route('dashboard');
        
        const firstItem = filteredNavItems[0];
        if (firstItem.href) {
            return firstItem.href;
        } else if (firstItem.children && firstItem.children.length > 0) {
            return firstItem.children[0].href || route('dashboard');
        }
        return route('dashboard');
    };

    return (
        <Sidebar
            side={effectivePosition}
            collapsible={collapsible}
            variant={variant}
            className={style !== 'plain' ? 'sidebar-custom-style' : ''}
        >
            <SidebarHeader className={style !== 'plain' ? 'sidebar-styled' : ''} style={sidebarStyle}>
                <div className="flex justify-center items-center p-2">
                    <Link href={getFirstAvailableHref()} prefetch className="flex items-center justify-center">
                        {/* Logo for expanded sidebar */}
                        <div className="h-12 group-data-[collapsible=icon]:hidden flex items-center">
                            {(() => {
                                const isDark = document.documentElement.classList.contains('dark');
                                const currentLogo = isDark ? logoLight : logoDark;
                                const displayUrl = currentLogo ? (
                                    currentLogo.startsWith('http') ? currentLogo : 
                                    currentLogo.startsWith('/storage/') ? `${window.location.origin}${currentLogo}` :
                                    currentLogo.startsWith('/') ? `${window.location.origin}${currentLogo}` : currentLogo
                                ) : '';
                                
                                return displayUrl ? (
                                    <img
                                        key={`${currentLogo}-${Date.now()}`}
                                        src={displayUrl}
                                        alt="Logo"
                                        className="h-10 w-auto max-w-[180px] transition-all duration-200"
                                        onError={() => updateBrandSettings({ [isDark ? 'logoLight' : 'logoDark']: '' })}
                                    />
                                ) : (
                                    <div className="h-12 text-inherit font-semibold flex items-center text-lg tracking-tight">
                                        WorkDo
                                    </div>
                                );
                            })()} 
                        </div>

                        {/* Icon for collapsed sidebar */}
                        <div className="h-8 w-8 hidden group-data-[collapsible=icon]:block">
                            {(() => {
                                const displayFavicon = favicon ? (
                                    favicon.startsWith('http') ? favicon : 
                                    favicon.startsWith('/storage/') ? `${window.location.origin}${favicon}` :
                                    favicon.startsWith('/') ? `${window.location.origin}${favicon}` : favicon
                                ) : '';
                                
                                return displayFavicon ? (
                                    <img
                                        key={`${favicon}-${Date.now()}`}
                                        src={displayFavicon}
                                        alt="Icon"
                                        className="h-8 w-8 transition-all duration-200"
                                        onError={() => updateBrandSettings({ favicon: '' })}
                                    />
                                ) : (
                                    <div className="h-8 w-8 bg-primary text-white rounded flex items-center justify-center font-bold shadow-sm">
                                        W
                                    </div>
                                );
                            })()} 
                        </div>
                    </Link>
                </div>
                
            </SidebarHeader>

            <SidebarContent>
                <div style={sidebarStyle} className={`h-full ${style !== 'plain' ? 'sidebar-styled' : ''}`}>
                    <NavMain items={filteredNavItems} position={effectivePosition} />
                </div>
            </SidebarContent>

            <SidebarFooter>
                {/* <NavFooter items={footerNavItems} className="mt-auto" position={position} /> */}
                {/* Profile menu moved to header */}
            </SidebarFooter>
        </Sidebar>
    );
}