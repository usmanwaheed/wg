import React from 'react';
import { useTranslation } from 'react-i18next';
import ReactCountryFlag from 'react-country-flag';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Globe } from 'lucide-react';
import { usePage, router } from '@inertiajs/react';
import { toast } from '@/components/custom-toast';

interface Language {
    code: string;
    name: string;
    countryCode: string;
    enabled?: boolean;
}

// Import languages from the JSON file
import languageData from '@/../../resources/lang/language.json';

export const LanguageSwitcher: React.FC = () => {
    const { i18n, t } = useTranslation();
    const { auth } = usePage().props as any;
    const currentLanguage = React.useMemo(() => 
        languageData.find(lang => lang.code === i18n.language) || languageData[0],
        [i18n.language]
    );

    const isAuthenticated = auth?.user;
    const isSuperAdmin = auth?.user?.type === 'superadmin' || auth?.user?.type === 'super admin';
    
    // Create language modal state
    const [showCreateModal, setShowCreateModal] = React.useState(false);
    const [createForm, setCreateForm] = React.useState({ code: '', name: '', countryCode: '' });
    const [createLoading, setCreateLoading] = React.useState(false);
    
    // Create language handler
    const handleCreateLanguage = async (e: React.FormEvent) => {
        e.preventDefault();
        setCreateLoading(true);
        
        try {
            const response = await fetch(route('language.add'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '',
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify(createForm),
            });
            
            const data = await response.json();
            
            if (data.success) {
                toast.success(data.success);
                setShowCreateModal(false);
                setCreateForm({ code: '', name: '', countryCode: '' });
                window.location.reload();
            } else {
                toast.error(data.error || t('Failed to add language'));
            }
        } catch (error) {
            toast.error(t('Failed to add language'));
        } finally {
            setCreateLoading(false);
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="flex items-center gap-2 h-8 rounded-md">
                    <Globe className="h-4 w-4" />
                    <span className="text-sm font-medium hidden md:inline-block">
                        {currentLanguage.name}
                    </span>
                    <ReactCountryFlag
                        countryCode={currentLanguage.countryCode}
                        svg
                        style={{
                            width: '1.2em',
                            height: '1.2em',
                        }}
                    />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuGroup>
                    {languageData.filter(language => language.enabled !== false).map((language) => (
                        <DropdownMenuItem
                            key={language.code}
                            onClick={() => i18n.changeLanguage(language.code)}
                            className="flex items-center gap-2"
                        >
                            <ReactCountryFlag
                                countryCode={language.countryCode}
                                svg
                                style={{
                                    width: '1.2em',
                                    height: '1.2em',
                                }}
                            />
                            <span>{language.name}</span>
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuGroup>
                {isSuperAdmin && (
                    <>
                        <DropdownMenuSeparator />
                        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
                            <DialogTrigger asChild>
                                <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="justify-center text-primary font-semibold cursor-pointer">
                                    {t('Create Language')}
                                </DropdownMenuItem>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>{t('Create Language')}</DialogTitle>
                                </DialogHeader>
                                <form onSubmit={handleCreateLanguage} className="space-y-4">
                                    <div>
                                        <Label htmlFor="code">{t('Code')}</Label>
                                        <Input
                                            id="code"
                                            value={createForm.code}
                                            onChange={(e) => setCreateForm(prev => ({ ...prev, code: e.target.value }))}
                                            placeholder="e.g., fr, de, ja"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="name">{t('Name')}</Label>
                                        <Input
                                            id="name"
                                            value={createForm.name}
                                            onChange={(e) => setCreateForm(prev => ({ ...prev, name: e.target.value }))}
                                            placeholder="e.g., Français, Deutsch, 日本語"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <Label htmlFor="countryCode">{t('Country Code')}</Label>
                                        <Input
                                            id="countryCode"
                                            value={createForm.countryCode}
                                            onChange={(e) => setCreateForm(prev => ({ ...prev, countryCode: e.target.value.toUpperCase() }))}
                                            placeholder="e.g., FR, DE, JP"
                                            maxLength={2}
                                            required
                                        />
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                                            {t('Cancel')}
                                        </Button>
                                        <Button type="submit" disabled={createLoading}>
                                            {createLoading ? t('Creating...') : t('Create')}
                                        </Button>
                                    </div>
                                </form>
                            </DialogContent>
                        </Dialog>
                        <DropdownMenuItem asChild className="justify-center text-primary font-semibold cursor-pointer">
                            <a href={route('manage-language')} rel="noopener noreferrer">
                                {t('Manage Language')}
                            </a>
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}; 