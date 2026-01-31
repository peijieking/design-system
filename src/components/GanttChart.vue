<template>
  <div class="gantt-chart-container" ref="containerRef">
    <div class="gantt-chart-toolbar">
      <div class="toolbar-left">
        <button
          class="toolbar-btn"
          @click="zoomIn"
          :disabled="timeScaleConfig.widthPerUnit >= 120"
        >放大</button>
        <button
          class="toolbar-btn"
          @click="zoomOut"
          :disabled="timeScaleConfig.widthPerUnit <= 20"
        >缩小</button>
      </div>
      <div class="toolbar-center">
        <span class="toolbar-label">时间刻度：</span>
        <select v-model="selectedUnit" class="toolbar-select">
          <option value="day">按天</option>
          <option value="week">按周</option>
          <option value="month">按月</option>
        </select>
      </div>
      <div class="toolbar-right">
        <button class="toolbar-btn" @click="resetView">重置视图</button>
      </div>
    </div>
    <div class="gantt-chart-content" ref="contentRef">
      <div class="gantt-chart-left" ref="leftPanelRef">
        <TaskTable
          :tasks="flattenedTasks"
          :item-height="itemHeight"
          :scroll-top="sharedScrollTop"
          @scroll="handleLeftScroll"
        />
      </div>
      <div class="gantt-chart-splitter" ref="splitterRef" @mousedown="handleSplitterMouseDown"></div>
      <div class="gantt-chart-right" ref="rightPanelRef">
        <TimelineCanvas
          :tasks="flattenedTasks"
          :item-height="itemHeight"
          :scroll-top="sharedScrollTop"
          :scroll-left="sharedScrollLeft"
          :timeline-start="timelineStart"
          :timeline-end="timelineEnd"
          :time-scale-config="timeScaleConfig"
          @scroll="handleRightScroll"
          @task-drag-start="handleTaskDragStart"
          @task-drag-end="handleTaskDragEnd"
          @task-resize-end="handleTaskResizeEnd"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue'
import TaskTable from './TaskTable.vue'
import TimelineCanvas from './TimelineCanvas.vue'
import type { GanttTask, TimeScaleConfig } from '../types/gantt'

const props = defineProps<{
  tasks: GanttTask[]
  itemHeight?: number
}>()

const emit = defineEmits<{
  (e: 'taskChange', task: GanttTask): void
  (e: 'taskDragStart', task: GanttTask): void
  (e: 'taskDragEnd', task: GanttTask, startDate: Date, endDate: Date): void
  (e: 'taskResizeEnd', task: GanttTask, startDate: Date, endDate: Date): void
}>()

const containerRef = ref<HTMLElement | null>(null)
const contentRef = ref<HTMLElement | null>(null)
const leftPanelRef = ref<HTMLElement | null>(null)
const splitterRef = ref<HTMLElement | null>(null)
const rightPanelRef = ref<HTMLElement | null>(null)

const sharedScrollTop = ref(0)
const sharedScrollLeft = ref(0)
const itemHeight = computed(() => props.itemHeight || 40)

const selectedUnit = ref<'day' | 'week' | 'month'>('day')

const timeScaleConfig = computed<TimeScaleConfig>(() => ({
  unit: selectedUnit.value,
  step: 1,
  widthPerUnit: widthPerUnit.value
}))

const widthPerUnit = ref(40)

const flattenTasks = (tasks: GanttTask[], level = 0): GanttTask[] => {
  const result: GanttTask[] = []
  for (const task of tasks) {
    result.push({ ...task, _level: level })
    if (task.children && task.children.length > 0) {
      result.push(...flattenTasks(task.children, level + 1))
    }
  }
  return result
}

const flattenedTasks = computed(() => flattenTasks(props.tasks))

const calculateTimelineRange = () => {
  if (flattenedTasks.value.length === 0) {
    const now = new Date()
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: new Date(now.getFullYear(), now.getMonth() + 2, 0)
    }
  }

  const startDates = flattenedTasks.value.map(t => new Date(t.startDate).getTime())
  const endDates = flattenedTasks.value.map(t => new Date(t.endDate).getTime())

  const minStart = new Date(Math.min(...startDates))
  const maxEnd = new Date(Math.max(...endDates))

  minStart.setDate(minStart.getDate() - 7)
  maxEnd.setDate(maxEnd.getDate() + 7)

  return { start: minStart, end: maxEnd }
}

const timelineRange = ref(calculateTimelineRange())
const timelineStart = computed(() => timelineRange.value.start)
const timelineEnd = computed(() => timelineRange.value.end)

watch(() => props.tasks, () => {
  timelineRange.value = calculateTimelineRange()
}, { deep: true })

const handleLeftScroll = (scrollTop: number) => {
  sharedScrollTop.value = scrollTop
}

const handleRightScroll = (scrollTop: number, scrollLeft: number) => {
  sharedScrollTop.value = scrollTop
  sharedScrollLeft.value = scrollLeft
}

const handleTaskDragStart = (task: GanttTask) => {
  emit('taskDragStart', task)
}

const handleTaskDragEnd = (task: GanttTask, startDate: Date, endDate: Date) => {
  task.startDate = startDate
  task.endDate = endDate
  emit('taskDragEnd', task, startDate, endDate)
  emit('taskChange', task)
}

const handleTaskResizeEnd = (task: GanttTask, startDate: Date, endDate: Date) => {
  task.startDate = startDate
  task.endDate = endDate
  emit('taskResizeEnd', task, startDate, endDate)
  emit('taskChange', task)
}

const zoomIn = () => {
  widthPerUnit.value = Math.min(120, widthPerUnit.value + 20)
}

const zoomOut = () => {
  widthPerUnit.value = Math.max(20, widthPerUnit.value - 20)
}

const resetView = () => {
  sharedScrollTop.value = 0
  sharedScrollLeft.value = 0
  widthPerUnit.value = 40
  selectedUnit.value = 'day'
}

let splitterInfo: {
  startX: number
  leftWidth: number
} | null = null

const handleSplitterMouseDown = (event: MouseEvent) => {
  event.preventDefault()
  splitterInfo = {
    startX: event.clientX,
    leftWidth: leftPanelRef.value?.clientWidth || 400
  }
  document.addEventListener('mousemove', handleSplitterMouseMove)
  document.addEventListener('mouseup', handleSplitterMouseUp)
}

const handleSplitterMouseMove = (event: MouseEvent) => {
  if (!splitterInfo || !leftPanelRef.value) return
  const deltaX = event.clientX - splitterInfo.startX
  const newWidth = Math.max(200, Math.min(800, splitterInfo.leftWidth + deltaX))
  leftPanelRef.value.style.width = `${newWidth}px`
}

const handleSplitterMouseUp = () => {
  splitterInfo = null
  document.removeEventListener('mousemove', handleSplitterMouseMove)
  document.removeEventListener('mouseup', handleSplitterMouseUp)
}

onMounted(() => {
  timelineRange.value = calculateTimelineRange()
})
</script>

<style scoped>
.gantt-chart-container {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}

.gantt-chart-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 16px;
  background: #fafafa;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  gap: 8px;
}

.toolbar-center {
  display: flex;
  align-items: center;
  gap: 8px;
}

.toolbar-label {
  font-size: 13px;
  color: #666;
}

.toolbar-btn {
  padding: 4px 12px;
  font-size: 13px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  transition: all 0.3s;
}

.toolbar-btn:hover:not(:disabled) {
  color: #1890ff;
  border-color: #1890ff;
}

.toolbar-btn:disabled {
  color: #ccc;
  border-color: #e0e0e0;
  cursor: not-allowed;
}

.toolbar-select {
  padding: 4px 8px;
  font-size: 13px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  background: #fff;
  cursor: pointer;
  outline: none;
}

.toolbar-select:focus {
  border-color: #1890ff;
}

.gantt-chart-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.gantt-chart-left {
  width: 400px;
  flex-shrink: 0;
  overflow: hidden;
}

.gantt-chart-splitter {
  width: 4px;
  background: #f0f0f0;
  cursor: ew-resize;
  flex-shrink: 0;
  transition: background 0.2s;
}

.gantt-chart-splitter:hover {
  background: #1890ff;
}

.gantt-chart-right {
  flex: 1;
  overflow: hidden;
  min-width: 0;
}
</style>
