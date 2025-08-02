import type { Resource, Project, HourAssignment } from "./types"

// Mock data for development
export const mockResources: Resource[] = [
  {
    id: "1",
    name: "Alice Johnson",
    role: "Data Scientist",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "2",
    name: "Bob Smith",
    role: "Business Analyst",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "3",
    name: "Carol Davis",
    role: "RPA Developer",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "4",
    name: "David Wilson",
    role: "ML Engineer",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
]

export const mockProjects: Project[] = [
  {
    id: "1",
    name: "Holiday / PTO",
    description: "Time off and personal leave",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "2",
    name: "Customer Churn Prediction",
    description: "ML model to predict customer churn",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "3",
    name: "Supply Chain Optimization",
    description: "Optimize supply chain using AI",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "4",
    name: "Sales Forecasting",
    description: "Automated sales forecasting system",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
]

export const mockAssignments: HourAssignment[] = [
  {
    id: "1",
    resource_id: "1",
    project_id: "2",
    start_date: "2024-12-30",
    end_date: "2025-01-10",
    total_hours: 40,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "2",
    resource_id: "2",
    project_id: "3",
    start_date: "2025-01-06",
    end_date: "2025-01-17",
    total_hours: 32,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "3",
    resource_id: "1",
    project_id: "1",
    start_date: "2025-01-13",
    end_date: "2025-01-17",
    total_hours: 40,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "4",
    resource_id: "3",
    project_id: "4",
    start_date: "2025-01-20",
    end_date: "2025-02-07",
    total_hours: 60,
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
]

// Mock storage for development
const mockResourcesStore = [...mockResources]
const mockProjectsStore = [...mockProjects]
const mockAssignmentsStore = [...mockAssignments]

export const mockApi = {
  // Resources
  getResources: async () => ({ data: mockResourcesStore, error: null }),
  createResource: async (resource: Omit<Resource, "id" | "created_at" | "updated_at">) => {
    const newResource: Resource = {
      ...resource,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    mockResourcesStore.push(newResource)
    return { data: newResource, error: null }
  },
  updateResource: async (id: string, updates: Partial<Resource>) => {
    const index = mockResourcesStore.findIndex((r) => r.id === id)
    if (index === -1) return { data: null, error: new Error("Resource not found") }

    const oldResource = { ...mockResourcesStore[index] }
    mockResourcesStore[index] = {
      ...mockResourcesStore[index],
      ...updates,
      updated_at: new Date().toISOString(),
    }
    return { data: mockResourcesStore[index], error: null, oldData: oldResource }
  },
  deleteResource: async (id: string) => {
    const index = mockResourcesStore.findIndex((r) => r.id === id)
    if (index === -1) return { data: null, error: new Error("Resource not found") }

    const deletedResource = mockResourcesStore[index]
    mockResourcesStore.splice(index, 1)

    // Also remove any assignments for this resource
    for (let i = mockAssignmentsStore.length - 1; i >= 0; i--) {
      if (mockAssignmentsStore[i].resource_id === id) {
        mockAssignmentsStore.splice(i, 1)
      }
    }

    return { data: deletedResource, error: null }
  },

  // Projects
  getProjects: async () => ({ data: mockProjectsStore, error: null }),
  createProject: async (project: Omit<Project, "id" | "created_at" | "updated_at">) => {
    const newProject: Project = {
      ...project,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    mockProjectsStore.push(newProject)
    return { data: newProject, error: null }
  },
  updateProject: async (id: string, updates: Partial<Project>) => {
    const index = mockProjectsStore.findIndex((p) => p.id === id)
    if (index === -1) return { data: null, error: new Error("Project not found") }

    const oldProject = { ...mockProjectsStore[index] }
    mockProjectsStore[index] = {
      ...mockProjectsStore[index],
      ...updates,
      updated_at: new Date().toISOString(),
    }
    return { data: mockProjectsStore[index], error: null, oldData: oldProject }
  },
  deleteProject: async (id: string) => {
    const index = mockProjectsStore.findIndex((p) => p.id === id)
    if (index === -1) return { data: null, error: new Error("Project not found") }

    const deletedProject = mockProjectsStore[index]
    mockProjectsStore.splice(index, 1)

    // Also remove any assignments for this project
    for (let i = mockAssignmentsStore.length - 1; i >= 0; i--) {
      if (mockAssignmentsStore[i].project_id === id) {
        mockAssignmentsStore.splice(i, 1)
      }
    }

    return { data: deletedProject, error: null }
  },

  // Assignments
  getAssignments: async () => {
    const assignmentsWithRelations = mockAssignmentsStore.map((assignment) => ({
      ...assignment,
      resource: mockResourcesStore.find((r) => r.id === assignment.resource_id),
      project: mockProjectsStore.find((p) => p.id === assignment.project_id),
    }))
    return { data: assignmentsWithRelations, error: null }
  },
  createAssignment: async (assignment: Omit<HourAssignment, "id" | "created_at" | "updated_at">) => {
    const newAssignment: HourAssignment = {
      ...assignment,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }
    mockAssignmentsStore.push(newAssignment)
    return { data: newAssignment, error: null }
  },
  updateAssignment: async (id: string, updates: Partial<HourAssignment>) => {
    const index = mockAssignmentsStore.findIndex((a) => a.id === id)
    if (index === -1) return { data: null, error: new Error("Assignment not found") }

    const oldAssignment = { ...mockAssignmentsStore[index] }
    mockAssignmentsStore[index] = {
      ...mockAssignmentsStore[index],
      ...updates,
      updated_at: new Date().toISOString(),
    }

    // Return with relations
    const updatedAssignment = {
      ...mockAssignmentsStore[index],
      resource: mockResourcesStore.find((r) => r.id === mockAssignmentsStore[index].resource_id),
      project: mockProjectsStore.find((p) => p.id === mockAssignmentsStore[index].project_id),
    }

    return { data: updatedAssignment, error: null, oldData: oldAssignment }
  },
  deleteAssignment: async (id: string) => {
    const index = mockAssignmentsStore.findIndex((a) => a.id === id)
    if (index === -1) return { data: null, error: new Error("Assignment not found") }

    const deletedAssignment = mockAssignmentsStore[index]
    mockAssignmentsStore.splice(index, 1)
    return { data: deletedAssignment, error: null }
  },
}
