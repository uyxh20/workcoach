"use client"

import { useState, useEffect } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { getWeekBuckets } from "@/lib/utils/date-utils"
import { getHoursInWeek, WEEKLY_CAPACITY } from "@/lib/utils/capacity-utils"
import { addWeeks, startOfWeek } from "date-fns"
import type { Resource, HourAssignment } from "@/lib/types"
import { CapacityBreakdownDialog } from "./capacity-breakdown-dialog"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface CapacityViewProps {
  searchTerm: string
  selectedResources: string[]
  selectedProjects: string[]
  onAssignmentChange?: () => void
}

interface BreakdownData {
  resourceName: string
  resourceId: string
  weekLabel: string
  weekStart: Date
  weekEnd: Date
  assignments: Array<HourAssignment & { hours: number }>
  totalHours: number
}

export function CapacityView({
  searchTerm,
  selectedResources,
  selectedProjects,
  onAssignmentChange,
}: CapacityViewProps) {
  const [resources, setResources] = useState<Resource[]>([])
  const [assignments, setAssignments] = useState<HourAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [breakdownOpen, setBreakdownOpen] = useState(false)
  const [breakdownData, setBreakdownData] = useState<BreakdownData | null>(null)
  const [weekOffset, setWeekOffset] = useState(0)
  const WEEKS_TO_SHOW = 6 // Show 6 weeks at a time

  // Generate 12 weeks starting from current week
  const startDate = startOfWeek(new Date(), { weekStartsOn: 1 })
  const endDate = addWeeks(startDate, 11)
  const allWeekBuckets = getWeekBuckets(startDate, endDate)
  const weekBuckets = allWeekBuckets.slice(weekOffset, weekOffset + WEEKS_TO_SHOW)
  const canGoLeft = weekOffset > 0
  const canGoRight = weekOffset + WEEKS_TO_SHOW < allWeekBuckets.length

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured()) {
        // Fetch resources
        const { data: resourcesData } = await supabase.from("resources").select("*").order("name")

        // Fetch assignments with related data
        const { data: assignmentsData } = await supabase.from("hour_assignments").select(`
          *,
          resource:resources(*),
          project:projects(*)
        `)

        if (resourcesData) setResources(resourcesData)
        if (assignmentsData) setAssignments(assignmentsData)
      } else {
        // Use mock data for development
        const { mockApi } = await import("@/lib/mock-data")
        const [resourcesResult, assignmentsResult] = await Promise.all([
          mockApi.getResources(),
          mockApi.getAssignments(),
        ])

        if (resourcesResult.data) setResources(resourcesResult.data)
        if (assignmentsResult.data) setAssignments(assignmentsResult.data)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setLoading(false)
    }
  }

  const filteredResources = resources.filter((resource) => {
    const matchesSearch =
      resource.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      resource.role.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesResourceFilter = selectedResources.length === 0 || selectedResources.includes(resource.id)
    return matchesSearch && matchesResourceFilter
  })

  const getResourceHoursForWeek = (resourceId: string, weekStart: Date, weekEnd: Date) => {
    const resourceAssignments = assignments.filter((assignment) => {
      const matchesResource = assignment.resource_id === resourceId
      const matchesProjectFilter = selectedProjects.length === 0 || selectedProjects.includes(assignment.project_id)
      return matchesResource && matchesProjectFilter
    })

    return resourceAssignments.reduce((total, assignment) => {
      return total + getHoursInWeek(assignment, weekStart, weekEnd)
    }, 0)
  }

  const getResourceAssignmentsForWeek = (resourceId: string, weekStart: Date, weekEnd: Date) => {
    const resourceAssignments = assignments.filter((assignment) => {
      const matchesResource = assignment.resource_id === resourceId
      const matchesProjectFilter = selectedProjects.length === 0 || selectedProjects.includes(assignment.project_id)
      const hasHours = getHoursInWeek(assignment, weekStart, weekEnd) > 0
      return matchesResource && matchesProjectFilter && hasHours
    })

    return resourceAssignments.map((assignment) => ({
      ...assignment,
      hours: getHoursInWeek(assignment, weekStart, weekEnd),
    }))
  }

  const handleCellClick = (resource: Resource, week: any) => {
    const weekAssignments = getResourceAssignmentsForWeek(resource.id, week.start, week.end)
    const totalHours = getResourceHoursForWeek(resource.id, week.start, week.end)

    setBreakdownData({
      resourceName: resource.name,
      resourceId: resource.id,
      weekLabel: week.label,
      weekStart: week.start,
      weekEnd: week.end,
      assignments: weekAssignments,
      totalHours,
    })
    setBreakdownOpen(true)
  }

  const getCapacityColor = (hours: number) => {
    const percentage = (hours / WEEKLY_CAPACITY) * 100
    if (percentage >= 100) return "text-red-600"
    if (percentage >= 80) return "text-yellow-600"
    return "text-green-600"
  }

  const getCapacityBgColor = (hours: number) => {
    const percentage = (hours / WEEKLY_CAPACITY) * 100
    if (percentage >= 100) return "bg-red-50 hover:bg-red-100 border-red-200"
    if (percentage >= 80) return "bg-yellow-50 hover:bg-yellow-100 border-yellow-200"
    return "bg-green-50 hover:bg-green-100 border-green-200"
  }

  const handleAssignmentChange = () => {
    fetchData()
    onAssignmentChange?.()
  }

  const handlePreviousWeeks = () => {
    setWeekOffset(Math.max(0, weekOffset - WEEKS_TO_SHOW))
  }

  const handleNextWeeks = () => {
    setWeekOffset(Math.min(allWeekBuckets.length - WEEKS_TO_SHOW, weekOffset + WEEKS_TO_SHOW))
  }

  if (loading) {
    return <div className="flex justify-center p-8">Loading capacity data...</div>
  }

  return (
    <>
      <div className="space-y-4">
        {/* Navigation Controls */}
        <div className="flex items-center justify-between">
          <Button variant="outline" size="sm" onClick={handlePreviousWeeks} disabled={!canGoLeft}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous
          </Button>

          <div className="text-sm text-muted-foreground">
            Showing weeks {weekOffset + 1}-{Math.min(weekOffset + WEEKS_TO_SHOW, allWeekBuckets.length)} of{" "}
            {allWeekBuckets.length}
          </div>

          <Button variant="outline" size="sm" onClick={handleNextWeeks} disabled={!canGoRight}>
            Next
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-48 sticky left-0 bg-background">Resource</TableHead>
                <TableHead className="w-32 sticky left-48 bg-background">Role</TableHead>
                {weekBuckets.map((week, index) => (
                  <TableHead key={index} className="text-center w-32">
                    {week.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredResources.map((resource) => (
                <TableRow key={resource.id}>
                  <TableCell className="font-medium sticky left-0 bg-background w-48">{resource.name}</TableCell>
                  <TableCell className="sticky left-48 bg-background w-32">
                    <Badge variant="secondary">{resource.role}</Badge>
                  </TableCell>
                  {weekBuckets.map((week, index) => {
                    const hours = getResourceHoursForWeek(resource.id, week.start, week.end)
                    const assignments = getResourceAssignmentsForWeek(resource.id, week.start, week.end)
                    const percentage = Math.round((Math.min(hours, WEEKLY_CAPACITY) / WEEKLY_CAPACITY) * 100)
                    const isFullyBooked = hours >= WEEKLY_CAPACITY

                    return (
                      <TableCell key={index} className="text-center p-1 w-32">
                        <Button
                          variant="ghost"
                          className={`w-full h-auto p-2 ${getCapacityBgColor(hours)} border ${
                            isFullyBooked ? "border-2" : "border"
                          }`}
                          onClick={() => handleCellClick(resource, week)}
                        >
                          <div className="space-y-1">
                            <div className="space-y-0.5">
                              <div className={`font-semibold ${getCapacityColor(hours)}`}>
                                {hours > 0 ? `${hours}h` : "-"}
                              </div>
                              {hours > 0 && (
                                <div className={`text-xs font-medium ${getCapacityColor(hours)}`}>
                                  {percentage}%{isFullyBooked && " FULL"}
                                </div>
                              )}
                            </div>
                            {assignments.length > 0 && (
                              <div className="flex flex-wrap gap-1 justify-center">
                                {assignments.slice(0, 3).map((assignment, idx) => (
                                  <Badge
                                    key={idx}
                                    variant="secondary"
                                    className="text-xs px-1 py-0 h-4 max-w-16 truncate"
                                    title={assignment.project?.name}
                                  >
                                    {assignment.project?.name}
                                  </Badge>
                                ))}
                                {assignments.length > 3 && (
                                  <Badge variant="secondary" className="text-xs px-1 py-0 h-4">
                                    +{assignments.length - 3}
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </Button>
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>

      <CapacityBreakdownDialog
        open={breakdownOpen}
        onOpenChange={setBreakdownOpen}
        resourceName={breakdownData?.resourceName || ""}
        resourceId={breakdownData?.resourceId || ""}
        weekLabel={breakdownData?.weekLabel || ""}
        weekStart={breakdownData?.weekStart || new Date()}
        weekEnd={breakdownData?.weekEnd || new Date()}
        assignments={breakdownData?.assignments || []}
        totalHours={breakdownData?.totalHours || 0}
        onAssignmentChange={handleAssignmentChange}
      />
    </>
  )
}
