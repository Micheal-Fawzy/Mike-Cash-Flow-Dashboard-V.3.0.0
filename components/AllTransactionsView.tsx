
import React, { useMemo, useState, useEffect } from 'react';
import type { Transaction } from '../types.ts';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface AllTransactionsViewProps {
  transactions: Transaction[];
  onDescriptionChange: (id: string, description: string) => void;
  onAddNewTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  onDeleteTransaction: (id: string) => void;
  onEditTransaction: (transaction: Transaction) => void;
  outflowCategories: string[];
  inflowCategories: string[];
}

export const AllTransactionsView: React.FC<AllTransactionsViewProps> = ({ 
    transactions, onDescriptionChange, onAddNewTransaction, onDeleteTransaction, onEditTransaction, outflowCategories, inflowCategories 
}) => {
    const { t, locale } = useLanguage();
    const [searchTerm, setSearchTerm] = useState('');
    const [filterCategory, setFilterCategory] = useState('all');
    const [filterType, setFilterType] = useState('all'); // 'all', 'inflow', 'outflow'

    // New Transaction State
    const [isAdding, setIsAdding] = useState(false);
    const [newTxDate, setNewTxDate] = useState(new Date().toISOString().split('T')[0]);
    const [newTxCategory, setNewTxCategory] = useState('');
    const [newTxAmount, setNewTxAmount] = useState('');
    const [newTxDesc, setNewTxDesc] = useState('');
    
    // Editing State
    const [editingTxId, setEditingTxId] = useState<string | null>(null);
    const [editTxData, setEditTxData] = useState<Partial<Transaction>>({});

    // Sorting state
    const [sortConfig, setSortConfig] = useState<{ key: keyof Transaction; direction: 'asc' | 'desc' } | null>({ key: 'date', direction: 'desc' });

    const sortedTransactions = useMemo(() => {
        let sortableItems = [...transactions];
        if (sortConfig !== null) {
            sortableItems.sort((a, b) => {
                // Handle optional description safely
                const aValue = a[sortConfig.key] ?? '';
                const bValue = b[sortConfig.key] ?? '';

                if (aValue < bValue) {
                    return sortConfig.direction === 'asc' ? -1 : 1;
                }
                if (aValue > bValue) {
                    return sortConfig.direction === 'asc' ? 1 : -1;
                }
                return 0;
            });
        }
        return sortableItems;
    }, [transactions, sortConfig]);

    const filteredTransactions = useMemo(() => {
        return sortedTransactions.filter(t => {
            const matchesSearch = 
                t.category.toLowerCase().includes(searchTerm.toLowerCase()) || 
                (t.description && t.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
                t.date.includes(searchTerm);
            
            const matchesCategory = filterCategory === 'all' || t.category === filterCategory;
            
            const isInflow = inflowCategories.includes(t.category);
            const isOutflow = outflowCategories.includes(t.category);
            
            let matchesType = true;
            if (filterType === 'inflow') matchesType = isInflow;
            if (filterType === 'outflow') matchesType = isOutflow;

            return matchesSearch && matchesCategory && matchesType;
        });
    }, [sortedTransactions, searchTerm, filterCategory, filterType, inflowCategories, outflowCategories]);

    const requestSort = (key: keyof Transaction) => {
        let direction: 'asc' | 'desc' = 'asc';
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const handleAddSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTxDate || !newTxCategory || !newTxAmount) return;
        onAddNewTransaction({
            date: newTxDate,
            category: newTxCategory,
            amount: Number(newTxAmount),
            description: newTxDesc
        });
        setIsAdding(false);
        setNewTxAmount('');
        setNewTxDesc('');
        setNewTxCategory('');
    };

    const startEditing = (tx: Transaction) => {
        setEditingTxId(tx.id);
        setEditTxData({ ...tx });
    };

    const cancelEditing = () => {
        setEditingTxId(null);
        setEditTxData({});
    };

    const saveEditing = () => {
        if (editingTxId && editTxData.date && editTxData.category && editTxData.amount !== undefined) {
            onEditTransaction({
                id: editingTxId,
                date: editTxData.date,
                category: editTxData.category,
                amount: Number(editTxData.amount),
                description: editTxData.description
            });
            setEditingTxId(null);
            setEditTxData({});
        }
    };

    const formatNumber = (num: number) => new Intl.NumberFormat(locale).format(num);

    return (
        <div className="space-y-6 pb-20 md:pb-0">
             {/* Header & Controls */}
            <div className="bg-white dark:bg-gray-800 p-4 md:p-6 rounded-xl shadow-lg">
                 <div className="flex flex-col md:flex-row justify-between items-center gap-4 mb-6">
                    <h2 className="text-2xl font-bold text-teal-600 dark:text-teal-400">{t('transactions.title')}</h2>
                    <button 
                        onClick={() => setIsAdding(!isAdding)}
                        className="w-full md:w-auto bg-teal-600 text-white px-6 py-2 rounded-lg hover:bg-teal-700 transition shadow-md font-bold"
                    >
                        {isAdding ? t('common.cancel') : t('transactions.new_transaction')}
                    </button>
                </div>

                {isAdding && (
                    <form onSubmit={handleAddSubmit} className="bg-gray-100 dark:bg-gray-700 p-4 rounded-lg mb-6 grid grid-cols-1 md:grid-cols-5 gap-3 animate-fade-in">
                        <input type="date" value={newTxDate} onChange={e => setNewTxDate(e.target.value)} className="p-2 rounded border border-gray-300 dark:border-gray-600 dark:bg-gray-800" required />
                        <select value={newTxCategory} onChange={e => setNewTxCategory(e.target.value)} className="p-2 rounded border border-gray-300 dark:border-gray-600 dark:bg-gray-800" required>
                            <option value="">{t('common.category')}...</option>
                            <optgroup label={t('transactions.outflow')}>
                                {outflowCategories.map(c => <option key={c} value={c}>{c}</option>)}
                            </optgroup>
                            <optgroup label={t('transactions.inflow')}>
                                {inflowCategories.map(c => <option key={c} value={c}>{c}</option>)}
                            </optgroup>
                        </select>
                        <input type="number" placeholder={t('common.amount')} value={newTxAmount} onChange={e => setNewTxAmount(e.target.value)} className="p-2 rounded border border-gray-300 dark:border-gray-600 dark:bg-gray-800" required />
                        <input type="text" placeholder={t('transactions.desc_optional')} value={newTxDesc} onChange={e => setNewTxDesc(e.target.value)} className="p-2 rounded border border-gray-300 dark:border-gray-600 dark:bg-gray-800" />
                        <button type="submit" className="bg-blue-600 text-white rounded font-bold hover:bg-blue-700">{t('common.save')}</button>
                    </form>
                )}

                <div className="flex flex-col md:flex-row gap-3">
                    <input 
                        type="text" 
                        placeholder={t('transactions.search_placeholder')} 
                        value={searchTerm} 
                        onChange={(e) => setSearchTerm(e.target.value)} 
                        className="flex-1 p-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 focus:ring-2 focus:ring-teal-500 outline-none"
                    />
                    <select 
                        value={filterCategory} 
                        onChange={(e) => setFilterCategory(e.target.value)} 
                        className="p-2 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 outline-none"
                    >
                        <option value="all">{t('transactions.all_categories')}</option>
                        {outflowCategories.map(c => <option key={c} value={c}>{c}</option>)}
                        {inflowCategories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <div className="flex rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600">
                         <button 
                            onClick={() => setFilterType('all')} 
                            className={`px-4 py-2 text-sm font-medium ${filterType === 'all' ? 'bg-teal-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
                         >
                             {t('transactions.all_types')}
                         </button>
                         <button 
                            onClick={() => setFilterType('inflow')} 
                            className={`px-4 py-2 text-sm font-medium ${filterType === 'inflow' ? 'bg-teal-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
                         >
                             {t('transactions.inflow')}
                         </button>
                         <button 
                            onClick={() => setFilterType('outflow')} 
                            className={`px-4 py-2 text-sm font-medium ${filterType === 'outflow' ? 'bg-teal-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'}`}
                         >
                             {t('transactions.outflow')}
                         </button>
                    </div>
                </div>
            </div>

            {/* Mobile View: Cards */}
            <div className="md:hidden">
                {filteredTransactions.map(transaction => {
                    if (editingTxId === transaction.id) {
                        return (
                             <div key={transaction.id} className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg shadow-md border border-blue-200 dark:border-blue-800 mb-4">
                                <div className="flex flex-col gap-3">
                                    <input type="date" value={editTxData.date} onChange={e => setEditTxData({...editTxData, date: e.target.value})} className="p-2 rounded border border-gray-300 dark:bg-gray-700 dark:border-gray-600" />
                                    <select value={editTxData.category} onChange={e => setEditTxData({...editTxData, category: e.target.value})} className="p-2 rounded border border-gray-300 dark:bg-gray-700 dark:border-gray-600">
                                         <optgroup label={t('transactions.outflow')}>
                                            {outflowCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                        </optgroup>
                                        <optgroup label={t('transactions.inflow')}>
                                            {inflowCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                        </optgroup>
                                    </select>
                                    <input type="number" value={editTxData.amount} onChange={e => setEditTxData({...editTxData, amount: Number(e.target.value)})} className="p-2 rounded border border-gray-300 dark:bg-gray-700 dark:border-gray-600" placeholder={t('common.amount')} />
                                    <input type="text" value={editTxData.description || ''} onChange={e => setEditTxData({...editTxData, description: e.target.value})} className="p-2 rounded border border-gray-300 dark:bg-gray-700 dark:border-gray-600" placeholder={t('common.description')} />
                                    <div className="flex gap-2 mt-2">
                                        <button onClick={saveEditing} className="flex-1 bg-green-600 text-white py-2 rounded">{t('common.save')}</button>
                                        <button onClick={cancelEditing} className="flex-1 bg-gray-400 text-white py-2 rounded">{t('common.cancel')}</button>
                                    </div>
                                </div>
                             </div>
                        );
                    }
                    
                    const isInflow = inflowCategories.includes(transaction.category);
                    return (
                        <div key={transaction.id} className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-md border-l-4 ltr:border-l-4 ltr:border-r-0 rtl:border-r-4 rtl:border-l-0 border-teal-500 mb-4">
                            <div className="flex justify-between items-start mb-2">
                                <div>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{transaction.date}</p>
                                    <h3 className="font-bold text-lg text-gray-800 dark:text-white">{transaction.category}</h3>
                                </div>
                                <div className={`text-lg font-bold ${isInflow ? 'text-green-600' : 'text-red-600'}`}>
                                    {formatNumber(transaction.amount)}
                                </div>
                            </div>
                            <div className="bg-gray-50 dark:bg-gray-700/50 p-2 rounded mb-3 text-sm text-gray-600 dark:text-gray-300 min-h-[30px]">
                                {transaction.description || <span className="text-gray-400 italic">{t('transactions.desc_optional')}</span>}
                            </div>
                            <div className="flex justify-end gap-2">
                                 <button 
                                    onClick={() => startEditing(transaction)}
                                    className="text-blue-500 text-sm font-semibold px-3 py-1 rounded hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-blue-200 dark:border-blue-800"
                                 >
                                     {t('common.edit')}
                                 </button>
                                 <button 
                                    onClick={() => onDeleteTransaction(transaction.id)}
                                    className="text-red-500 text-sm font-semibold px-3 py-1 rounded hover:bg-red-50 dark:hover:bg-red-900/20 border border-red-200 dark:border-red-800"
                                 >
                                     {t('common.delete')}
                                 </button>
                            </div>
                        </div>
                    );
                })}
                {filteredTransactions.length === 0 && (
                    <div className="text-center py-10 text-gray-500">{t('transactions.no_transactions')}</div>
                )}
            </div>

            {/* Desktop View: Table */}
            <div className="hidden md:block bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-right rtl:text-right ltr:text-left">
                        <thead className="bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 uppercase font-bold">
                            <tr>
                                <th className="px-6 py-4 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition" onClick={() => requestSort('date')}>{t('common.date')} {sortConfig?.key === 'date' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                                <th className="px-6 py-4 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition" onClick={() => requestSort('category')}>{t('common.category')} {sortConfig?.key === 'category' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                                <th className="px-6 py-4 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-600 transition" onClick={() => requestSort('amount')}>{t('common.amount')} {sortConfig?.key === 'amount' && (sortConfig.direction === 'asc' ? '↑' : '↓')}</th>
                                <th className="px-6 py-4">{t('common.description')}</th>
                                <th className="px-6 py-4">{t('common.actions')}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                            {filteredTransactions.map(transaction => {
                                if (editingTxId === transaction.id) {
                                    return (
                                        <tr key={transaction.id} className="bg-blue-50 dark:bg-blue-900/20">
                                            <td className="px-6 py-4"><input type="date" value={editTxData.date} onChange={e => setEditTxData({...editTxData, date: e.target.value})} className="w-full p-1 rounded border border-gray-300 dark:bg-gray-700" /></td>
                                            <td className="px-6 py-4">
                                                <select value={editTxData.category} onChange={e => setEditTxData({...editTxData, category: e.target.value})} className="w-full p-1 rounded border border-gray-300 dark:bg-gray-700">
                                                     <optgroup label={t('transactions.outflow')}>
                                                        {outflowCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                                    </optgroup>
                                                    <optgroup label={t('transactions.inflow')}>
                                                        {inflowCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                                    </optgroup>
                                                </select>
                                            </td>
                                            <td className="px-6 py-4"><input type="number" value={editTxData.amount} onChange={e => setEditTxData({...editTxData, amount: Number(e.target.value)})} className="w-full p-1 rounded border border-gray-300 dark:bg-gray-700" /></td>
                                            <td className="px-6 py-4"><input type="text" value={editTxData.description || ''} onChange={e => setEditTxData({...editTxData, description: e.target.value})} className="w-full p-1 rounded border border-gray-300 dark:bg-gray-700" /></td>
                                            <td className="px-6 py-4 flex gap-2">
                                                <button onClick={saveEditing} className="bg-green-600 text-white px-3 py-1 rounded text-xs">{t('common.save')}</button>
                                                <button onClick={cancelEditing} className="bg-gray-400 text-white px-3 py-1 rounded text-xs">{t('common.cancel')}</button>
                                            </td>
                                        </tr>
                                    );
                                }
                                
                                const isOutflow = outflowCategories.includes(transaction.category);
                                return (
                                    <tr key={transaction.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                        <td className="px-6 py-4 font-medium whitespace-nowrap">{transaction.date}</td>
                                        <td className="px-6 py-4">{transaction.category}</td>
                                        <td className={`px-6 py-4 font-bold ${isOutflow ? 'text-red-600' : 'text-green-600'}`}>
                                            {formatNumber(transaction.amount)}
                                        </td>
                                        <td className="px-6 py-4 max-w-xs truncate" title={transaction.description}>
                                            {transaction.description || '-'}
                                        </td>
                                        <td className="px-6 py-4 flex gap-2">
                                            <button 
                                                onClick={() => startEditing(transaction)}
                                                className="text-blue-500 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 px-3 py-1 rounded transition-all"
                                            >
                                                {t('common.edit')}
                                            </button>
                                            <button 
                                                onClick={() => onDeleteTransaction(transaction.id)}
                                                className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 px-3 py-1 rounded transition-all"
                                            >
                                                {t('common.delete')}
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filteredTransactions.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                                        {t('transactions.no_transactions')}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};
