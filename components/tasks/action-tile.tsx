'use client'

import { Check } from 'lucide-react'
import type { Task } from '@/lib/types'

interface ActionTileProps {
  task: Task
  isCompleted: boolean
  isHighlighted: boolean
  isLocked: boolean
  onToggle: () => void
}

export function ActionTile({
  task,
  isCompleted,
  isHighlighted,
  isLocked,
  onToggle,
}: ActionTileProps) {
  const disabled = isLocked && !isCompleted

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      className={`w-full min-h-14 p-4 border rounded-md text-left transition-all active:scale-[0.99] disabled:opacity-40 disabled:cursor-not-allowed ${
        isCompleted
          ? 'bg-primary/10 border-primary'
          : isHighlighted
            ? 'bg-card border-primary ring-1 ring-primary/40'
            : 'bg-card border-border hover:border-muted-foreground'
      }`}
    >
      <div className="flex items-center gap-4">
        <div
          className={`w-8 h-8 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${
            isCompleted
              ? 'bg-primary border-primary'
              : isHighlighted
                ? 'border-primary'
                : 'border-muted-foreground'
          }`}
        >
          {isCompleted && <Check className="w-5 h-5 text-primary-foreground" />}
        </div>
        <div className="flex-1 min-w-0">
          <span
            className={`text-base font-medium block ${
              isCompleted ? 'text-muted-foreground line-through' : 'text-foreground'
            }`}
          >
            {task.title}
          </span>
          {isLocked && !isCompleted && (
            <span className="text-xs font-mono text-muted-foreground">Locked: finish previous step</span>
          )}
          {isHighlighted && !isCompleted && (
            <span className="text-xs font-mono text-primary">Active: tap when done</span>
          )}
        </div>
      </div>
    </button>
  )
}
