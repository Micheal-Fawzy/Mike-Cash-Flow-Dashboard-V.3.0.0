import React, { useState, useMemo, useEffect } from 'react';
import type { Transaction, Budgets } from '../types.ts';
import { MONTHS_AR, MONTHS_EN } from '../constants.ts';
import { useLanguage } from '../contexts/LanguageContext.tsx';

interface BudgetViewProps {
  budgets: Budgets;
  onBudgetChange: (category: string, amount: number) => void;
  monthlyTransactions: Transaction[];
  selectedDate: Date;
  outflowCategories: string[];
  inflowCategories: string[];
  onAddCategory: (name: string) => void;
  onRemoveCategory: (name: string) => void;
  onEditCategory: (oldName: string, newName: string) => void;
  onAddInflowCategory: (name: string) => void;
  onRemoveInflowCategory: (name: string) => void;
  onEditInflowCategory: (oldName: string, newName: string) => void;
}

const evaluateExpression = (expr: string): number | null => {
    const sanitizedExpr = String(expr).replace(/[^0-9+\-*/().]/g, '');
    if (sanitizedExpr.trim() === '') return 0;
    try {
        const result = new Function(`return ${sanitizedExpr}`)();
        if (typeof result === 'number' && isFinite(result)) {
            return result;
        }
        return null;
    } catch (e) {
        const num = parseFloat(sanitizedExpr);
        return isNaN(num) ? null : num;
    }
};

const EditableBudgetValue: React.FC<{ value: number; onSave: (value: number) => void; format: (n: number) => string; label: string }> = ({ value, onSave, format, label }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [currentValue, setCurrentValue] = useState(String(value));

  useEffect(() => {
    if (!isEditing) {
        setCurrentValue(String(value));
    }
  }, [value, isEditing]);

  const handleSave = () => {
    setIsEditing(false);
    const evaluated = evaluateExpression(currentValue);
    const numericValue = evaluated !== null ? (evaluated >= 0 ? evaluated : 0) : 0; // Budgets cannot be negative
    if (numericValue !== value) {
      onSave(numericValue);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSave();
    else if (e.key === 'Escape') {
      setCurrentValue(String(value));
      setIsEditing(false);
    }
  };
  
  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => e.target.select();

  return (
    <div className="flex items-center justify-center gap-2 w-full" onClick={() => !isEditing && setIsEditing(true)}>
      <span className="font-semibold text-base text-gray-600 dark:text-gray-400">{label}</span>
      {isEditing ? (
        <input
          type="text"
          value={currentValue === '0' ? '' : currentValue}
          onChange={(e) => setCurrentValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          onFocus={handleFocus}
          autoFocus
          className="w-28 text-lg text-center font-bold bg-gray-200 dark:bg-gray-700 border-none rounded-md outline-none focus:ring-2 focus:ring-teal-500 p-1"
        />
      ) : (
        <span className="cursor-pointer font-bold text-lg text-teal-600 dark:text-teal-400 p-1 w-28 text-center rounded-md hover:bg-gray-100 dark:hover:bg-gray-700">
          {format(value)}
        </span>
      )}
    </div>
  );
};

const CircularProgress: React.FC<{ progress: number; colorClass: string }> = ({ progress, colorClass }) => {
    const radius = 45;
    const stroke = 8;
    const normalizedRadius = radius - stroke / 2;
    const circumference = normalizedRadius * 2 * Math.PI;
    const visualProgress = Math.min(progress, 100); 
    const strokeDashoffset = circumference - (visualProgress / 100) * circumference;

    return (
        <div className="relative flex items-center justify-center w-32 h-32 mx-auto my-4">
            <svg
                height={radius * 2}
                width={radius * 2}
                className="-rotate-90"
            >
                <circle
                    className="text-gray-200 dark:text-gray-700"
                    strokeWidth={stroke}
                    stroke="currentColor"
                    fill="transparent"
                    r={normalizedRadius}
                    cx={radius}
                    cy={radius}
                />
                <circle
                    className={`${colorClass} transition-all duration-500`}
                    strokeWidth={stroke}
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="transparent"
                    r={normalizedRadius}
                    cx={radius}
                    cy={radius}
                />
            </svg>
            <span className={`absolute text-2xl font-bold ${progress > 100 ? 'text-red-500' : 'text-gray-700 dark:text-gray-300'}`}>
                {`${Math.round(progress)}%`}
            </span>
        </div>
    );
};

const WarningIcon: React.FC<{className?: string}> = ({className}) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className || "inline-block w-5 h-5 mr-2 text-red-500"} viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.21 3.03-1.742 3.03H4.42c-1.532 0-2.492-1.696-1.742-3.03l5.58-9.92zM10 13a1 1 0 110-2 1 1 0 010 2zm-1-4a1 1 0 011-1h.01a1 1 0 110 2H10a1 1 0 01-1-1z" clipRule="evenodd" />
    </svg>
);

const PencilIcon: React.FC<{className?: string}> = ({className = "w-4 h-4 pointer-events-none"}) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0 1 15.75 21H5.25A2.25 2.25 0 0 1 3 18.75V8.25A2.25 2.25 0 0 1 5.25 6H10" />
    </svg>
);

const TrashIcon: React.FC<{className?: string}> = ({ className = "w-4 h-4 pointer-events-none" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={className}>
        <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.134-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.067-2.09 1.02-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
    </svg>
);

const BudgetCard: React.FC<{
  category: string;
  budget: number;
  spent: number;
  onBudgetChange: (category: string, amount: number) => void;
  onRemoveCategory: (name: string) => void;
  onEditCategory: (oldName: string, newName: string) => void;
}> = ({ category, budget, spent, onBudgetChange, onRemoveCategory, onEditCategory }) => {
  const { t, locale } = useLanguage();
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState(category);

  const formatNumber = (num: number) => new Intl.NumberFormat(locale).format(num);

  const remaining = budget - spent;
  const progress = budget > 0 ? (spent / budget) * 100 : 0;
  const isOverBudget = progress > 100;

  useEffect(() => {
    setEditedName(category);
  }, [category]);

  const handleSaveName = () => {
    if (editedName.trim() && editedName.trim() !== category) {
      onEditCategory(category, editedName.trim());
    }
    setIsEditing(false);
  };
  
  const handleNameKeyDown = (e: React.KeyboardEvent) => {
      if(e.key === 'Enter') handleSaveName();
      if(e.key === 'Escape') {
          setEditedName(category);
          setIsEditing(false);
      }
  }

  const getProgressColorClass = () => {
    if (isOverBudget) return 'text-red-500';
    if (progress > 85) return 'text-yellow-500';
    return 'text-green-500';
  };
  
  const colorClass = getProgressColorClass();

  return (
    <div className={`
      bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg flex flex-col justify-between gap-4 transition-all duration-300 relative
      ${isOverBudget ? 'border border-red-500/50 bg-red-500/5 dark:bg-red-500/10' : ''}
    `}>
      <div className="absolute top-3 left-3 rtl:left-3 rtl:right-auto ltr:right-3 ltr:left-auto flex gap-1 z-20">
          <button 
            type="button"
            onClick={() => setIsEditing(true)} 
            className="p-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-full text-gray-600 dark:text-gray-300 transition-colors cursor-pointer" 
            aria-label={t('common.edit')}
          >
              <PencilIcon />
          </button>
          <button 
            type="button"
            onClick={(e) => { 
                e.preventDefault();
                e.stopPropagation(); 
                onRemoveCategory(category); 
            }} 
            className="p-1.5 bg-gray-100 dark:bg-gray-700 hover:bg-red-100 dark:hover:bg-red-900 rounded-full text-red-600 dark:text-red-400 transition-colors cursor-pointer" 
            aria-label={t('common.delete')}
          >
              <TrashIcon />
          </button>
      </div>
      <div>
        <div className="text-xl font-bold text-gray-800 dark:text-gray-200 text-center flex items-center justify-center h-8">
            {isOverBudget && !isEditing && <WarningIcon className="w-5 h-5 ml-2 rtl:ml-2 rtl:mr-0 ltr:mr-2 ltr:ml-0 text-red-500" />}
            {isEditing ? (
                 <input 
                    type="text"
                    value={editedName}
                    onChange={(e) => setEditedName(e.target.value)}
                    onBlur={handleSaveName}
                    onKeyDown={handleNameKeyDown}
                    autoFocus
                    className="w-full text-center bg-gray-200 dark:bg-gray-700 rounded-md outline-none focus:ring-2 focus:ring-teal-500 p-1"
                 />
            ) : (
                <span>{category}</span>
            )}
        </div>
        <p className={`text-sm text-center mb-2 ${isOverBudget ? 'font-bold text-red-500' : 'text-gray-500 dark:text-gray-400'}`}>
            {t('budget.spent')}: {formatNumber(spent)} / {formatNumber(budget)}
        </p>
      </div>

      <CircularProgress progress={progress} colorClass={colorClass} />
      
      <div className="flex flex-col items-center gap-4">
          <EditableBudgetValue value={budget} onSave={(newAmount) => onBudgetChange(category, newAmount)} format={formatNumber} label={t('budget.budget_label')} />
          <div className="w-full text-center">
            <span className="text-lg font-semibold">
              {t('common.remaining')}:
              <span className={`mx-2 ${remaining < 0 ? 'text-red-500' : 'text-blue-600 dark:text-blue-400'}`}>
                {formatNumber(remaining)}
              </span>
            </span>
          </div>
      </div>
    </div>
  );
};

const SimpleCategoryCard: React.FC<{
    category: string;
    onRemove: (name: string) => void;
    onEdit: (oldName: string, newName: string) => void;
}> = ({ category, onRemove, onEdit }) => {
    const { t } = useLanguage();
    const [isEditing, setIsEditing] = useState(false);
    const [editedName, setEditedName] = useState(category);

    useEffect(() => {
        setEditedName(category);
    }, [category]);

    const handleSaveName = () => {
        if (editedName.trim() && editedName.trim() !== category) {
            onEdit(category, editedName.trim());
        }
        setIsEditing(false);
    };

    const handleNameKeyDown = (e: React.KeyboardEvent) => {
        if(e.key === 'Enter') handleSaveName();
        if(e.key === 'Escape') {
            setEditedName(category);
            setIsEditing(false);
        }
    }

    return (
        <div className="bg-white dark:bg-gray-800 p-4 rounded-xl shadow-md flex justify-between items-center transition-shadow">
            <div className="flex-1">
                 {isEditing ? (
                     <input 
                        type="text"
                        value={editedName}
                        onChange={(e) => setEditedName(e.target.value)}
                        onBlur={handleSaveName}
                        onKeyDown={handleNameKeyDown}
                        autoFocus
                        className="w-full text-lg font-bold text-gray-800 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-md outline-none focus:ring-2 focus:ring-teal-500 p-1"
                     />
                ) : (
                    <span className="text-lg font-bold text-gray-800 dark:text-gray-200 block">{category}</span>
                )}
            </div>
             <div className="flex gap-2 z-10">
                <button type="button" onClick={() => setIsEditing(true)} className="p-2 bg-gray-100 dark:bg-gray-700 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-full text-blue-600 dark:text-blue-400 transition-colors cursor-pointer" aria-label={t('common.edit')}>
                    <PencilIcon className="w-5 h-5 pointer-events-none" />
                </button>
                <button 
                    type="button"
                    onClick={(e) => { 
                        e.preventDefault();
                        e.stopPropagation(); 
                        onRemove(category); 
                    }} 
                    className="p-2 bg-gray-100 dark:bg-gray-700 hover:bg-red-100 dark:hover:bg-red-900 rounded-full text-red-600 dark:text-red-400 transition-colors cursor-pointer" 
                    aria-label={t('common.delete')}
                >
                    <TrashIcon className="w-5 h-5 pointer-events-none" />
                </button>
            </div>
        </div>
    );
};


const AddCategoryCard: React.FC<{ onAdd: (name: string) => void; title?: string }> = ({ onAdd, title }) => {
    const { t } = useLanguage();
    const [name, setName] = useState('');
    
    const handleAdd = () => {
        if (name.trim()) {
            onAdd(name.trim());
            setName('');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            handleAdd();
        }
    };

    return (
        <div className="bg-gray-100 dark:bg-gray-800/50 border-2 border-dashed border-gray-300 dark:border-gray-600 p-6 rounded-xl flex flex-col items-center justify-center gap-4 min-h-[100px]">
            <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">{title}</h3>
            <input 
                type="text"
                placeholder={t('budget.item_name_placeholder')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={handleKeyDown}
                className="w-full p-2 border border-gray-300 rounded-md bg-white dark:bg-gray-700 focus:ring-teal-500 focus:border-teal-500 text-center"
            />
            <button onClick={handleAdd} className="w-full p-2 bg-teal-600 text-white rounded-md hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-teal-500 font-semibold">
                {t('common.add')}
            </button>
        </div>
    );
};

export const BudgetView: React.FC<BudgetViewProps> = ({ 
    budgets, onBudgetChange, monthlyTransactions, selectedDate, 
    outflowCategories, inflowCategories, 
    onAddCategory, onRemoveCategory, onEditCategory,
    onAddInflowCategory, onRemoveInflowCategory, onEditInflowCategory 
}) => {
  const { t, locale, language } = useLanguage();
  const MONTHS = language === 'ar' ? MONTHS_AR : MONTHS_EN;
  const formatNumber = (num: number) => new Intl.NumberFormat(locale).format(num);

  const spendingByCategory = useMemo(() => {
    const spending: { [key: string]: number } = {};
    outflowCategories.forEach(cat => spending[cat] = 0);
    
    monthlyTransactions.forEach(t => {
      if (outflowCategories.includes(t.category)) {
        spending[t.category] = (spending[t.category] || 0) + t.amount;
      }
    });
    return spending;
  }, [monthlyTransactions, outflowCategories]);

  const overall = useMemo(() => {
    let totalBudget = 0;
    let totalSpent = 0;
    outflowCategories.forEach(cat => {
      totalBudget += budgets[cat] || 0;
      totalSpent += spendingByCategory[cat] || 0;
    });
    return {
      totalBudget,
      totalSpent,
      totalRemaining: totalBudget - totalSpent
    };
  }, [budgets, spendingByCategory, outflowCategories]);

  const overallProgress = overall.totalBudget > 0 ? (overall.totalSpent / overall.totalBudget) * 100 : 0;
  const isOverallOverBudget = overallProgress > 100;

  const getOverallProgressColorClass = () => {
    if (isOverallOverBudget) return 'bg-red-500';
    if (overallProgress > 85) return 'bg-yellow-500';
    return 'bg-green-500';
  };
  const overallProgressColorClass = getOverallProgressColorClass();


  return (
    <div className="flex flex-col gap-12">
        {/* Inflow Categories Section */}
      <div className="space-y-4">
        <h2 className="text-2xl font-bold text-teal-600 dark:text-teal-400 border-b-2 border-teal-100 dark:border-gray-700 pb-2">
            {t('budget.inflow_categories')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {inflowCategories.map(category => (
                <SimpleCategoryCard 
                    key={category} 
                    category={category} 
                    onRemove={onRemoveInflowCategory} 
                    onEdit={onEditInflowCategory} 
                />
            ))}
            <AddCategoryCard onAdd={onAddInflowCategory} title={t('budget.add_inflow')} />
        </div>
      </div>

      {/* Outflow & Budget Section */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b-2 border-teal-100 dark:border-gray-700 pb-2 gap-4">
            <h2 className="text-2xl font-bold text-teal-600 dark:text-teal-400">
                {t('budget.outflow_budget')}
            </h2>
             <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
                 {t('budget.month_of')} {MONTHS[selectedDate.getMonth()]} {selectedDate.getFullYear()}
            </span>
        </div>
        
        <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-lg">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center mb-6">
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">{t('budget.total_budget')}</p>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">{formatNumber(overall.totalBudget)}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">{t('budget.total_spent')}</p>
                    <p className="text-2xl font-bold text-red-600 dark:text-red-400">{formatNumber(overall.totalSpent)}</p>
                </div>
                <div className="p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <p className="text-sm text-gray-500 dark:text-gray-400">{t('budget.total_remaining')}</p>
                    <p className={`text-2xl font-bold ${overall.totalRemaining < 0 ? 'text-red-500' : 'text-green-600 dark:text-green-400'}`}>{formatNumber(overall.totalRemaining)}</p>
                </div>
            </div>

            <div className="" aria-live="polite">
                <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-semibold text-gray-600 dark:text-gray-400">
                    {t('budget.spending_overview')}
                    </span>
                    <span className={`text-sm font-bold ${isOverallOverBudget ? 'text-red-500' : 'text-gray-700 dark:text-gray-300'}`}>
                    {formatNumber(Math.round(overallProgress))}%
                    </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-4 dark:bg-gray-700 overflow-hidden" role="progressbar" aria-valuenow={overallProgress} aria-valuemin={0} aria-valuemax={100} aria-label="Overall spending progress">
                    <div
                    className={`h-4 rounded-full transition-all duration-500 ${overallProgressColorClass}`}
                    style={{ width: `${Math.min(overallProgress, 100)}%` }}
                    ></div>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {outflowCategories.map(category => (
            <BudgetCard
                key={category}
                category={category}
                budget={budgets[category] || 0}
                spent={spendingByCategory[category] || 0}
                onBudgetChange={onBudgetChange}
                onRemoveCategory={onRemoveCategory}
                onEditCategory={onEditCategory}
            />
            ))}
            <AddCategoryCard onAdd={onAddCategory} title={t('budget.add_outflow')} />
        </div>
      </div>
    </div>
  );
};