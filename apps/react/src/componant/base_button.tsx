import type { ButtonHTMLAttributes } from 'react';
import './base_button.css';

type BaseButtonProps = ButtonHTMLAttributes<HTMLButtonElement>;

export function BaseButton({ type = 'button', className = '', ...props }: BaseButtonProps) {
  return <button {...props} className={`base-button ${className}`.trim()} type={type} />;
}
