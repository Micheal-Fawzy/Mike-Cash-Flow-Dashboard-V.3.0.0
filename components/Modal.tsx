
import React from 'react';

interface ModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  onConfirm?: () => void;
  onCancel: () => void;
  type?: 'confirm' | 'alert';
  confirmText?: string;
  cancelText?: string;
}

export const Modal: React.FC<ModalProps> = ({ 
  isOpen, title, message, onConfirm, onCancel, type = 'confirm', confirmText = 'تأكيد', cancelText = 'إغلاق' 
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 transition-opacity duration-300">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6 transform scale-100 transition-transform duration-300 border border-gray-200 dark:border-gray-700">
        <h3 className={`text-xl font-bold mb-3 ${type === 'alert' ? 'text-red-600 dark:text-red-400' : 'text-gray-900 dark:text-white'}`}>
          {title}
        </h3>
        <p className="text-gray-600 dark:text-gray-300 mb-8 leading-relaxed">
          {message}
        </p>
        <div className="flex justify-end gap-3">
          {type === 'confirm' && (
            <button 
              onClick={onCancel}
              className="px-5 py-2.5 rounded-xl text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 font-semibold transition-colors focus:ring-2 focus:ring-gray-300 outline-none"
            >
              {cancelText}
            </button>
          )}
          <button 
            onClick={() => {
                if (onConfirm) onConfirm();
                else onCancel(); 
            }}
            className={`px-5 py-2.5 rounded-xl text-white font-bold transition-colors shadow-md focus:ring-2 focus:ring-offset-2 outline-none ${
                type === 'confirm' 
                ? 'bg-red-600 hover:bg-red-700 focus:ring-red-500' 
                : 'bg-teal-600 hover:bg-teal-700 focus:ring-teal-500'
            }`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};
