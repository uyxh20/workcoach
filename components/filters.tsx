"use client"

import { useState, useEffect } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Search } from "lucide-react"
import { supabase } from "@/lib/supabase"
import type { Resource, Project } from "@/lib/types"
import { isSupabaseConfigured } from "@/lib/supabase"

interface FiltersProps {
  searchTerm: string
  onSearchChange: (term: string) => void
  selectedResources: string[]
  onResourcesChange: (resources: string[]) => void
  selectedProjects: string[]
  onProjectsChange: (projects: string[]) => void
}

export function Filters({
  searchTerm,
  onSearchChange,
  selectedResources,
  onResourcesChange,
  selectedProjects,
  onProjectsChange,
}: FiltersProps) {
  const [resources, setResources] = useState<Resource[]>([])
  const [projects, setProjects] = useState<Project[]>([])

  useEffect(() => {
    fetchFilters()
  }, [])

  const fetchFilters = async () => {
    if (isSupabaseConfigured()) {
      const [resourcesResult, projectsResult] = await Promise.all([
        supabase.from("resources").select("*").order("name"),
        supabase.from("projects").select("*").order("name"),
      ])

      if (resourcesResult.data) setResources(resourcesResult.data)
      if (projectsResult.data) setProjects(projectsResult.data)
    } else {
      // Use mock data for development
      const { mockApi } = await import("@/lib/mock-data")
      const [resourcesResult, projectsResult] = await Promise.all([mockApi.getResources(), mockApi.getProjects()])

      if (resourcesResult.data) setResources(resourcesResult.data)
      if (projectsResult.data) setProjects(projectsResult.data)
    }
  }

  const handleResourceToggle = (resourceId: string, checked: boolean) => {
    if (checked) {
      onResourcesChange([...selectedResources, resourceId])
    } else {
      onResourcesChange(selectedResources.filter((id) => id !== resourceId))
    }
  }

  const handleProjectToggle = (projectId: string, checked: boolean) => {
    if (checked) {
      onProjectsChange([...selectedProjects, projectId])
    } else {
      onProjectsChange(selectedProjects.filter((id) => id !== projectId))
    }
  }

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search resources..."
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Resource Filter */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Resources</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {resources.map((resource) => (
            <div key={resource.id} className="flex items-center space-x-2">
              <Checkbox
                id={`resource-${resource.id}`}
                checked={selectedResources.includes(resource.id)}
                onCheckedChange={(checked) => handleResourceToggle(resource.id, checked as boolean)}
              />
              <Label htmlFor={`resource-${resource.id}`} className="text-sm font-normal cursor-pointer">
                {resource.name}
              </Label>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Project Filter */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Projects</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {projects.map((project) => (
            <div key={project.id} className="flex items-center space-x-2">
              <Checkbox
                id={`project-${project.id}`}
                checked={selectedProjects.includes(project.id)}
                onCheckedChange={(checked) => handleProjectToggle(project.id, checked as boolean)}
              />
              <Label htmlFor={`project-${project.id}`} className="text-sm font-normal cursor-pointer">
                {project.name}
              </Label>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  )
}
