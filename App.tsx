
import React, { useState, useMemo, useEffect } from 'react';
import { utils, writeFile, read, write } from 'xlsx';
import { DailyView } from './components/DailyView.tsx';
import { MonthlyView } from './components/MonthlyView.tsx';
import { AllTransactionsView } from './components/AllTransactionsView.tsx';
import { Header } from './components/Header.tsx';
import { BottomNav } from './components/BottomNav.tsx';
import { Transaction, Budgets, Asset, AssetTransaction, AssetType } from './types.ts';
import { generateInitialData } from './constants.ts';
import { BudgetView } from './components/BudgetView.tsx';
import { AssetsView } from './components/AssetsView.tsx';
import { Modal } from './components/Modal.tsx';
import { LanguageProvider, useLanguage } from './contexts/LanguageContext.tsx';

export type View = 'daily' | 'monthly' | 'all' | 'budget' | 'assets';

// Robust UUID Generator compatible with all environments
const generateUUID = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
};

const MainApp: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>('daily');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const { t, language } = useLanguage();
  
  // --- Theme State ---
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
        const savedTheme = localStorage.getItem('cashflow-theme');
        if (savedTheme) return savedTheme === 'dark';
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('cashflow-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('cashflow-theme', 'light');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  // --- Modal State ---
  const [modalConfig, setModalConfig] = useState<{
      isOpen: boolean;
      title: string;
      message: string;
      type: 'confirm' | 'alert';
      onConfirm?: () => void;
  }>({ isOpen: false, title: '', message: '', type: 'confirm' });

  const closeModal = () => setModalConfig(prev => ({ ...prev, isOpen: false }));

  const showConfirm = (title: string, message: string, onConfirm: () => void) => {
      setModalConfig({
          isOpen: true,
          title,
          message,
          type: 'confirm',
          onConfirm: () => {
              onConfirm();
              closeModal();
          }
      });
  };

  const showAlert = (title: string, message: string) => {
      setModalConfig({
          isOpen: true,
          title,
          message,
          type: 'alert',
          onConfirm: closeModal
      });
  };

  // --- Data State ---
  const [outflowCategories, setOutflowCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('cashflow-outflow-categories');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error("Error reading outflow categories from localStorage:", error);
      return [];
    }
  });

  const [inflowCategories, setInflowCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('cashflow-inflow-categories');
      return saved ? JSON.parse(saved) : [];
    } catch (error) {
      console.error("Error reading inflow categories from localStorage:", error);
      return [];
    }
  });

  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    try {
      const savedTransactions = localStorage.getItem('cashflow-transactions');
      if (savedTransactions) {
        const parsed = JSON.parse(savedTransactions);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (error) {
      console.error("Error reading transactions from localStorage:", error);
    }
    return generateInitialData();
  });

   const [budgets, setBudgets] = useState<Budgets>(() => {
    try {
      const savedBudgets = localStorage.getItem('cashflow-budgets');
      if (savedBudgets) {
        return JSON.parse(savedBudgets);
      }
    } catch (error) {
      console.error("Error reading budgets from localStorage:", error);
    }
    const initialBudgets: Budgets = {};
    outflowCategories.forEach(cat => {
      initialBudgets[cat] = 0;
    });
    return initialBudgets;
  });

  const [assets, setAssets] = useState<Asset[]>(() => {
      try {
          const saved = localStorage.getItem('cashflow-assets');
          return saved ? JSON.parse(saved) : [];
      } catch (e) { return []; }
  });

  const [assetTransactions, setAssetTransactions] = useState<AssetTransaction[]>(() => {
      try {
          const saved = localStorage.getItem('cashflow-asset-transactions');
          return saved ? JSON.parse(saved) : [];
      } catch (e) { return []; }
  });

  const [logo, setLogo] = useState<string | null>(() => {
    try {
        const savedLogo = localStorage.getItem('cashflow-logo');
        return savedLogo || null;
    } catch (error) {
        console.error("Error reading logo from localStorage:", error);
        return null;
    }
  });

  // Persistence Effects
  useEffect(() => { localStorage.setItem('cashflow-transactions', JSON.stringify(transactions)); }, [transactions]);
  useEffect(() => { 
      localStorage.setItem('cashflow-outflow-categories', JSON.stringify(outflowCategories));
      setBudgets(prev => {
          const newBudgets: Budgets = {};
          outflowCategories.forEach(cat => { newBudgets[cat] = prev[cat] || 0; });
          return newBudgets;
      });
  }, [outflowCategories]);
  useEffect(() => { localStorage.setItem('cashflow-inflow-categories', JSON.stringify(inflowCategories)); }, [inflowCategories]);
  useEffect(() => { localStorage.setItem('cashflow-budgets', JSON.stringify(budgets)); }, [budgets]);
  useEffect(() => { localStorage.setItem('cashflow-assets', JSON.stringify(assets)); }, [assets]);
  useEffect(() => { localStorage.setItem('cashflow-asset-transactions', JSON.stringify(assetTransactions)); }, [assetTransactions]);
  useEffect(() => {
    if (logo) localStorage.setItem('cashflow-logo', logo);
    else localStorage.removeItem('cashflow-logo');
  }, [logo]);


  const handleDateChange = (newDate: Date) => {
    setSelectedDate(newDate);
  };

  const handleTransactionChange = (date: string, category: string, amount: number) => {
    setTransactions(prevTransactions => {
      const otherTransactions = prevTransactions.filter(
        t => t.date !== date || t.category !== category
      );
      if (amount !== 0) {
        const newTransaction: Transaction = {
          id: generateUUID(),
          date,
          category,
          amount,
        };
        return [...otherTransactions, newTransaction];
      }
      return otherTransactions;
    });
  };
  
  const handleDescriptionChange = (transactionId: string, description: string) => {
    setTransactions(prevTransactions => {
        return prevTransactions.map(t => 
            t.id === transactionId ? { ...t, description: description === '' ? undefined : description } : t
        );
    });
  };

  const handleEditTransaction = (updatedTransaction: Transaction) => {
      setTransactions(prev => prev.map(t => t.id === updatedTransaction.id ? updatedTransaction : t));
  };

  const handleAddNewTransaction = (newTransactionData: Omit<Transaction, 'id'>) => {
    setTransactions(prev => [...prev, { ...newTransactionData, id: generateUUID() }]);
  };
  
  const handleDeleteTransaction = (transactionId: string) => {
      showConfirm(
          t('common.delete'),
          t('alerts.confirm_delete'),
          () => setTransactions(prev => prev.filter(t => t.id !== transactionId))
      );
  };

   const handleBudgetChange = (category: string, amount: number) => {
    setBudgets(prevBudgets => ({
      ...prevBudgets,
      [category]: amount >= 0 ? amount : 0,
    }));
  };
  
  const handleAddOutflowCategory = (name: string) => {
      if (!name || outflowCategories.includes(name) || inflowCategories.includes(name)) {
          showAlert(t('alerts.error'), t('alerts.item_exists'));
          return;
      }
      setOutflowCategories(prev => [...prev, name]);
      setBudgets(prev => ({...prev, [name]: 0}));
  };

  const handleRemoveOutflowCategory = (name: string) => {
      const isUsed = transactions.some(t => t.category === name);
      if (isUsed) {
          showAlert(t('alerts.error'), t('alerts.cannot_delete_used'));
          return;
      }
      showConfirm(
          t('common.delete'),
          `${t('alerts.confirm_delete')} "${name}"?`,
          () => setOutflowCategories(prev => prev.filter(cat => cat !== name))
      );
  };
  
  const handleEditOutflowCategory = (oldName: string, newName: string) => {
      if (!newName || (newName !== oldName && (outflowCategories.includes(newName) || inflowCategories.includes(newName)))) {
          showAlert(t('alerts.error'), t('alerts.item_exists'));
          return;
      }
      setOutflowCategories(prev => prev.map(cat => cat === oldName ? newName : cat));
      setBudgets(prev => {
          const newBudgets = {...prev};
          if(oldName in newBudgets) {
              newBudgets[newName] = newBudgets[oldName];
              delete newBudgets[oldName];
          }
          return newBudgets;
      });
      setTransactions(prev => prev.map(t => t.category === oldName ? {...t, category: newName} : t));
  };

  const handleAddInflowCategory = (name: string) => {
    if (!name || inflowCategories.includes(name) || outflowCategories.includes(name)) {
        showAlert(t('alerts.error'), t('alerts.item_exists'));
        return;
    }
    setInflowCategories(prev => [...prev, name]);
  };

  const handleRemoveInflowCategory = (name: string) => {
      const isUsed = transactions.some(t => t.category === name);
      if (isUsed) {
          showAlert(t('alerts.error'), t('alerts.cannot_delete_used'));
          return;
      }
      showConfirm(
          t('common.delete'),
          `${t('alerts.confirm_delete')} "${name}"?`,
          () => setInflowCategories(prev => prev.filter(cat => cat !== name))
      );
  };

  const handleEditInflowCategory = (oldName: string, newName: string) => {
      if (!newName || (newName !== oldName && (inflowCategories.includes(newName) || outflowCategories.includes(newName)))) {
           showAlert(t('alerts.error'), t('alerts.item_exists'));
          return;
      }
      setInflowCategories(prev => prev.map(cat => cat === oldName ? newName : cat));
      setTransactions(prev => prev.map(t => t.category === oldName ? {...t, category: newName} : t));
  };

  // --- ASSET HANDLERS ---

  const handleAddAsset = (asset: Asset) => {
      const newAsset = { ...asset, id: asset.id || generateUUID() };
      setAssets(prev => [...prev, newAsset]);
      const tx: AssetTransaction = {
          id: generateUUID(),
          assetId: newAsset.id,
          assetName: newAsset.name,
          type: 'buy',
          amount: newAsset.amount,
          priceUnit: newAsset.purchasePriceUnit,
          totalValue: newAsset.amount * newAsset.purchasePriceUnit,
          date: newAsset.purchaseDate,
          notes: t('assets.types.local_currency')
      };
      setAssetTransactions(prev => [tx, ...prev]);
  };

  const handleUpdateAsset = (updatedAsset: Asset) => {
      setAssets(prev => prev.map(a => a.id === updatedAsset.id ? updatedAsset : a));
  };

  const handleDeleteAsset = (assetId: string) => {
      showConfirm(
          t('common.delete'),
          t('alerts.confirm_delete'),
          () => {
              setAssets(prev => prev.filter(a => a.id !== assetId));
              setAssetTransactions(prev => prev.filter(t => t.assetId !== assetId));
          }
      );
  };

  const handleAssetTransaction = (tx: AssetTransaction) => {
      const newTx = { ...tx, id: tx.id || generateUUID() };
      setAssetTransactions(prev => [newTx, ...prev]);
      
      // Update asset amount
      setAssets(prev => prev.map(asset => {
          if (asset.id === newTx.assetId) {
              let newAmount = asset.amount;
              if (newTx.type === 'buy' || newTx.type === 'interest') {
                  newAmount += newTx.amount;
              } else if (newTx.type === 'sell') {
                  newAmount -= newTx.amount;
              }
              return { ...asset, amount: newAmount };
          }
          return asset;
      }).filter(a => a.amount > 0.0001)); // Auto-remove if amount is effectively zero
  };

  const handleDeleteAssetTransaction = (txId: string) => {
      showConfirm(
          t('common.delete'),
          t('alerts.confirm_delete'),
          () => setAssetTransactions(prev => prev.filter(t => t.id !== txId))
      );
  };


  const filteredTransactions = useMemo(() => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const monthString = `${year}-${String(month + 1).padStart(2, '0')}`;
    
    return transactions.filter(t => t.date.startsWith(monthString));
  }, [transactions, selectedDate]);
  
  const handleImportFromExcel = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = read(data, { type: 'array', cellDates: true });
        
        let importedTransactions: Transaction[] = [];
        let importedAssets: Asset[] = [];
        let importedAssetTx: AssetTransaction[] = [];
        const newOutflowCategories = new Set<string>();
        const newInflowCategories = new Set<string>();

        // Helper to parse dates
        const parseDate = (date: any): string => {
            if (date instanceof Date) {
                return date.toISOString().split('T')[0];
            }
            if (typeof date === 'string') {
                const d = new Date(date);
                if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
            }
            return new Date().toISOString().split('T')[0];
        }

        // 1. Transactions Import
        const processSheet = (sheetName: string, isOutflow: boolean) => {
            const worksheet = workbook.Sheets[sheetName];
            if (!worksheet) return;
            const jsonData = utils.sheet_to_json<any>(worksheet);

            jsonData.forEach(row => {
              const date = row['التاريخ'] || row['Date'];
              const category = row['البند'] || row['Category'];
              const amount = row['المبلغ'] || row['Amount'];
              const description = row['الوصف'] || row['Description'];

              if (date && category && typeof amount === 'number') {
                const dateString = parseDate(date);
                const newTransaction: Transaction = {
                  id: `${dateString}-${category}-${generateUUID()}`,
                  date: dateString,
                  category,
                  amount,
                  description: description ? String(description).trim() : undefined
                };
                
                if (isOutflow) {
                    if (!outflowCategories.includes(category) && !inflowCategories.includes(category)) newOutflowCategories.add(category);
                } else {
                    if (!inflowCategories.includes(category) && !outflowCategories.includes(category)) newInflowCategories.add(category);
                }
                importedTransactions.push(newTransaction);
              }
            });
        };
        
        processSheet("التدفقات الداخلة", false);
        processSheet("التدفقات الخارجة", true);
        processSheet("Inflows", false);
        processSheet("Outflows", true);

        // 2. Assets Import (Enhanced)
        const assetSheet = workbook.Sheets["قائمة الأصول الحالية"] || workbook.Sheets["Assets"];
        if (assetSheet) {
             const assetData = utils.sheet_to_json<any>(assetSheet);
             assetData.forEach(row => {
                 // Determine type robustly
                 const rawType = row['Raw Type'] || row['نوع الكود'];
                 let type: AssetType = 'foreign_currency'; // Default fallback
                 
                 if (rawType) {
                     type = rawType as AssetType;
                 } else {
                     // Fallback to name/display type if raw not present
                     const typeStr = (row['النوع'] || row['Type'] || '').toLowerCase();
                     if (typeStr.includes('gold') || typeStr.includes('ذهب')) type = 'gold';
                     else if (typeStr.includes('stock') || typeStr.includes('أسهم')) type = 'stock';
                     else if (typeStr.includes('local') || typeStr.includes('محلي')) type = 'local_currency';
                     else if (typeStr.includes('foreign') || typeStr.includes('أجنبي')) type = 'foreign_currency';
                 }

                 if (row['الاسم'] || row['Name']) {
                     importedAssets.push({
                         id: row['معرف الأصل'] || row['ID'] || generateUUID(),
                         type: type,
                         name: row['الاسم'] || row['Name'],
                         ticker: row['Ticker'] || row['الرمز'] || undefined,
                         amount: Number(row['الكمية'] || row['Amount']),
                         purchasePriceUnit: Number(row['سعر الشراء للوحدة'] || row['Price']),
                         purchaseDate: parseDate(row['تاريخ الشراء'] || row['Date']),
                         details: row['التفاصيل'] || row['Details'],
                         annualInterestRate: (row['الفائدة السنوية'] || row['Annual Rate']) ? Number(row['الفائدة السنوية'] || row['Annual Rate']) : undefined,
                         interestFrequency: (row['دورية العائد'] || row['Frequency']) as any,
                         interestType: (row['نوع الفائدة'] || row['Interest Type']) as any
                     });
                 }
             });
        }

        // 3. Asset History Import
        const historySheet = workbook.Sheets["سجل تداول الأصول"] || workbook.Sheets["Asset History"];
        if (historySheet) {
            const historyData = utils.sheet_to_json<any>(historySheet);
            historyData.forEach(row => {
                const typeStr = (row['النوع'] || row['Type'] || '').toLowerCase();
                const txType = (typeStr.includes('شراء') || typeStr.includes('buy')) ? 'buy' : 
                               (typeStr.includes('بيع') || typeStr.includes('sell')) ? 'sell' : 'interest';
                
                importedAssetTx.push({
                    id: row['معرف الحركة'] || generateUUID(),
                    assetId: row['معرف الأصل'] || 'unknown',
                    assetName: row['اسم الأصل'] || row['Asset Name'],
                    type: txType,
                    amount: Number(row['الكمية'] || row['Amount']),
                    priceUnit: Number(row['سعر الوحدة'] || row['Price Unit']),
                    totalValue: Number(row['القيمة الإجمالية'] || row['Total']),
                    date: parseDate(row['التاريخ'] || row['Date']),
                    notes: row['ملاحظات'] || row['Notes']
                });
            });
        }
        
        // Fallback for simple sheets (only if nothing else was found)
        if (importedTransactions.length === 0 && importedAssets.length === 0 && workbook.SheetNames.length > 0 && !assetSheet && !historySheet) {
             const firstSheetData = utils.sheet_to_json<any>(workbook.Sheets[workbook.SheetNames[0]]);
             firstSheetData.forEach(row => {
                 const category = row['البند'] || row['Category'];
                 if(category && !inflowCategories.includes(category) && !outflowCategories.includes(category)) {
                     newOutflowCategories.add(category);
                 }
             });
            processSheet(workbook.SheetNames[0], true);
        }
        
        if (newOutflowCategories.size > 0) setOutflowCategories(prev => [...prev, ...Array.from(newOutflowCategories)]);
        if (newInflowCategories.size > 0) setInflowCategories(prev => [...prev, ...Array.from(newInflowCategories)]);

        if (importedTransactions.length > 0) {
            setTransactions(prev => [...prev, ...importedTransactions]);
        }
        if (importedAssets.length > 0) {
            setAssets(importedAssets); 
        }
        if (importedAssetTx.length > 0) {
            setAssetTransactions(importedAssetTx);
        }

        showAlert(t('alerts.success'), t('alerts.imported_success'));
      } catch (error) {
          console.error("Error processing Excel file:", error);
          showAlert(t('alerts.error'), 'Error processing Excel file.');
      } finally {
        event.target.value = '';
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleExportToExcel = async () => {
    // Generate Filename
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, '0');
    const yyyy = now.getFullYear();
    const mm = pad(now.getMonth() + 1);
    const dd = pad(now.getDate());
    const hh = pad(now.getHours());
    const min = pad(now.getMinutes());
    const ss = pad(now.getSeconds());
    const fileName = `CashFlow_Report_${yyyy}-${mm}-${dd}_${hh}-${min}-${ss}.xlsx`;

    const workbook = utils.book_new();

    // Helper for sheets
    const appendSheet = (data: any[], name: string) => {
        const ws = utils.json_to_sheet(data);
        utils.book_append_sheet(workbook, ws, name);
    }

    // 1. Transactions
    const inflows = transactions.filter(tx => inflowCategories.includes(tx.category)).map(tx => ({ [t('common.date')]: tx.date, [t('common.category')]: tx.category, [t('common.description')]: tx.description, [t('common.amount')]: tx.amount }));
    appendSheet(inflows, "Inflows");
    const outflows = transactions.filter(tx => outflowCategories.includes(tx.category)).map(tx => ({ [t('common.date')]: tx.date, [t('common.category')]: tx.category, [t('common.description')]: tx.description, [t('common.amount')]: tx.amount }));
    appendSheet(outflows, "Outflows");

    // 2. Assets (Detailed Export)
    const assetsExport = assets.map(a => ({
        'ID': a.id,
        'Raw Type': a.type, // Critical for re-importing correctly
        'Type': t(`assets.types.${a.type}`),
        'Name': a.name,
        'Ticker': a.ticker || '',
        'Amount': a.amount,
        'Price': a.purchasePriceUnit,
        'Date': a.purchaseDate,
        'Details': a.details,
        'Annual Rate': a.annualInterestRate || '',
        'Frequency': a.interestFrequency || '',
        'Interest Type': a.interestType || ''
    }));
    appendSheet(assetsExport, "Assets");

    const assetsHistoryExport = assetTransactions.map(t => ({
        'Asset ID': t.assetId,
        'Name': t.assetName,
        'Type': t.type,
        'Amount': t.amount,
        'Price Unit': t.priceUnit,
        'Total': t.totalValue,
        'Date': t.date,
        'Notes': t.notes
    }));
    appendSheet(assetsHistoryExport, "Asset History");
    
    // 3. Budgets
    const budgetsExport = outflowCategories.map(cat => ({
        'Category': cat,
        'Budget': budgets[cat] || 0
    }));
    appendSheet(budgetsExport, "Budget");

    // 4. Categories & Settings (Comprehensive Inputs)
    const settingsExport = [
        ...outflowCategories.map(cat => ({ 'Type': 'Outflow', 'Category Name': cat, 'Initial Budget': budgets[cat] || 0 })),
        ...inflowCategories.map(cat => ({ 'Type': 'Inflow', 'Category Name': cat, 'Initial Budget': 'N/A' }))
    ];
    appendSheet(settingsExport, "Categories & Settings");

    try {
        // Feature detection + Security check for iframe
        // @ts-ignore
        const showSaveFilePicker = window.showSaveFilePicker;
        const isIframe = window.self !== window.top;

        if (!isIframe && typeof showSaveFilePicker === 'function') {
             try {
                // @ts-ignore
                const handle = await showSaveFilePicker({
                    suggestedName: fileName,
                    types: [{
                        description: 'Excel File',
                        accept: { 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'] },
                    }],
                });
                const writable = await handle.createWritable();
                const buffer = write(workbook, { bookType: 'xlsx', type: 'array' });
                const blob = new Blob([buffer], {type: "application/octet-stream"});
                await writable.write(blob);
                await writable.close();
            } catch (pickerError: any) {
                 if (pickerError.name === 'AbortError') return;
                 console.warn("Picker error:", pickerError);
                 writeFile(workbook, fileName);
            }
        } else {
             // Fallback for iframes or unsupported browsers
             writeFile(workbook, fileName);
        }
    } catch (err: any) {
        console.error("Export Error:", err);
        // Robust fallback
        writeFile(workbook, fileName);
    }
  };

  const handleLogoChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
            setLogo(reader.result as string);
        };
        reader.readAsDataURL(file);
    }
  };

  const renderView = () => {
    switch(currentView) {
      case 'daily':
        return (
          <DailyView
            selectedDate={selectedDate}
            transactions={filteredTransactions}
            onTransactionChange={handleTransactionChange}
            outflowCategories={outflowCategories}
            inflowCategories={inflowCategories}
          />
        );
      case 'monthly':
        return (
          <MonthlyView
            selectedYear={selectedDate.getFullYear()}
            transactions={transactions}
            onDateChange={handleDateChange}
            setCurrentView={setCurrentView}
            inflowCategories={inflowCategories}
            outflowCategories={outflowCategories}
          />
        );
      case 'all':
        return <AllTransactionsView 
                    transactions={transactions} 
                    onDescriptionChange={handleDescriptionChange} 
                    onAddNewTransaction={handleAddNewTransaction}
                    onDeleteTransaction={handleDeleteTransaction}
                    onEditTransaction={handleEditTransaction}
                    outflowCategories={outflowCategories}
                    inflowCategories={inflowCategories}
                />;
      case 'budget':
        return <BudgetView 
                  budgets={budgets} 
                  onBudgetChange={handleBudgetChange} 
                  monthlyTransactions={filteredTransactions} 
                  selectedDate={selectedDate} 
                  outflowCategories={outflowCategories}
                  inflowCategories={inflowCategories}
                  onAddCategory={handleAddOutflowCategory}
                  onRemoveCategory={handleRemoveOutflowCategory}
                  onEditCategory={handleEditOutflowCategory}
                  onAddInflowCategory={handleAddInflowCategory}
                  onRemoveInflowCategory={handleRemoveInflowCategory}
                  onEditInflowCategory={handleEditInflowCategory}
                />;
      case 'assets':
          return <AssetsView 
                    assets={assets}
                    onAddAsset={handleAddAsset}
                    onDeleteAsset={handleDeleteAsset}
                    onUpdateAsset={handleUpdateAsset}
                    onAssetTransaction={handleAssetTransaction}
                    transactionsHistory={assetTransactions}
                    onDeleteTransactionHistory={handleDeleteAssetTransaction}
                 />;
      default:
        return null;
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-200 relative pb-24 md:pb-0 transition-colors duration-300" dir={language === 'ar' ? 'rtl' : 'ltr'}>
      <Header
        currentView={currentView}
        setCurrentView={setCurrentView}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
        onImport={handleImportFromExcel}
        onExport={handleExportToExcel}
        logo={logo}
        onLogoChange={handleLogoChange}
        isDarkMode={isDarkMode}
        toggleTheme={toggleTheme}
      />
      <main className="p-4 sm:p-6 lg:p-8">
        {renderView()}
      </main>
      
      <BottomNav currentView={currentView} setCurrentView={setCurrentView} />

      <Modal 
          isOpen={modalConfig.isOpen}
          title={modalConfig.title}
          message={modalConfig.message}
          type={modalConfig.type}
          onConfirm={modalConfig.onConfirm}
          onCancel={closeModal}
      />
    </div>
  );
};

// Wrap App with Provider
const App: React.FC = () => {
    return (
        <LanguageProvider>
            <MainApp />
        </LanguageProvider>
    )
}

export default App;
