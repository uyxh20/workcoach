"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Settings } from "lucide-react"
import { ResourceManagement } from "./resource-management"
import { ProjectManagement } from "./project-management"
import { AssignmentManagement } from "./assignment-management"

interface SettingsDialogProps {
  onDataChange?: () => void
}

export function SettingsDialog({ onDataChange }: SettingsDialogProps) {
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Settings className="h-4 w-4 mr-2" />
          Settings
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>System Settings</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="assignments" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="assignments">Hour Assignments</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
            <TabsTrigger value="projects">Projects</TabsTrigger>
          </TabsList>
          <TabsContent value="assignments" className="mt-6">
            <AssignmentManagement onAssignmentChange={onDataChange} />
          </TabsContent>
          <TabsContent value="resources" className="mt-6">
            <ResourceManagement onResourceChange={onDataChange} />
          </TabsContent>
          <TabsContent value="projects" className="mt-6">
            <ProjectManagement onProjectChange={onDataChange} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
