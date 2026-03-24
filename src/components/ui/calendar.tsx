import * as React from 'react'
import { DayPicker } from 'react-day-picker'
import { cn } from '@/lib/utils'
import 'react-day-picker/style.css'

export type CalendarProps = React.ComponentProps<typeof DayPicker>

/** react-day-picker v9 — keep styling minimal; layout polish in parent */
function Calendar({ className, ...props }: CalendarProps) {
  return (
    <DayPicker
      className={cn('rounded-md border border-border bg-card p-3 shadow-sm', className)}
      {...props}
    />
  )
}
Calendar.displayName = 'Calendar'

export { Calendar }
