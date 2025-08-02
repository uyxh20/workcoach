import { format, endOfWeek, eachWeekOfInterval, parseISO } from "date-fns"

export function getWeekBuckets(startDate: Date, endDate: Date) {
  const weeks = eachWeekOfInterval(
    { start: startDate, end: endDate },
    { weekStartsOn: 1 }, // Monday
  )

  return weeks.map((week) => ({
    start: week,
    end: endOfWeek(week, { weekStartsOn: 1 }),
    label: format(week, "MMM dd"),
  }))
}

export function getHoursInWeek(assignment: any, weekStart: Date, weekEnd: Date) {
  const assignmentStart = parseISO(assignment.start_date)
  const assignmentEnd = parseISO(assignment.end_date)

  // Check if assignment overlaps with this week
  if (assignmentEnd < weekStart || assignmentStart > weekEnd) {
    return 0
  }

  // Calculate overlap days
  const overlapStart = assignmentStart > weekStart ? assignmentStart : weekStart
  const overlapEnd = assignmentEnd < weekEnd ? assignmentEnd : weekEnd

  const totalDays = Math.ceil((assignmentEnd.getTime() - assignmentStart.getTime()) / (1000 * 60 * 60 * 24)) + 1
  const overlapDays = Math.ceil((overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 60 * 60 * 24)) + 1

  // Distribute hours proportionally
  return Math.round((assignment.total_hours * overlapDays) / totalDays)
}
