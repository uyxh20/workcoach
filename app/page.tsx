"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Calendar, Grid3X3, Filter } from "lucide-react"
import { ResourceForm } from "@/components/resource-form"
import { ProjectForm } from "@/components/project-form"
import { AssignmentForm } from "@/components/assignment-form"
import { CapacityView } from "@/components/capacity-view"
import { TimelineView } from "@/components/timeline-view"
import { Filters } from "@/components/filters"
import type { ViewMode } from "@/lib/types"
import { isSupabaseConfigured } from "@/lib/supabase"
import { SettingsDialog } from "@/components/settings-dialog"
import { CapacityLegend } from "@/components/capacity-legend"

export default function WorkCoachApp() {
  const [viewMode, setViewMode] = useState<ViewMode>("capacity")
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedResources, setSelectedResources] = useState<string[]>([])
  const [selectedProjects, setSelectedProjects] = useState<string[]>([])
  const [refreshKey, setRefreshKey] = useState(0)
  const [isConfigured] = useState(isSupabaseConfigured())

  const handleDataChange = () => {
    setRefreshKey((prev) => prev + 1)
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Work Coach</h1>
              <p className="text-muted-foreground">AI CoE Resource Management</p>
            </div>

            <div className="flex items-center space-x-2">
              <ResourceForm onResourceCreated={handleDataChange} />
              <ProjectForm onProjectCreated={handleDataChange} />
              <AssignmentForm onAssignmentCreated={handleDataChange} />
              <SettingsDialog onDataChange={handleDataChange} />
            </div>
          </div>
        </div>
      </div>
      {!isConfigured && (
        <div className="bg-yellow-50 border-b border-yellow-200">
          <div className="container mx-auto px-4 py-2">
            <p className="text-sm text-yellow-800">
              <strong>Development Mode:</strong> Using mock data. Configure Supabase integration for full functionality.
            </p>
          </div>
        </div>
      )}

      <div className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* Sidebar */}
          <div className="hidden lg:block w-64 space-y-4">
            <Filters
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              selectedResources={selectedResources}
              onResourcesChange={setSelectedResources}
              selectedProjects={selectedProjects}
              onProjectsChange={setSelectedProjects}
            />
          </div>

          {/* Mobile Filter Sheet */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden mb-4 bg-transparent">
                <Filter className="h-4 w-4 mr-2" />
                Filters
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80">
              <div className="mt-6">
                <Filters
                  searchTerm={searchTerm}
                  onSearchChange={setSearchTerm}
                  selectedResources={selectedResources}
                  onResourcesChange={setSelectedResources}
                  selectedProjects={selectedProjects}
                  onProjectsChange={setSelectedProjects}
                />
              </div>
            </SheetContent>
          </Sheet>

          {/* Main Content */}
          <div className="flex-1">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center space-x-2">
                    {viewMode === "capacity" ? (
                      <>
                        <Grid3X3 className="h-5 w-5" />
                        <span>Capacity View</span>
                      </>
                    ) : (
                      <>
                        <Calendar className="h-5 w-5" />
                        <span>Timeline View</span>
                      </>
                    )}
                  </CardTitle>

                  <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as ViewMode)}>
                    <TabsList>
                      <TabsTrigger value="capacity" className="flex items-center space-x-2">
                        <Grid3X3 className="h-4 w-4" />
                        <span>Capacity</span>
                      </TabsTrigger>
                      <TabsTrigger value="timeline" className="flex items-center space-x-2">
                        <Calendar className="h-4 w-4" />
                        <span>Timeline</span>
                      </TabsTrigger>
                    </TabsList>
                  </Tabs>
                </div>
              </CardHeader>

              <CardContent>
                <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as ViewMode)}>
                  <TabsContent value="capacity" className="mt-0">
                    <CapacityLegend />
                    <CapacityView
                      key={`capacity-${refreshKey}`}
                      searchTerm={searchTerm}
                      selectedResources={selectedResources}
                      selectedProjects={selectedProjects}
                      onAssignmentChange={handleDataChange}
                    />
                  </TabsContent>

                  <TabsContent value="timeline" className="mt-0">
                    <TimelineView
                      key={`timeline-${refreshKey}`}
                      searchTerm={searchTerm}
                      selectedResources={selectedResources}
                      selectedProjects={selectedProjects}
                    />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}
