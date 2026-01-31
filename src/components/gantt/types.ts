// 甘特图相关类型定义

export interface GanttTask {
  id: string | number;
  name: string;
  startDate: Date;
  endDate: Date;
  progress?: number; // 0-100
  color?: string;
  dependencies?: string[]; // 依赖的任务ID
  assignee?: string;
  description?: string;
}

export interface GanttTimeScale {
  start: Date;
  end: Date;
  pixelWidth: number;
  pixelsPerDay: number;
  pixelsPerHour: number;
}

export interface GanttViewRange {
  startDate: Date;
  endDate: Date;
  startIndex: number;
  endIndex: number;
}

export interface DragState {
  isDragging: boolean;
  taskId: string | number | null;
  dragType: 'move' | 'resize-start' | 'resize-end' | null;
  initialX: number;
  initialStartDate: Date | null;
  initialEndDate: Date | null;
}

export interface GanttGridLine {
  date: Date;
  position: number;
  type: 'major' | 'minor';
}

export interface TimeScaleOptions {
  startDate: Date;
  endDate: Date;
  width: number;
  snapToGrid?: boolean;
  gridUnit?: 'hour' | 'day' | 'week' | 'month';
  minGridWidth?: number;
}