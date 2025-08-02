"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus } from "lucide-react"
import { supabase, isSupabaseConfigured } from "@/lib/supabase"
import { logAudit } from "@/lib/audit"
import { useToast } from "@/hooks/use-toast"

interface ResourceFormProps {
  onResourceCreated?: () => void
}

export function ResourceForm({ onResourceCreated }: ResourceFormProps) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [role, setRole] = useState("")
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !role.trim()) return

    setLoading(true)
    try {
      let data, error

      if (isSupabaseConfigured()) {
        const result = await supabase
          .from("resources")
          .insert({ name: name.trim(), role: role.trim() })
          .select()
          .single()
        data = result.data
        error = result.error
      } else {
        // Use mock API for development
        const { mockApi } = await import("@/lib/mock-data")
        const result = await mockApi.createResource({ name: name.trim(), role: role.trim() })
        data = result.data
        error = result.error
      }

      if (error) throw error

      await logAudit("resources", data.id, "CREATE", "current-user", null, data)

      toast({
        title: "Resource created",
        description: `${name} has been added as a ${role}.`,
      })

      setName("")
      setRole("")
      setOpen(false)
      onResourceCreated?.()
    } catch (error) {
      console.error("Error creating resource:", error)
      toast({
        title: "Error",
        description: "Failed to create resource. Please try again.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Resource
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Resource</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter resource name"
              required
            />
          </div>
          <div>
            <Label htmlFor="role">Role</Label>
            <Input
              id="role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder="e.g., Data Scientist, BA, RPA Developer"
              required
            />
          </div>
          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Resource"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
