import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DollarSign, Calculator } from 'lucide-react';
import axios from 'axios';

interface Branch {
    id: number;
    name: string;
}

interface CashRegister {
    id: number;
    name: string;
    current_balance: number;
    branch: Branch;
}

interface PosSession {
    id: number;
    session_number: string;
    opening_balance: number;
    total_sales: number;
    total_sales_amount: number;
    cash_register: CashRegister;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    cashRegisters: CashRegister[];
    onSessionStart: (session: PosSession) => void;
}

export default function SessionModal({ isOpen, onClose, cashRegisters, onSessionStart }: Props) {
    const [selectedCashRegister, setSelectedCashRegister] = useState<string>('');
    const [openingBalance, setOpeningBalance] = useState('');
    const [loading, setLoading] = useState(false);


    const selectedRegister = cashRegisters.find(cr => cr.id.toString() === selectedCashRegister);

    const handleStartSession = async () => {
        if (!selectedCashRegister || !openingBalance) return;

        setLoading(true);
        try {
            const response = await axios.post(route('pos.sessions.store'), {
                cash_register_id: parseInt(selectedCashRegister),
                opening_balance: parseFloat(openingBalance)
            });

            if (response.data.success) {
                onSessionStart(response.data.session);
            }
        } catch (error) {
            console.error('Error starting session:', error);
            // TODO: Show error message
        } finally {
            setLoading(false);
        }
    };

    const useCurrentBalance = () => {
        if (selectedRegister) {
            setOpeningBalance(parseFloat(selectedRegister.current_balance || 0).toString());
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Start POS Session</DialogTitle>
                </DialogHeader>

                <div className="space-y-6">
                    <div className="text-sm text-gray-600">
                        You need to start a POS session before you can begin making sales.
                    </div>

                    {/* Cash Register Selection */}
                    <div>
                        <Label htmlFor="cashRegister">Select Cash Register</Label>
                        <Select value={selectedCashRegister} onValueChange={setSelectedCashRegister}>
                            <SelectTrigger>
                                <SelectValue placeholder="Choose a cash register" />
                            </SelectTrigger>
                            <SelectContent className="z-[60000]">
                                {cashRegisters.map((register) => (
                                    <SelectItem key={register.id} value={register.id.toString()}>
                                        {register.name} - {register.branch?.name || 'No Branch'}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                    </div>

                    {/* Selected Register Info */}
                    {selectedRegister && (
                        <Card>
                            <CardContent className="p-4">
                                <div className="space-y-2">
                                    <div className="flex justify-between text-sm">
                                        <span>Branch:</span>
                                        <span className="font-medium">{selectedRegister.branch.name}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span>Current Balance:</span>
                                        <span className="font-medium">
                                            ${parseFloat(selectedRegister.current_balance || 0).toFixed(2)}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Opening Balance */}
                    <div>
                        <Label htmlFor="openingBalance">Opening Balance</Label>
                        <div className="flex space-x-2 mt-1">
                            <Input
                                id="openingBalance"
                                type="number"
                                value={openingBalance}
                                onChange={(e) => setOpeningBalance(e.target.value)}
                                placeholder="0.00"
                                min="0"
                                step="0.01"
                                className="flex-1"
                            />
                            {selectedRegister && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={useCurrentBalance}
                                    className="whitespace-nowrap"
                                >
                                    <Calculator className="h-4 w-4 mr-1" />
                                    Use Current
                                </Button>
                            )}
                        </div>
                        <p className="text-xs text-gray-500 mt-1">
                            Enter the actual cash amount in the register to start your session
                        </p>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex space-x-3">
                        <Button variant="outline" onClick={onClose} className="flex-1">
                            Cancel
                        </Button>
                        <Button 
                            onClick={handleStartSession}
                            disabled={!selectedCashRegister || !openingBalance || loading}
                            className="flex-1"
                        >
                            <DollarSign className="h-4 w-4 mr-2" />
                            {loading ? 'Starting...' : 'Start Session'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}