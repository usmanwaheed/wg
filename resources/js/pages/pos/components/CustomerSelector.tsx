import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { User, Search } from 'lucide-react';

interface Customer {
    id: number;
    name: string;
    email: string;
    phone: string;
}

interface Props {
    selectedCustomer: Customer;
    onCustomerSelect: (customer: Customer) => void;
    customers: Customer[];
}

export default function CustomerSelector({ selectedCustomer, onCustomerSelect, customers }: Props) {
    const [isSearching, setIsSearching] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');

    const filteredCustomers = useMemo(() => {
        if (!searchTerm.trim()) return customers;
        
        return customers.filter(customer => 
            customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
            customer.phone.includes(searchTerm)
        );
    }, [customers, searchTerm]);

    const handleCustomerSelect = (customer: Customer) => {
        onCustomerSelect(customer);
        setIsSearching(false);
        setSearchTerm('');
    };

    if (isSearching) {
        return (
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <h3 className="font-semibold flex items-center">
                        <User className="h-4 w-4 mr-2" />
                        Select Customer
                    </h3>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setIsSearching(false);
                            setSearchTerm('');
                        }}
                    >
                        Cancel
                    </Button>
                </div>

                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                        placeholder="Search customers..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                        autoFocus
                    />
                </div>

                <div className="max-h-48 overflow-auto space-y-2">
                    {filteredCustomers.length > 0 ? (
                        filteredCustomers.map((customer) => (
                            <Card 
                                key={customer.id}
                                className="cursor-pointer hover:bg-gray-50"
                                onClick={() => handleCustomerSelect(customer)}
                            >
                                <CardContent className="p-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h4 className="font-medium text-sm">{customer.name}</h4>
                                            <p className="text-xs text-gray-500">{customer.email}</p>
                                            <p className="text-xs text-gray-500">{customer.phone}</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    ) : searchTerm ? (
                        <div className="text-center py-4 text-gray-500">
                            No customers found
                        </div>
                    ) : (
                        <div className="text-center py-4 text-gray-500">
                            Start typing to search customers
                        </div>
                    )}
                </div>


            </div>
        );
    }

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="font-semibold flex items-center">
                    <User className="h-4 w-4 mr-2" />
                    Customer
                </h3>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsSearching(true)}
                >
                    Change
                </Button>
            </div>

            <Card>
                <CardContent className="p-3">
                    {selectedCustomer ? (
                        <div className="flex items-center justify-between">
                            <div className="flex-1 min-w-0">
                                <h4 className="font-medium text-sm truncate">{selectedCustomer.name}</h4>
                                <p className="text-xs text-gray-500 truncate">{selectedCustomer.email}</p>
                                {selectedCustomer.phone && (
                                    <p className="text-xs text-gray-500">{selectedCustomer.phone}</p>
                                )}
                            </div>
                            {selectedCustomer.email === 'walkin@default.com' && (
                                <Badge variant="secondary" className="text-xs">
                                    Walk-in
                                </Badge>
                            )}
                        </div>
                    ) : (
                        <div className="text-center py-2 text-gray-500">
                            No customer selected
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}