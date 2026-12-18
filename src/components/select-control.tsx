import {ChevronDown} from 'lucide-react';
import type {InputHTMLAttributes, ReactNode, SelectHTMLAttributes} from 'react';

type SelectControlProps = SelectHTMLAttributes<HTMLSelectElement> & {children: ReactNode};

export function SelectControl({children, className, ...props}: SelectControlProps) {
  return <span className="select-shell">
    <select {...props} className={className ? `select ${className}` : 'select'}>{children}</select>
    <ChevronDown aria-hidden="true" />
  </span>;
}

export function SuggestionControl({className, ...props}: InputHTMLAttributes<HTMLInputElement>) {
  return <span className="select-shell suggestion-shell">
    <input {...props} className={className ? `input ${className}` : 'input'} />
    <ChevronDown aria-hidden="true" />
  </span>;
}
