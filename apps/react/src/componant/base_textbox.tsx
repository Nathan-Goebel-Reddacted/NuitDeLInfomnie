import type { InputHTMLAttributes } from 'react';
import './base_textbox.css';

type BaseTextBoxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string;
  label: string;
  containerClassName?: string;
};

export function BaseTextBox({
  id,
  label,
  containerClassName = '',
  className = '',
  ...props
}: BaseTextBoxProps) {
  return (
    <label className={`base-textbox ${containerClassName}`.trim()} htmlFor={id}>
      <span>{label}</span>
      <input {...props} className={`base-textbox-input ${className}`.trim()} id={id} />
    </label>
  );
}
