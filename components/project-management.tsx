"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import { Edit, Trash2, FolderOpen } from "lucide-react"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { logAudit } from "@/lib/audit"
import { useToast } from "@/hooks/use-toast"
import type { Project } from "@/lib/types"

interface ProjectManagementProps {
  onProjectChange?: () => void
}

export function ProjectManagement({ onProjectChange }: ProjectManagementProps) {
  const [projects, setProjects] = useState<Project[]>([])
  const [editingProject, setEditingProject] = useState<Project | null>(null)
  const [editName, setEditName] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const [loading, setLoading] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchProjects()
  }, [])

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

  const handleEdit = (project: Project) => {
    setEditingProject(project)
    setEditName(project.name)
    setEditDescription(project.description || "")
    setEditDialogOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProject || !editName.trim()) return

    setLoading(true)
    try {
      let data, error, oldData

      if (isSupabaseConfigured()) {
        const result = await supabase
          .from("projects")
          .update({
            name: editName.trim(),
            description: editDescription.trim() || null,
          })
          .eq("id", editingProject.id)
          .select()
          .single()
        data = result.data
        error = result.error
        oldData = editingProject
      } else {
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.updateProject(editingProject.id, {
          name: editName.trim(),
          description: editDescription.trim() || null,
        })
        data = result.data
        error = result.error
        oldData = result.oldData
      }

      if (error) throw error

      await logAudit("projects", data.id, "UPDATE", "current-user", oldData, data)

      toast({
        title: "Project updated",
        description: `${editName} has been updated successfully.`,
      })

      setEditDialogOpen(false)
      setEditingProject(null)
      fetchProjects()
      onProjectChange?.()
    } catch (error) {
      console.error("Error updating project:", error)
      toast({
        title: "Error",
        description: "Failed to update project. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (project: Project) => {
    // Prevent deletion of Holiday/PTO project
    if (project.name === "Holiday / PTO") {
      toast({
        title: "Cannot delete",
        description: "The Holiday / PTO project cannot be deleted as it's a system project.",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      let error

      if (isSupabaseConfigured()) {
        const result = await supabase.from("projects").delete().eq("id", project.id)
        error = result.error
      } else {
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.deleteProject(project.id)
        error = result.error
      }

      if (error) throw error

      await logAudit("projects", project.id, "DELETE", "current-user", project, null)

      toast({
        title: "Project deleted",
        description: `${project.name} has been removed from the system.`,
      })

      fetchProjects()
      onProjectChange?.()
    } catch (error) {
      console.error("Error deleting project:", error)
      toast({
        title: "Error",
        description: "Failed to delete project. Please try again.",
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
          <FolderOpen className="h-5 w-5" />
          <span>Manage Projects</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {projects.map((project) => (
              <TableRow key={project.id}>
                <TableCell>
                  <div className="space-y-1">
                    <div className="font-medium">{project.name}</div>
                    {project.name === "Holiday / PTO" && (
                      <Badge variant="secondary" className="text-xs">
                        System Project
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell className="max-w-xs">
                  <div className="text-sm text-muted-foreground truncate">
                    {project.description || "No description"}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(project.created_at).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(project)} disabled={loading}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" disabled={loading || project.name === "Holiday / PTO"}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Project</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete {project.name}? This will also remove all hour assignments
                            associated with this project. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(project)}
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
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Project</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <Label htmlFor="edit-project-name">Project Name</Label>
                <Input
                  id="edit-project-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Enter project name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-project-description">Description (Optional)</Label>
                <Textarea
                  id="edit-project-description"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Brief project description"
                  rows={3}
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Updating..." : "Update Project"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
