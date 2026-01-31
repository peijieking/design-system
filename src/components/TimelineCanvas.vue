<template>
  <div class="timeline-canvas-wrapper" ref="wrapperRef">
    <div class="timeline-header" ref="headerRef">
      <div
        class="timeline-header-content"
        :style="{ width: timelineWidth + 'px' }"
      >
        <div
          v-for="(unit, index) in visibleTimeUnits"
          :key="index"
          class="time-unit"
          :style="{
            left: unit.position + 'px',
            width: unit.width + 'px'
          }"
        >
          {{ unit.label }}
        </div>
      </div>
    </div>
    <div
      class="timeline-body"
      ref="bodyRef"
      @scroll="handleScroll"
    >
      <div
        class="timeline-grid"
        :style="{ width: timelineWidth + 'px', height: totalHeight + 'px' }"
      >
        <div
          v-for="(unit, index) in allTimeUnits"
          :key="'grid-' + index"
          class="grid-line"
          :style="{ left: unit.position + 'px' }"
        ></div>
      </div>
      <div
        class="timeline-content"
        :style="{
          width: timelineWidth + 'px',
          transform: `translateY(${offsetY}px)`
        }"
      >
        <div
          v-for="task in visibleItems"
          :key="task.id"
          class="task-bar-wrapper"
          :style="{ height: itemHeight + 'px' }"
        >
          <div
            class="task-bar"
            :class="{ 'task-bar-dragging': dragState.isDragging && dragState.taskId === task.id }"
            :style="{
              left: getTaskLeft(task) + 'px',
              width: getTaskWidth(task) + 'px',
              background: getTaskColor(task)
            }"
            @mousedown="handleMouseDown($event, task)"
          >
            <div class="task-bar-progress" :style="{ width: (task.progress || 0) * 100 + '%' }"></div>
            <span class="task-bar-label">{{ Math.round((task.progress || 0) * 100) }}%</span>
            <div class="task-bar-handle task-bar-handle-left" @mousedown.stop="handleHandleMouseDown($event, task, 'left')"></div>
            <div class="task-bar-handle task-bar-handle-right" @mousedown.stop="handleHandleMouseDown($event, task, 'right')"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">import { ref, computed, onMounted, watch } from 'vue';
import type { GanttTask, TimeScaleUnit } from '../types/gantt';
import type { DragState } from '../types/gantt';
const props = defineProps<{
 tasks: GanttTask[];
 itemHeight: number;
 scrollTop: number;
 scrollLeft: number;
 timelineStart: Date;
 timelineEnd: Date;
 timeScaleConfig: {
 unit: 'day' | 'week' | 'month';
 step: number;
 widthPerUnit: number;
 };
}>();
const emit = defineEmits<{
 (e: 'scroll', scrollTop: number, scrollLeft: number): void;
 (e: 'taskDragStart', task: GanttTask): void;
 (e: 'taskDragEnd', task: GanttTask, newStartDate: Date, newEndDate: Date): void;
 (e: 'taskResizeEnd', task: GanttTask, newStartDate: Date, newEndDate: Date, handle: 'left' | 'right'): void;
}>();
const wrapperRef = ref<HTMLElement | null>(null);
const headerRef = ref<HTMLElement | null>(null);
const bodyRef = ref<HTMLElement | null>(null);
const containerHeight = ref(0);
const localScrollTop = ref(0);
const localScrollLeft = ref(0);
const bufferSize = 5;

const taskColors = [
  'linear-gradient(180deg, #1890ff 0%, #096dd9 100%)',
  'linear-gradient(180deg, #52c41a 0%, #389e0d 100%)',
  'linear-gradient(180deg, #fa8c16 0%, #d46b08 100%)',
  'linear-gradient(180deg, #eb2f96 0%, #c41d7f 100%)',
  'linear-gradient(180deg, #722ed1 0%, #531dab 100%)',
  'linear-gradient(180deg, #13c2c2 0%, #08979c 100%)',
  'linear-gradient(180deg, #faad14 0%, #d48806 100%)',
  'linear-gradient(180deg, #f5222d 0%, #cf1322 100%)',
  'linear-gradient(180deg, #2f54eb 0%, #1d39c4 100%)',
  'linear-gradient(180deg, #a0d911 0%, #7cb305 100%)'
];

const getTaskColor = (task: GanttTask): string => {
  const index = props.tasks.findIndex(t => t.id === task.id);
  return taskColors[index % taskColors.length];
};
const dragState = ref<DragState>({
 isDragging: false,
 taskId: null,
 startX: 0,
 currentX: 0,
 snapThreshold: props.timeScaleConfig.widthPerUnit / 2
});
let dragInfo: {
 task: GanttTask;
 originalStart: Date;
 originalEnd: Date;
 startMouseX: number;
 handle: 'move' | 'left' | 'right';
} | null = null;
const getMillisecondsPerUnit = (unit: string): number => {
 const day = 24 * 60 * 60 * 1000;
 switch (unit) {
 case 'day': return day;
 case 'week': return day * 7;
 case 'month': return day * 30;
 default: return day;
 }
};
const calculatePosition = (date: Date): number => {
 const msPerUnit = getMillisecondsPerUnit(props.timeScaleConfig.unit);
 const diffMs = date.getTime() - props.timelineStart.getTime();
 const units = diffMs / msPerUnit;
 return Math.round(units * props.timeScaleConfig.widthPerUnit * props.timeScaleConfig.step);
};
const calculateWidth = (startDate: Date, endDate: Date): number => {
 const msPerUnit = getMillisecondsPerUnit(props.timeScaleConfig.unit);
 const diffMs = endDate.getTime() - startDate.getTime();
 const units = diffMs / msPerUnit;
 return Math.max(10, Math.round(units * props.timeScaleConfig.widthPerUnit * props.timeScaleConfig.step));
};
const calculateDateFromPosition = (position: number): Date => {
 const msPerUnit = getMillisecondsPerUnit(props.timeScaleConfig.unit);
 const units = position / (props.timeScaleConfig.widthPerUnit * props.timeScaleConfig.step);
 const ms = units * msPerUnit;
 return new Date(props.timelineStart.getTime() + ms);
};
const snapToGrid = (position: number): number => {
 const gridSize = props.timeScaleConfig.widthPerUnit * props.timeScaleConfig.step;
 return Math.round(position / gridSize) * gridSize;
};
const timelineWidth = computed(() => {
 return calculatePosition(props.timelineEnd);
});
const allTimeUnits = computed((): (TimeScaleUnit & {
 position: number;
 width: number;
})[] => {
 const units: (TimeScaleUnit & {
 position: number;
 width: number;
 })[] = [];
 const msPerUnit = getMillisecondsPerUnit(props.timeScaleConfig.unit);
 let current = new Date(props.timelineStart);
 while (current <= props.timelineEnd) {
 const position = calculatePosition(current);
 const width = props.timeScaleConfig.widthPerUnit * props.timeScaleConfig.step;
 units.push({
 unit: props.timeScaleConfig.unit,
 value: props.timeScaleConfig.step,
 label: formatDateLabel(current, props.timeScaleConfig.unit),
 date: new Date(current),
 position,
 width
 });
 current.setTime(current.getTime() + msPerUnit * props.timeScaleConfig.step);
 }
 return units;
});
const visibleTimeUnits = computed(() => {
 const viewStart = localScrollLeft.value;
 const viewEnd = localScrollLeft.value + (bodyRef.value?.clientWidth || 800);
 const buffer = 200;
 return allTimeUnits.value.filter(unit => {
 return unit.position + unit.width > viewStart - buffer && unit.position < viewEnd + buffer;
 });
});
const formatDateLabel = (date: Date, unit: string): string => {
 switch (unit) {
 case 'day':
 return `${date.getMonth() + 1}/${date.getDate()}`;
 case 'week':
 return `W${getWeekNumber(date)}`;
 case 'month':
 return `${date.getFullYear()}/${date.getMonth() + 1}`;
 default:
 return date.toLocaleDateString();
 }
};
const getWeekNumber = (date: Date): number => {
 const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
 const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
 return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
};
const totalHeight = computed(() => props.tasks.length * props.itemHeight);
const visibleCount = computed(() => {
 return Math.ceil(containerHeight.value / props.itemHeight);
});
const startIndex = computed(() => {
 const index = Math.floor(localScrollTop.value / props.itemHeight);
 return Math.max(0, index - bufferSize);
});
const endIndex = computed(() => {
 const index = Math.ceil((localScrollTop.value + containerHeight.value) / props.itemHeight);
 return Math.min(props.tasks.length, index + bufferSize);
});
const visibleItems = computed(() => {
 return props.tasks.slice(startIndex.value, endIndex.value);
});
const offsetY = computed(() => startIndex.value * props.itemHeight);
const getTaskLeft = (task: GanttTask): number => {
 return calculatePosition(task.startDate);
};
const getTaskWidth = (task: GanttTask): number => {
 return calculateWidth(task.startDate, task.endDate);
};
const handleScroll = (event: Event) => {
 const target = event.target as HTMLElement;
 localScrollTop.value = target.scrollTop;
 localScrollLeft.value = target.scrollLeft;
 if (headerRef.value) {
 headerRef.value.scrollLeft = target.scrollLeft;
 }
 emit('scroll', target.scrollTop, target.scrollLeft);
};
const handleMouseDown = (event: MouseEvent, task: GanttTask) => {
 event.preventDefault();
 dragInfo = {
 task,
 originalStart: new Date(task.startDate),
 originalEnd: new Date(task.endDate),
 startMouseX: event.clientX,
 handle: 'move'
 };
 dragState.value = {
 isDragging: true,
 taskId: task.id,
 startX: event.clientX,
 currentX: event.clientX,
 snapThreshold: props.timeScaleConfig.widthPerUnit / 2
 };
 emit('taskDragStart', task);
 document.addEventListener('mousemove', handleMouseMove);
 document.addEventListener('mouseup', handleMouseUp);
};
const handleHandleMouseDown = (event: MouseEvent, task: GanttTask, handle: 'left' | 'right') => {
 event.preventDefault();
 dragInfo = {
 task,
 originalStart: new Date(task.startDate),
 originalEnd: new Date(task.endDate),
 startMouseX: event.clientX,
 handle
 };
 dragState.value = {
 isDragging: true,
 taskId: task.id,
 startX: event.clientX,
 currentX: event.clientX,
 snapThreshold: props.timeScaleConfig.widthPerUnit / 2
 };
 document.addEventListener('mousemove', handleMouseMove);
 document.addEventListener('mouseup', handleMouseUp);
};
const handleMouseMove = (event: MouseEvent) => {
 if (!dragInfo)
 return;
 const deltaX = event.clientX - dragInfo.startMouseX;
 const snappedDeltaX = snapToGrid(deltaX);
 if (dragInfo.handle === 'move') {
 const newStart = new Date(dragInfo.originalStart.getTime() + positionToMilliseconds(snappedDeltaX));
 const newEnd = new Date(dragInfo.originalEnd.getTime() + positionToMilliseconds(snappedDeltaX));
 dragInfo.task.startDate = newStart;
 dragInfo.task.endDate = newEnd;
 }
 else if (dragInfo.handle === 'left') {
 const newStart = new Date(dragInfo.originalStart.getTime() + positionToMilliseconds(snappedDeltaX));
 if (newStart < dragInfo.originalEnd) {
 dragInfo.task.startDate = newStart;
 }
 }
 else if (dragInfo.handle === 'right') {
 const newEnd = new Date(dragInfo.originalEnd.getTime() + positionToMilliseconds(snappedDeltaX));
 if (newEnd > dragInfo.originalStart) {
 dragInfo.task.endDate = newEnd;
 }
 }
 dragState.value.currentX = event.clientX;
};
const handleMouseUp = () => {
 if (dragInfo) {
 if (dragInfo.handle === 'move') {
 emit('taskDragEnd', dragInfo.task, new Date(dragInfo.task.startDate), new Date(dragInfo.task.endDate));
 }
 else {
 emit('taskResizeEnd', dragInfo.task, new Date(dragInfo.task.startDate), new Date(dragInfo.task.endDate), dragInfo.handle);
 }
 }
 dragInfo = null;
 dragState.value = {
 isDragging: false,
 taskId: null,
 startX: 0,
 currentX: 0,
 snapThreshold: props.timeScaleConfig.widthPerUnit / 2
 };
 document.removeEventListener('mousemove', handleMouseMove);
 document.removeEventListener('mouseup', handleMouseUp);
};
const positionToMilliseconds = (position: number): number => {
 const msPerUnit = getMillisecondsPerUnit(props.timeScaleConfig.unit);
 const units = position / (props.timeScaleConfig.widthPerUnit * props.timeScaleConfig.step);
 return units * msPerUnit;
};
const updateContainerHeight = () => {
 if (bodyRef.value) {
 containerHeight.value = bodyRef.value.clientHeight;
 }
};
onMounted(() => {
 updateContainerHeight();
 window.addEventListener('resize', updateContainerHeight);
});
watch(() => props.scrollTop, (newTop) => {
 if (bodyRef.value && Math.abs(bodyRef.value.scrollTop - newTop) > 1) {
 bodyRef.value.scrollTop = newTop;
 }
 localScrollTop.value = newTop;
});
watch(() => props.scrollLeft, (newLeft) => {
 if (bodyRef.value && Math.abs(bodyRef.value.scrollLeft - newLeft) > 1) {
 bodyRef.value.scrollLeft = newLeft;
 }
 localScrollLeft.value = newLeft;
});
</script>

<style scoped>
.timeline-canvas-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  background: #fff;
}

.timeline-header {
  height: 40px;
  background: #f5f5f5;
  border-bottom: 1px solid #e0e0e0;
  overflow: hidden;
  flex-shrink: 0;
}

.timeline-header-content {
  position: relative;
  height: 100%;
}

.time-unit {
  position: absolute;
  top: 0;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #666;
  border-right: 1px solid #e0e0e0;
  white-space: nowrap;
}

.timeline-body {
  flex: 1;
  overflow: auto;
  position: relative;
}

.timeline-body::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.timeline-body::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.timeline-body::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.timeline-body::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.timeline-grid {
  position: absolute;
  left: 0;
  top: 0;
  pointer-events: none;
}

.grid-line {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: #f0f0f0;
}

.timeline-content {
  position: relative;
}

.task-bar-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.task-bar {
  position: absolute;
  height: 28px;
  border-radius: 4px;
  cursor: move;
  display: flex;
  align-items: center;
  padding: 0 4px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  transition: box-shadow 0.2s;
  user-select: none;
}

.task-bar:hover {
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
}

.task-bar-dragging {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  opacity: 0.9;
}

.task-bar-progress {
  position: absolute;
  left: 0;
  top: 0;
  height: 100%;
  background: rgba(255, 255, 255, 0.3);
  border-radius: 4px 0 0 4px;
}

.task-bar-label {
  position: relative;
  z-index: 1;
  color: #fff;
  font-size: 12px;
  font-weight: 500;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
  text-align: center;
}

.task-bar-handle {
  position: absolute;
  top: 0;
  width: 8px;
  height: 100%;
  cursor: ew-resize;
  opacity: 0;
  transition: opacity 0.2s;
}

.task-bar:hover .task-bar-handle {
  opacity: 1;
}

.task-bar-handle-left {
  left: 0;
  border-radius: 4px 0 0 4px;
}

.task-bar-handle-left:hover {
  background: rgba(255, 255, 255, 0.3);
}

.task-bar-handle-right {
  right: 0;
  border-radius: 0 4px 4px 0;
}

.task-bar-handle-right:hover {
  background: rgba(255, 255, 255, 0.3);
}
</style>
