"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import { Edit, Trash2, Users } from "lucide-react"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { logAudit } from "@/lib/audit"
import { useToast } from "@/hooks/use-toast"
import type { Resource } from "@/lib/types"

interface ResourceManagementProps {
  onResourceChange?: () => void
}

export function ResourceManagement({ onResourceChange }: ResourceManagementProps) {
  const [resources, setResources] = useState<Resource[]>([])
  const [editingResource, setEditingResource] = useState<Resource | null>(null)
  const [editName, setEditName] = useState("")
  const [editRole, setEditRole] = useState("")
  const [loading, setLoading] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    fetchResources()
  }, [])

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

  const handleEdit = (resource: Resource) => {
    setEditingResource(resource)
    setEditName(resource.name)
    setEditRole(resource.role)
    setEditDialogOpen(true)
  }

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingResource || !editName.trim() || !editRole.trim()) return

    setLoading(true)
    try {
      let data, error, oldData

      if (isSupabaseConfigured()) {
        const result = await supabase
          .from("resources")
          .update({ name: editName.trim(), role: editRole.trim() })
          .eq("id", editingResource.id)
          .select()
          .single()
        data = result.data
        error = result.error
        oldData = editingResource
      } else {
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.updateResource(editingResource.id, {
          name: editName.trim(),
          role: editRole.trim(),
        })
        data = result.data
        error = result.error
        oldData = result.oldData
      }

      if (error) throw error

      await logAudit("resources", data.id, "UPDATE", "current-user", oldData, data)

      toast({
        title: "Resource updated",
        description: `${editName} has been updated successfully.`,
      })

      setEditDialogOpen(false)
      setEditingResource(null)
      fetchResources()
      onResourceChange?.()
    } catch (error) {
      console.error("Error updating resource:", error)
      toast({
        title: "Error",
        description: "Failed to update resource. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (resource: Resource) => {
    setLoading(true)
    try {
      let error

      if (isSupabaseConfigured()) {
        const result = await supabase.from("resources").delete().eq("id", resource.id)
        error = result.error
      } else {
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.deleteResource(resource.id)
        error = result.error
      }

      if (error) throw error

      await logAudit("resources", resource.id, "DELETE", "current-user", resource, null)

      toast({
        title: "Resource deleted",
        description: `${resource.name} has been removed from the system.`,
      })

      fetchResources()
      onResourceChange?.()
    } catch (error) {
      console.error("Error deleting resource:", error)
      toast({
        title: "Error",
        description: "Failed to delete resource. Please try again.",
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
          <Users className="h-5 w-5" />
          <span>Manage Resources</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Created</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {resources.map((resource) => (
              <TableRow key={resource.id}>
                <TableCell className="font-medium">{resource.name}</TableCell>
                <TableCell>
                  <Badge variant="secondary">{resource.role}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {new Date(resource.created_at).toLocaleDateString()}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end space-x-2">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(resource)} disabled={loading}>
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
                          <AlertDialogTitle>Delete Resource</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete {resource.name}? This will also remove all their hour
                            assignments. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDelete(resource)}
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
              <DialogTitle>Edit Resource</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Name</Label>
                <Input
                  id="edit-name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Enter resource name"
                  required
                />
              </div>
              <div>
                <Label htmlFor="edit-role">Role</Label>
                <Input
                  id="edit-role"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  placeholder="e.g., Data Scientist, BA, RPA Developer"
                  required
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? "Updating..." : "Update Resource"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}
