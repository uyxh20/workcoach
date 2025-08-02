"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Edit, Trash2, Clock } from "lucide-react"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { logAudit } from "@/lib/audit"
import { useToast } from "@/hooks/use-toast"
import type { Resource, Project, HourAssignment } from "@/lib/types"
import { format } from "date-fns"

interface AssignmentManagementProps {
  onAssignmentChange?: () => void
}

export function AssignmentManagement({ onAssignmentChange }: AssignmentManagementProps) {
  const [assignments, setAssignments] = useState<HourAssignment[]>([])
  const [resources, setResources] = useState<Resource[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [editingAssignment, setEditingAssignment] = useState<HourAssignment | null>(null)
  const [editResourceId, setEditResourceId] = useState("")
  const [editProjectId, setEditProjectId] = useState("")
  const [editStartDate, setEditStartDate] = useState("")
  const [editEndDate, setEditEndDate] = useState("")
  const [editTotalHours, setEditTotalHours] = useState("")
  const [loading, setLoading] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    if (isSupabaseConfigured()) {
      const [assignmentsResult, resourcesResult, projectsResult] = await Promise.all([
        supabase
          .from("hour_assignments")
          .select(`
          *,
          resource:resources(*),
          project:projects(*)
        `)
          .order("created_at", { ascending: false }),
        supabase.from("resources").select("*").order("name"),
        supabase.from("projects").select("*").order("name"),
      ])

      if (assignmentsResult.data) setAssignments(assignmentsResult.data)
      if (resourcesResult.data) setResources(resourcesResult.data)
      if (projectsResult.data) setProjects(projectsResult.data)
    } else {
      const { mockApi } = await import("@/lib/mock-data")
      const [assignmentsResult, resourcesResult, projectsResult] = await Promise.all([
        mockApi.getAssignments(),
        mockApi.getResources(),
        mockApi.getProjects(),
      ])

      if (assignmentsResult.data) setAssignments(assignmentsResult.data)
      if (resourcesResult.data) setResources(resourcesResult.data)
      if (projectsResult.data) setProjects(projectsResult.data)
    }
  }

  const handleEdit = (assignment: HourAssignment) => {
    setEditingAssignment(assignment)
    setEditResourceId(assignment.resource_id)
    setEditProjectId(assignment.project_id)
    setEditStartDate(assignment.start_date)
    setEditEndDate(assignment.end_date)
    setEditTotalHours(assignment.total_hours.toString())
    setEditDialogOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingAssignment || !editResourceId || !editProjectId || !editStartDate || !editEndDate || !editTotalHours)
      return

    const hours = Math.round(Number.parseFloat(editTotalHours))
    if (hours <= 0) {
      toast({
        title: "Invalid hours",
        description: "Hours must be a positive number.",
        variant: "destructive",
      })
      return
    }

    if (new Date(editEndDate) < new Date(editStartDate)) {
      toast({
        title: "Invalid date range",
        description: "End date must be after start date.",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      let data, error, oldData

      const updateData = {
        resource_id: editResourceId,
        project_id: editProjectId,
        start_date: editStartDate,
        end_date: editEndDate,
        total_hours: hours,
      }

      if (isSupabaseConfigured()) {
        const result = await supabase
          .from("hour_assignments")
          .update(updateData)
          .eq("id", editingAssignment.id)
          .select(`
            *,
            resource:resources(*),
            project:projects(*)
          `)
          .single()
        data = result.data
        error = result.error
        oldData = editingAssignment
      } else {
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.updateAssignment(editingAssignment.id, updateData)
        data = result.data
        error = result.error
        oldData = result.oldData
      }

      if (error) throw error

      await logAudit("hour_assignments", data.id, "UPDATE", "current-user", oldData, data)

      toast({
        title: "Assignment updated",
        description: "Hour assignment has been updated successfully.",
      })

      setEditDialogOpen(false)
      setEditingAssignment(null)
      fetchData()
      onAssignmentChange?.()
    } catch (error) {
      console.error("Error updating assignment:", error)
      toast({
        title: "Error",
        description: "Failed to update assignment. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (assignment: HourAssignment) => {
    setLoading(true)
    try {
      let error

      if (isSupabaseConfigured()) {
        const result = await supabase.from("hour_assignments").delete().eq("id", assignment.id)
        error = result.error
      } else {
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.deleteAssignment(assignment.id)
        error = result.error
      }

      if (error) throw error

      await logAudit("hour_assignments", assignment.id, "DELETE", "current-user", assignment, null)

      toast({
        title: "Assignment deleted",
        description: "Hour assignment has been removed successfully.",
      })

      fetchData()
      onAssignmentChange?.()
    } catch (error) {
      console.error("Error deleting assignment:", error)
      toast({
        title: "Error",
        description: "Failed to delete assignment. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Clock className="h-5 w-5" />
          <span>Manage Hour Assignments</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Resource</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Date Range</TableHead>
              <TableHead>Hours</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {assignments.map((assignment) => (
              <TableRow key={assignment.id}>
                <TableCell>
                  <div className="space-y-1">
                    <div className="font-medium">{assignment.resource?.name}</div>
                    <Badge variant="outline" className="text-xs">
                      {assignment.resource?.role}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <div className="font-medium">{assignment.project?.name}</div>
                    {assignment.project?.description && (
                      <div className="text-xs text-muted-foreground">{assignment.project.description}</div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-sm">
                  {format(new Date(assignment.start_date), "MMM dd, yyyy")} -{" "}
                  {format(new Date(assignment.end_date), "MMM dd, yyyy")}
                </TableCell>
                <TableCell>
                  <Badge variant="secondary">{assignment.total_hours}h</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {format(new Date(assignment.created_at), "MMM dd, yyyy")}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(assignment)} disabled={loading}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" disabled={loading}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Assignment</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete this hour assignment for {assignment.resource?.name} on{" "}
                            {assignment.project?.name}? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(assignment)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {/* Edit Dialog */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Hour Assignment</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <Label htmlFor="edit-resource">Resource</Label>
                <Select value={editResourceId} onValueChange={setEditResourceId}>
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
                <Label htmlFor="edit-project">Project</Label>
                <Select value={editProjectId} onValueChange={setEditProjectId}>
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
                  <Label htmlFor="edit-start-date">Start Date</Label>
                  <Input
                    id="edit-start-date"
                    type="date"
                    value={editStartDate}
                    onChange={(e) => setEditStartDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="edit-end-date">End Date</Label>
                  <Input
                    id="edit-end-date"
                    type="date"
                    value={editEndDate}
                    onChange={(e) => setEditEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="edit-total-hours">Total Hours</Label>
                <Input
                  id="edit-total-hours"
                  type="number"
                  min="1"
                  step="1"
                  value={editTotalHours}
                  onChange={(e) => setEditTotalHours(e.target.value)}
                  placeholder="Enter total hours"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Updating..." : "Update Assignment"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
