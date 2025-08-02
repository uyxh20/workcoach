import { parseISO, differenceInDays, addDays, startOfWeek, endOfWeek } from "date-fns"
import type { HourAssignment } from "@/lib/types"

export const WEEKLY_CAPACITY = 40 // 8 hours × 5 days

export function getWeeklyCapacity(
  assignments: HourAssignment[],
  resourceId: string,
  weekStart: Date,
  weekEnd: Date,
  excludeAssignmentId?: string,
) {
  const weekAssignments = assignments.filter((assignment) => {
    if (assignment.resource_id !== resourceId) return false
    if (excludeAssignmentId && assignment.id === excludeAssignmentId) return false

    const assignmentStart = parseISO(assignment.start_date)
    const assignmentEnd = parseISO(assignment.end_date)

    // Check if assignment overlaps with this week
    return assignmentEnd >= weekStart && assignmentStart <= weekEnd
  })

  return weekAssignments.reduce((total, assignment) => {
    return total + getHoursInWeek(assignment, weekStart, weekEnd)
  }, 0)
}

export function getHoursInWeek(assignment: HourAssignment, weekStart: Date, weekEnd: Date): number {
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

export function validateWeeklyCapacity(
  assignments: HourAssignment[],
  resourceId: string,
  startDate: Date,
  endDate: Date,
  totalHours: number,
  excludeAssignmentId?: string,
): { isValid: boolean; conflicts: Array<{ week: Date; current: number; requested: number; available: number }> } {
  const conflicts: Array<{ week: Date; current: number; requested: number; available: number }> = []

  // Create a temporary assignment to test
  const tempAssignment: HourAssignment = {
    id: "temp",
    resource_id: resourceId,
    project_id: "temp",
    start_date: startDate.toISOString().split("T")[0],
    end_date: endDate.toISOString().split("T")[0],
    total_hours: totalHours,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  // Check each week in the assignment period
  let currentWeekStart = startOfWeek(startDate, { weekStartsOn: 1 })
  const assignmentEnd = endOfWeek(endDate, { weekStartsOn: 1 })

  while (currentWeekStart <= assignmentEnd) {
    const currentWeekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 })

    const currentCapacity = getWeeklyCapacity(
      assignments,
      resourceId,
      currentWeekStart,
      currentWeekEnd,
      excludeAssignmentId,
    )
    const requestedHours = getHoursInWeek(tempAssignment, currentWeekStart, currentWeekEnd)
    const available = WEEKLY_CAPACITY - currentCapacity

    if (requestedHours > available) {
      conflicts.push({
        week: currentWeekStart,
        current: currentCapacity,
        requested: requestedHours,
        available,
      })
    }

    currentWeekStart = addDays(currentWeekStart, 7)
  }

  return {
    isValid: conflicts.length === 0,
    conflicts,
  }
}

export function distributeHoursWithOverflow(
  assignments: HourAssignment[],
  resourceId: string,
  startDate: Date,
  endDate: Date,
  totalHours: number,
  excludeAssignmentId?: string,
): { success: boolean; adjustedEndDate?: Date; message?: string } {
  let remainingHours = totalHours
  let currentWeekStart = startOfWeek(startDate, { weekStartsOn: 1 })
  let lastWeekWithHours = currentWeekStart

  while (remainingHours > 0) {
    const currentWeekEnd = endOfWeek(currentWeekStart, { weekStartsOn: 1 })
    const currentCapacity = getWeeklyCapacity(
      assignments,
      resourceId,
      currentWeekStart,
      currentWeekEnd,
      excludeAssignmentId,
    )
    const available = WEEKLY_CAPACITY - currentCapacity

    if (available <= 0) {
      // Week is full, move to next week
      currentWeekStart = addDays(currentWeekStart, 7)
      continue
    }

    const hoursToAllocate = Math.min(remainingHours, available)
    remainingHours -= hoursToAllocate
    lastWeekWithHours = currentWeekEnd

    if (remainingHours > 0) {
      currentWeekStart = addDays(currentWeekStart, 7)
    }

    // Safety check to prevent infinite loop
    if (differenceInDays(currentWeekStart, startDate) > 365) {
      return {
        success: false,
        message: "Cannot allocate hours within a reasonable timeframe. Resource may be overbooked.",
      }
    }
  }

  return {
    success: true,
    adjustedEndDate: lastWeekWithHours > endDate ? lastWeekWithHours : endDate,
  }
}
