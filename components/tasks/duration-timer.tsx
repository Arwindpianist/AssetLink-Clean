'use client'

import { useEffect, useState } from 'react'
import { Clock } from 'lucide-react'

interface DurationTimerProps {
  startTime: Date
  benchmarkMins: number
}

export function DurationTimer({ startTime, benchmarkMins }: DurationTimerProps) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const start = new Date(startTime).getTime()

    const updateElapsed = () => {
      const now = Date.now()
      setElapsed(Math.floor((now - start) / 1000))
    }

    updateElapsed()
    const interval = setInterval(updateElapsed, 1000)

    return () => clearInterval(interval)
  }, [startTime])

  const minutes = Math.floor(elapsed / 60)
  const seconds = elapsed % 60

  const benchmarkSeconds = benchmarkMins * 60
  const progress = Math.min((elapsed / benchmarkSeconds) * 100, 100)

  // Determine status color
  const isUnderBenchmark = elapsed < benchmarkSeconds * 0.5
  const isOverBenchmark = elapsed > benchmarkSeconds

  return (
    <div className="p-4 border border-border bg-card rounded-md">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Duration</span>
        </div>
        <span className="text-sm text-muted-foreground font-mono">
          Target: {benchmarkMins}:00
        </span>
      </div>

      {/* Timer display */}
      <div className="text-center mb-4">
        <span
          className={`text-4xl font-mono font-bold ${
            isOverBenchmark
              ? 'text-destructive'
              : isUnderBenchmark
                ? 'text-foreground'
                : 'text-primary'
          }`}
        >
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-2 bg-muted rounded-sm overflow-hidden">
        <div
          className={`h-full transition-all ${
            isOverBenchmark ? 'bg-destructive' : 'bg-primary'
          }`}
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Status text */}
      <p className="text-xs text-muted-foreground text-center mt-2">
        {isOverBenchmark && 'Over benchmark time'}
        {!isOverBenchmark && isUnderBenchmark && 'Keep going for quality check'}
        {!isOverBenchmark && !isUnderBenchmark && 'On track'}
      </p>
    </div>
  )
}
