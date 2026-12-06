import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  elevated?: boolean;
}

export const Card: React.FC<CardProps> = ({ children, elevated = false, className = '', ...rest }) => {
  return (
    <div
      className={`${
        elevated
          ? 'bg-[var(--bg-elevated)] border border-[var(--border-subtle)]'
          : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)]'
      } rounded-2xl p-5 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};
