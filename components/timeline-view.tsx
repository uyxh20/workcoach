"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { supabase } from "@/lib/supabase"
import { format, parseISO, differenceInDays, startOfWeek, addWeeks } from "date-fns"
import type { Resource, HourAssignment } from "@/lib/types"
import { isSupabaseConfigured } from "@/lib/supabase"

interface TimelineViewProps {
  searchTerm: string
  selectedResources: string[]
  selectedProjects: string[]
}

export function TimelineView({ searchTerm, selectedResources, selectedProjects }: TimelineViewProps) {
  const [resources, setResources] = useState<Resource[]>([])
  const [assignments, setAssignments] = useState<HourAssignment[]>([])
  const [loading, setLoading] = useState(true)

  // Timeline spans 12 weeks
  const timelineStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  const timelineEnd = addWeeks(timelineStart, 11)
  const timelineWidth = 12 * 100 // 100px per week

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    setLoading(true)
    try {
      if (isSupabaseConfigured()) {
        const { data: resourcesData } = await supabase.from("resources").select("*").order("name")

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

  const getAssignmentPosition = (assignment: HourAssignment) => {
    const startDate = parseISO(assignment.start_date)
    const endDate = parseISO(assignment.end_date)

    // Calculate position and width as percentage of timeline
    const daysFromStart = differenceInDays(startDate, timelineStart)
    const duration = differenceInDays(endDate, startDate) + 1
    const totalDays = differenceInDays(timelineEnd, timelineStart)

    const left = Math.max(0, (daysFromStart / totalDays) * 100)
    const width = Math.min(100 - left, (duration / totalDays) * 100)

    return { left: `${left}%`, width: `${width}%` }
  }

  const getResourceAssignments = (resourceId: string) => {
    return assignments.filter((assignment) => {
      const matchesResource = assignment.resource_id === resourceId
      const matchesProjectFilter = selectedProjects.length === 0 || selectedProjects.includes(assignment.project_id)

      // Check if assignment overlaps with timeline
      const assignmentStart = parseISO(assignment.start_date)
      const assignmentEnd = parseISO(assignment.end_date)
      const overlaps = assignmentStart <= timelineEnd && assignmentEnd >= timelineStart

      return matchesResource && matchesProjectFilter && overlaps
    })
  }

  const getProjectColor = (projectName: string) => {
    const colors = [
      "bg-blue-500",
      "bg-green-500",
      "bg-yellow-500",
      "bg-purple-500",
      "bg-pink-500",
      "bg-indigo-500",
      "bg-red-500",
      "bg-teal-500",
    ]
    const hash = projectName.split("").reduce((a, b) => {
      a = (a << 5) - a + b.charCodeAt(0)
      return a & a
    }, 0)
    return colors[Math.abs(hash) % colors.length]
  }

  if (loading) {
    return <div className="flex justify-center p-8">Loading timeline data...</div>
  }

  return (
    <div className="space-y-4">
      {/* Timeline header */}
      <div className="flex items-center space-x-4 mb-6">
        <div className="w-48 text-sm font-medium">Resource</div>
        <div className="flex-1 relative" style={{ minWidth: `${timelineWidth}px` }}>
          <div className="flex">
            {Array.from({ length: 12 }, (_, i) => {
              const weekStart = addWeeks(timelineStart, i)
              return (
                <div key={i} className="flex-1 text-center text-xs text-muted-foreground border-l border-border">
                  {format(weekStart, "MMM dd")}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Resource rows */}
      {filteredResources.map((resource) => {
        const resourceAssignments = getResourceAssignments(resource.id)

        return (
          <Card key={resource.id}>
            <CardContent className="p-4">
              <div className="flex items-center space-x-4">
                <div className="w-48 space-y-1">
                  <div className="font-medium">{resource.name}</div>
                  <Badge variant="secondary" className="text-xs">
                    {resource.role}
                  </Badge>
                </div>

                <div
                  className="flex-1 relative"
                  style={{
                    minWidth: `${timelineWidth}px`,
                    height: `${Math.max(60, resourceAssignments.length * 16 + 20)}px`,
                  }}
                >
                  {/* Week grid lines */}
                  <div className="absolute inset-0 flex">
                    {Array.from({ length: 12 }, (_, i) => (
                      <div key={i} className="flex-1 border-l border-border/30" />
                    ))}
                  </div>

                  {/* Assignment bars */}
                  {resourceAssignments.map((assignment, index) => {
                    const position = getAssignmentPosition(assignment)
                    const projectColor = getProjectColor(assignment.project?.name || "Unknown")

                    return (
                      <div
                        key={assignment.id}
                        className={`absolute h-12 ${projectColor} rounded text-white text-xs flex items-center px-2 shadow-sm border border-white/20`}
                        style={{
                          left: position.left,
                          width: position.width,
                          top: `${index * 16 + 8}px`,
                          zIndex: 10 - index,
                        }}
                        title={`${assignment.project?.name}: ${assignment.total_hours}h (${Math.round((assignment.total_hours / 40) * 100)}% capacity) - ${format(parseISO(assignment.start_date), "MMM dd")} to ${format(parseISO(assignment.end_date), "MMM dd")}`}
                      >
                        <span className="truncate font-medium">
                          {assignment.project?.name} ({assignment.total_hours}h)
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
