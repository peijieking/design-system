export interface GanttTask {
  id: string | number
  name: string
  startDate: Date
  endDate: Date
  progress?: number
  parentId?: string | number
  children?: GanttTask[]
  [key: string]: any
}

export interface TimeScaleUnit {
  unit: 'day' | 'week' | 'month' | 'year'
  value: number
  label: string
  date: Date
}

export interface TimeScaleConfig {
  unit: 'day' | 'week' | 'month'
  step: number
  widthPerUnit: number
}

export interface VirtualScrollState {
  scrollTop: number
  startIndex: number
  endIndex: number
  visibleCount: number
  bufferSize: number
}

export interface DragState {
  isDragging: boolean
  taskId: string | number | null
  startX: number
  currentX: number
  snapThreshold: number
}
