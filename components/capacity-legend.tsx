"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Info } from "lucide-react"

export function CapacityLegend() {
  return (
    <Card className="mb-4">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm flex items-center space-x-2">
          <Info className="h-4 w-4" />
          <span>Capacity Guide</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span>Weekly Capacity:</span>
          <Badge variant="outline">40 hours (8h/day × 5 days)</Badge>
        </div>
        <div className="space-y-1">
          <div className="flex items-center space-x-2 text-sm">
            <div className="w-3 h-3 bg-green-500 rounded"></div>
            <span>
              {"<"}80% ({"<"}32h) - Good availability
            </span>
          </div>
          <div className="flex items-center space-x-2 text-sm">
            <div className="w-3 h-3 bg-yellow-500 rounded"></div>
            <span>80-99% (32-39h) - Near capacity</span>
          </div>
          <div className="flex items-center space-x-2 text-sm">
            <div className="w-3 h-3 bg-red-500 rounded"></div>
            <span>≥100% (≥40h) - Fully booked</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
