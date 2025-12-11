import React from 'react';
import { AlertTriangle } from 'lucide-react';

const Disclaimer: React.FC = () => {
  return (
    <div className="bg-amber-900/40 border-b border-amber-600/50 text-amber-100 px-4 py-2 flex items-center justify-center text-xs md:text-sm font-medium">
      <AlertTriangle className="w-4 h-4 mr-2 text-amber-400" />
      <span>
        <strong className="text-amber-400">RESEARCH PROTOTYPE — NOT FOR CLINICAL USE.</strong> 
        All AI suggestions must be verified by a qualified surgeon.
      </span>
    </div>
  );
};

export default Disclaimer;