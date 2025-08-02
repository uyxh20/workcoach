"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Calendar, AlertTriangle } from "lucide-react"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { logAudit } from "@/lib/audit"
import { useToast } from "@/hooks/use-toast"
import { validateWeeklyCapacity, distributeHoursWithOverflow } from "@/lib/utils/capacity-utils"
import type { Resource, Project, HourAssignment } from "@/lib/types"
import { format } from "date-fns"

interface AssignmentFormProps {
  onAssignmentCreated?: () => void
}

export function AssignmentForm({ onAssignmentCreated }: AssignmentFormProps) {
  const [open, setOpen] = useState(false)
  const [resources, setResources] = useState<Resource[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [allAssignments, setAllAssignments] = useState<HourAssignment[]>([])
  const [selectedResource, setSelectedResource] = useState("")
  const [selectedProject, setSelectedProject] = useState("")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [totalHours, setTotalHours] = useState("")
  const [loading, setLoading] = useState(false)
  const [capacityWarning, setCapacityWarning] = useState<string | null>(null)
  const [allowOverflow, setAllowOverflow] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    if (open) {
      fetchResources()
      fetchProjects()
      fetchAllAssignments()
    }
  }, [open])

  useEffect(() => {
    // Check capacity when form values change
    if (selectedResource && startDate && endDate && totalHours) {
      checkCapacity()
    } else {
      setCapacityWarning(null)
    }
  }, [selectedResource, startDate, endDate, totalHours, allAssignments])

  const fetchResources = async () => {
    if (isSupabaseConfigured()) {
      const { data } = await supabase.from("resources").select("*").order("name")
      if (data) setResources(data)
    } else {
      const { mockApi } = await import("@/lib/mock-data")
      const { data } = await mockApi.getResources()
      if (data) setResources(data)
    }
  }

  const fetchProjects = async () => {
    if (isSupabaseConfigured()) {
      const { data } = await supabase.from("projects").select("*").order("name")
      if (data) setProjects(data)
    } else {
      const { mockApi } = await import("@/lib/mock-data")
      const { data } = await mockApi.getProjects()
      if (data) setProjects(data)
    }
  }

  const fetchAllAssignments = async () => {
    if (isSupabaseConfigured()) {
      const { data } = await supabase.from("hour_assignments").select("*")
      if (data) setAllAssignments(data)
    } else {
      const { mockApi } = await import("@/lib/mock-data")
      const { data } = await mockApi.getAssignments()
      if (data) setAllAssignments(data.map((a) => ({ ...a, resource: undefined, project: undefined })))
    }
  }

  const checkCapacity = () => {
    const hours = Math.round(Number.parseFloat(totalHours))
    if (hours <= 0) return

    const validation = validateWeeklyCapacity(
      allAssignments,
      selectedResource,
      new Date(startDate),
      new Date(endDate),
      hours,
    )

    if (!validation.isValid) {
      const conflictMessages = validation.conflicts.map(
        (c) => `Week of ${format(c.week, "MMM dd")}: ${c.requested}h requested, only ${c.available}h available`,
      )
      setCapacityWarning(`Capacity exceeded in ${validation.conflicts.length} week(s):\n${conflictMessages.join("\n")}`)

      // Check if overflow is possible
      const distribution = distributeHoursWithOverflow(
        allAssignments,
        selectedResource,
        new Date(startDate),
        new Date(endDate),
        hours,
      )

      if (distribution.success) {
        setAllowOverflow(true)
        setCapacityWarning(
          (prev) =>
            prev +
            `\n\nHours can be distributed with overflow ending ${format(distribution.adjustedEndDate!, "MMM dd, yyyy")}.`,
        )
      } else {
        setAllowOverflow(false)
      }
    } else {
      setCapacityWarning(null)
      setAllowOverflow(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedResource || !selectedProject || !startDate || !endDate || !totalHours) return

    const hours = Math.round(Number.parseFloat(totalHours))
    if (hours <= 0) {
      toast({
        title: "Invalid hours",
        description: "Hours must be a positive number.",
        variant: "destructive",
      })
      return
    }

    if (new Date(endDate) < new Date(startDate)) {
      toast({
        title: "Invalid date range",
        description: "End date must be after start date.",
        variant: "destructive",
      })
      return
    }

    // Check capacity one more time
    const validation = validateWeeklyCapacity(
      allAssignments,
      selectedResource,
      new Date(startDate),
      new Date(endDate),
      hours,
    )

    if (!validation.isValid && !allowOverflow) {
      toast({
        title: "Capacity exceeded",
        description: "Cannot allocate hours due to capacity constraints.",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      let data, error
      let finalEndDate = endDate

      // Handle overflow if needed
      if (!validation.isValid && allowOverflow) {
        const distribution = distributeHoursWithOverflow(
          allAssignments,
          selectedResource,
          new Date(startDate),
          new Date(endDate),
          hours,
        )

        if (distribution.success && distribution.adjustedEndDate) {
          finalEndDate = distribution.adjustedEndDate.toISOString().split("T")[0]
        }
      }

      if (isSupabaseConfigured()) {
        const result = await supabase
          .from("hour_assignments")
          .insert({
            resource_id: selectedResource,
            project_id: selectedProject,
            start_date: startDate,
            end_date: finalEndDate,
            total_hours: hours,
          })
          .select()
          .single()
        data = result.data
        error = result.error
      } else {
        // Use mock API for development
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.createAssignment({
          resource_id: selectedResource,
          project_id: selectedProject,
          start_date: startDate,
          end_date: finalEndDate,
          total_hours: hours,
        })
        data = result.data
        error = result.error
      }

      if (error) throw error

      await logAudit("hour_assignments", data.id, "CREATE", "current-user", null, data)

      toast({
        title: "Assignment created",
        description: `${hours} hours assigned successfully${finalEndDate !== endDate ? " with overflow to " + format(new Date(finalEndDate), "MMM dd, yyyy") : ""}.`,
      })

      // Reset form
      setSelectedResource("")
      setSelectedProject("")
      setStartDate("")
      setEndDate("")
      setTotalHours("")
      setCapacityWarning(null)
      setAllowOverflow(false)
      setOpen(false)
      onAssignmentCreated?.()
    } catch (error) {
      console.error("Error creating assignment:", error)
      toast({
        title: "Error",
        description: "Failed to create assignment. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Calendar className="h-4 w-4 mr-2" />
          Assign Hours
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Hours</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="resource">Resource</Label>
            <Select value={selectedResource} onValueChange={setSelectedResource}>
              <SelectTrigger>
                <SelectValue placeholder="Select a resource" />
              </SelectTrigger>
              <SelectContent>
                {resources.map((resource) => (
                  <SelectItem key={resource.id} value={resource.id}>
                    {resource.name} ({resource.role})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="project">Project</Label>
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger>
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                {projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="start-date">Start Date</Label>
              <Input
                id="start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="end-date">End Date</Label>
              <Input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
            </div>
          </div>

          <div>
            <Label htmlFor="total-hours">Total Hours</Label>
            <Input
              id="total-hours"
              type="number"
              min="1"
              step="1"
              value={totalHours}
              onChange={(e) => setTotalHours(e.target.value)}
              placeholder="Enter total hours"
              required
            />
          </div>

          {capacityWarning && (
            <Alert variant={allowOverflow ? "default" : "destructive"}>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="whitespace-pre-line">{capacityWarning}</AlertDescription>
            </Alert>
          )}

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || (capacityWarning && !allowOverflow)}>
              {loading ? "Assigning..." : "Assign Hours"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
