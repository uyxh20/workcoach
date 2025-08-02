"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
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
import { Edit, Trash2, Plus } from "lucide-react"
import { format } from "date-fns"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { logAudit } from "@/lib/audit"
import { useToast } from "@/hooks/use-toast"
import { WEEKLY_CAPACITY, validateWeeklyCapacity, distributeHoursWithOverflow } from "@/lib/utils/capacity-utils"
import type { HourAssignment, Project } from "@/lib/types"

interface CapacityBreakdownDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  resourceName: string
  resourceId: string
  weekLabel: string
  weekStart: Date
  weekEnd: Date
  assignments: Array<HourAssignment & { hours: number }>
  totalHours: number
  onAssignmentChange?: () => void
}

export function CapacityBreakdownDialog({
  open,
  onOpenChange,
  resourceName,
  resourceId,
  weekLabel,
  weekStart,
  weekEnd,
  assignments,
  totalHours,
  onAssignmentChange,
}: CapacityBreakdownDialogProps) {
  const [editingAssignment, setEditingAssignment] = useState<(HourAssignment & { hours: number }) | null>(null)
  const [showAddForm, setShowAddForm] = useState(false)
  const [projects, setProjects] = useState<Project[]>([])
  const [allAssignments, setAllAssignments] = useState<HourAssignment[]>([])
  const [loading, setLoading] = useState(false)

  // Edit form state
  const [editProjectId, setEditProjectId] = useState("")
  const [editStartDate, setEditStartDate] = useState("")
  const [editEndDate, setEditEndDate] = useState("")
  const [editTotalHours, setEditTotalHours] = useState("")

  // Add form state
  const [addProjectId, setAddProjectId] = useState("")
  const [addHours, setAddHours] = useState("")

  const { toast } = useToast()

  const capacityPercentage = Math.round((totalHours / WEEKLY_CAPACITY) * 100)
  const availableHours = WEEKLY_CAPACITY - totalHours

  useEffect(() => {
    if (open) {
      fetchProjects()
      fetchAllAssignments()
    }
  }, [open])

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

  const handleEdit = (assignment: HourAssignment & { hours: number }) => {
    setEditingAssignment(assignment)
    setEditProjectId(assignment.project_id)
    setEditStartDate(assignment.start_date)
    setEditEndDate(assignment.end_date)
    setEditTotalHours(assignment.total_hours.toString())
  }

  const handleEditSubmit = async () => {
    if (!editingAssignment || !editProjectId || !editStartDate || !editEndDate || !editTotalHours) return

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

    // Validate capacity
    const validation = validateWeeklyCapacity(
      allAssignments,
      resourceId,
      new Date(editStartDate),
      new Date(editEndDate),
      hours,
      editingAssignment.id,
    )

    if (!validation.isValid) {
      const conflictMessages = validation.conflicts.map(
        (c) => `Week of ${format(c.week, "MMM dd")}: ${c.requested}h requested, only ${c.available}h available`,
      )
      toast({
        title: "Capacity exceeded",
        description: `Cannot allocate hours:\n${conflictMessages.join("\n")}`,
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      let data, error, oldData

      const updateData = {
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

      setEditingAssignment(null)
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

  const handleAddHours = async () => {
    if (!addProjectId || !addHours) return

    const hours = Math.round(Number.parseFloat(addHours))
    if (hours <= 0) {
      toast({
        title: "Invalid hours",
        description: "Hours must be a positive number.",
        variant: "destructive",
      })
      return
    }

    if (hours > availableHours) {
      // Try to distribute with overflow
      const distribution = distributeHoursWithOverflow(allAssignments, resourceId, weekStart, weekEnd, hours)

      if (!distribution.success) {
        toast({
          title: "Cannot allocate hours",
          description: distribution.message || "Not enough capacity available.",
          variant: "destructive",
        })
        return
      }

      // Show confirmation for overflow
      const overflowWeeks = Math.ceil((hours - availableHours) / WEEKLY_CAPACITY)
      if (distribution.adjustedEndDate && distribution.adjustedEndDate > weekEnd) {
        toast({
          title: "Hours will overflow",
          description: `${hours - availableHours} hours will be allocated to following weeks ending ${format(distribution.adjustedEndDate, "MMM dd, yyyy")}.`,
        })
      }
    }

    setLoading(true)
    try {
      let data, error

      const newAssignment = {
        resource_id: resourceId,
        project_id: addProjectId,
        start_date: weekStart.toISOString().split("T")[0],
        end_date: weekEnd.toISOString().split("T")[0],
        total_hours: hours,
      }

      if (isSupabaseConfigured()) {
        const result = await supabase
          .from("hour_assignments")
          .insert(newAssignment)
          .select(`
            *,
            resource:resources(*),
            project:projects(*)
          `)
          .single()
        data = result.data
        error = result.error
      } else {
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.createAssignment(newAssignment)
        data = result.data
        error = result.error
      }

      if (error) throw error

      await logAudit("hour_assignments", data.id, "CREATE", "current-user", null, data)

      toast({
        title: "Hours added",
        description: `${hours} hours have been allocated successfully.`,
      })

      setShowAddForm(false)
      setAddProjectId("")
      setAddHours("")
      onAssignmentChange?.()
    } catch (error) {
      console.error("Error adding hours:", error)
      toast({
        title: "Error",
        description: "Failed to add hours. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {resourceName} - Week of {weekLabel}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Capacity Summary */}
          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div>
              <div className="text-sm text-muted-foreground">Total Allocation</div>
              <div className="text-2xl font-bold">{totalHours} hours</div>
            </div>
            <div className="text-center">
              <div className="text-sm text-muted-foreground">Capacity Used</div>
              <div
                className={`text-2xl font-bold ${
                  capacityPercentage >= 100
                    ? "text-red-600"
                    : capacityPercentage >= 80
                      ? "text-yellow-600"
                      : "text-green-600"
                }`}
              >
                {capacityPercentage}%
              </div>
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Available</div>
              <div className={`text-2xl font-bold ${availableHours > 0 ? "text-green-600" : "text-red-600"}`}>
                {availableHours}h
              </div>
            </div>
          </div>

          {/* Add Hours Form */}
          {availableHours > 0 && !showAddForm && (
            <Button onClick={() => setShowAddForm(true)} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Add Hours to This Week
            </Button>
          )}

          {showAddForm && (
            <div className="p-4 border rounded-lg space-y-4">
              <h3 className="font-medium">Add Hours to This Week</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="add-project">Project</Label>
                  <Select value={addProjectId} onValueChange={setAddProjectId}>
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
                <div>
                  <Label htmlFor="add-hours">Hours</Label>
                  <Input
                    id="add-hours"
                    type="number"
                    min="1"
                    max={availableHours}
                    value={addHours}
                    onChange={(e) => setAddHours(e.target.value)}
                    placeholder={`Max ${availableHours}h available`}
                  />
                </div>
              </div>
              <div className="flex space-x-2">
                <Button onClick={handleAddHours} disabled={loading}>
                  {loading ? "Adding..." : "Add Hours"}
                </Button>
                <Button variant="outline" onClick={() => setShowAddForm(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Assignments Table */}
          {assignments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project</TableHead>
                  <TableHead>Date Range</TableHead>
                  <TableHead className="text-right">Hours This Week</TableHead>
                  <TableHead className="text-right">Total Hours</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assignments.map((assignment) => (
                  <TableRow key={assignment.id}>
                    <TableCell>
                      {editingAssignment?.id === assignment.id ? (
                        <Select value={editProjectId} onValueChange={setEditProjectId}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {projects.map((project) => (
                              <SelectItem key={project.id} value={project.id}>
                                {project.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      ) : (
                        <div>
                          <div className="font-medium">{assignment.project?.name}</div>
                          {assignment.project?.description && (
                            <div className="text-sm text-muted-foreground">{assignment.project.description}</div>
                          )}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {editingAssignment?.id === assignment.id ? (
                        <div className="space-y-2">
                          <Input type="date" value={editStartDate} onChange={(e) => setEditStartDate(e.target.value)} />
                          <Input type="date" value={editEndDate} onChange={(e) => setEditEndDate(e.target.value)} />
                        </div>
                      ) : (
                        <>
                          {format(new Date(assignment.start_date), "MMM dd")} -{" "}
                          {format(new Date(assignment.end_date), "MMM dd")}
                        </>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary">{assignment.hours}h</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {editingAssignment?.id === assignment.id ? (
                        <Input
                          type="number"
                          min="1"
                          value={editTotalHours}
                          onChange={(e) => setEditTotalHours(e.target.value)}
                          className="w-20"
                        />
                      ) : (
                        <span className="text-muted-foreground">{assignment.total_hours}h</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {editingAssignment?.id === assignment.id ? (
                        <div className="flex space-x-2">
                          <Button size="sm" onClick={handleEditSubmit} disabled={loading}>
                            Save
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingAssignment(null)}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <div className="flex space-x-2">
                          <Button variant="outline" size="sm" onClick={() => handleEdit(assignment)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Assignment</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete this assignment for {assignment.project?.name}? This
                                  action cannot be undone.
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
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">No assignments for this week</div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
