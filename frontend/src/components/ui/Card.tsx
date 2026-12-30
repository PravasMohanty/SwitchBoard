import type { HTMLAttributes, ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  hoverable?: boolean
}

export function Card({
  children,
  hoverable = false,
  className = '',
  ...rest
}: CardProps) {
  return (
    <div
      className={`sb-panel rounded-xl ${hoverable ? 'sb-panel-hover' : ''} ${className}`}
      {...rest}
    >
      {children}
    </div>
  )
}
