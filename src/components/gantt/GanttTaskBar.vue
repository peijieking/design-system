<template>
  <div 
    class="gantt-task-bar"
    :class="{ 'is-dragging': dragState.isDragging }"
    :style="taskBarStyle"
    @mousedown="handleMouseDown"
  >
    <!-- 任务条主体 -->
    <div 
      class="task-bar-body"
      :style="{ backgroundColor: task.color || defaultColor }"
    >
      <!-- 进度条 -->
      <div 
        class="task-progress"
        :style="{ width: (task.progress || 0) + '%' }"
      ></div>
      
      <!-- 任务名称 -->
      <div class="task-name">{{ task.name }}</div>
    </div>
    
    <!-- 左侧调整手柄 -->
    <div 
      class="resize-handle resize-handle-left"
      @mousedown.stop="handleResizeStart"
    ></div>
    
    <!-- 右侧调整手柄 -->
    <div 
      class="resize-handle resize-handle-right"
      @mousedown.stop="handleResizeEnd"
    ></div>
    
    <!-- 拖拽时的辅助线 -->
    <div 
      v-if="dragState.isDragging"
      class="drag-helper"
      :style="dragHelperStyle"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import type { GanttTask, GanttTimeScale, DragState } from './types';
import { useTimeScale } from './useTimeScale';

// Props定义
interface Props {
  task: GanttTask;
  timeScale: GanttTimeScale;
  rowIndex: number;
  rowHeight: number;
  gridUnit?: 'year' | 'month' | 'week' | 'day' | 'hour';
}

const props = withDefaults(defineProps<Props>(), {
  gridUnit: 'day'
});

// Emits定义
const emit = defineEmits<{
  (e: 'update-task', task: GanttTask): void;
}>();

// 使用时间轴Hook
const timeScaleOptions = {
  startDate: props.timeScale.start,
  endDate: props.timeScale.end,
  width: props.timeScale.pixelWidth,
  snapToGrid: true,
  gridUnit: props.gridUnit
};

const { snapToPosition } = useTimeScale(timeScaleOptions);

// 默认颜色
const defaultColor = '#3b82f6';

// 拖拽状态
const dragState = ref<DragState>({
  isDragging: false,
  taskId: null,
  dragType: null,
  initialX: 0,
  initialStartDate: null,
  initialEndDate: null
});

// 计算任务条位置和宽度
const taskPosition = computed(() => {
  const startMs = props.task.startDate.getTime();
  const endMs = props.task.endDate.getTime();
  const scaleStartMs = props.timeScale.start.getTime();
  
  const left = ((startMs - scaleStartMs) / (props.timeScale.end.getTime() - scaleStartMs)) * props.timeScale.pixelWidth;
  const width = ((endMs - startMs) / (props.timeScale.end.getTime() - scaleStartMs)) * props.timeScale.pixelWidth;
  
  return { left, width };
});

// 任务条样式
const taskBarStyle = computed(() => {
  const { left, width } = taskPosition.value;
  return {
    left: `${left}px`,
    width: `${width}px`,
    top: '5px',
    height: `${props.rowHeight - 10}px`
  };
});

// 拖拽辅助线样式
const dragHelperStyle = computed(() => {
  if (!dragState.value.isDragging) return {};
  
  const currentX = dragState.value.initialX;
  return {
    left: `${currentX}px`
  };
});

// 处理鼠标按下事件
const handleMouseDown = (event: MouseEvent) => {
  event.preventDefault();
  startDrag(event, 'move');
};

// 处理左侧调整
const handleResizeStart = (event: MouseEvent) => {
  event.preventDefault();
  startDrag(event, 'resize-start');
};

// 处理右侧调整
const handleResizeEnd = (event: MouseEvent) => {
  event.preventDefault();
  startDrag(event, 'resize-end');
};

// 开始拖拽
const startDrag = (event: MouseEvent, dragType: 'move' | 'resize-start' | 'resize-end') => {
  dragState.value = {
    isDragging: true,
    taskId: props.task.id,
    dragType,
    initialX: event.clientX,
    initialStartDate: new Date(props.task.startDate),
    initialEndDate: new Date(props.task.endDate)
  };
  
  document.addEventListener('mousemove', handleMouseMove);
  document.addEventListener('mouseup', handleMouseUp);
  
  // 添加全局样式以禁用文本选择
  document.body.style.userSelect = 'none';
  document.body.style.cursor = dragType === 'move' ? 'move' : 'ew-resize';
};

// 处理鼠标移动
const handleMouseMove = (event: MouseEvent) => {
  if (!dragState.value.isDragging) return;
  
  const deltaX = event.clientX - dragState.value.initialX;
  const timeDelta = (deltaX / props.timeScale.pixelWidth) * (props.timeScale.end.getTime() - props.timeScale.start.getTime());
  
  let updatedTask = { ...props.task };
  
  switch (dragState.value.dragType) {
    case 'move':
      // 移动整个任务条
      updatedTask.startDate = snapToPosition(new Date(dragState.value.initialStartDate!.getTime() + timeDelta));
      updatedTask.endDate = snapToPosition(new Date(dragState.value.initialEndDate!.getTime() + timeDelta));
      break;
      
    case 'resize-start':
      // 调整开始时间
      const newStartDate = snapToPosition(new Date(dragState.value.initialStartDate!.getTime() + timeDelta));
      // 确保开始时间不晚于结束时间
      if (newStartDate < props.task.endDate) {
        updatedTask.startDate = newStartDate;
      }
      break;
      
    case 'resize-end':
      // 调整结束时间
      const newEndDate = snapToPosition(new Date(dragState.value.initialEndDate!.getTime() + timeDelta));
      // 确保结束时间不早于开始时间
      if (newEndDate > props.task.startDate) {
        updatedTask.endDate = newEndDate;
      }
      break;
  }
  
  // 更新拖拽状态中的X位置（用于辅助线）
  dragState.value.initialX = event.clientX;
  
  // 发出更新事件
  emit('update-task', updatedTask);
};

// 处理鼠标释放
const handleMouseUp = () => {
  if (!dragState.value.isDragging) return;
  
  // 清理事件监听器
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('mouseup', handleMouseUp);
  
  // 恢复全局样式
  document.body.style.userSelect = '';
  document.body.style.cursor = '';
  
  // 重置拖拽状态
  dragState.value = {
    isDragging: false,
    taskId: null,
    dragType: null,
    initialX: 0,
    initialStartDate: null,
    initialEndDate: null
  };
};

// 清理事件监听器
onUnmounted(() => {
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('mouseup', handleMouseUp);
});
</script>

<style scoped>
.gantt-task-bar {
  position: absolute;
  border-radius: var(--radius-sm);
  cursor: move;
  z-index: 2;
  transition: box-shadow 0.2s ease;
}

.gantt-task-bar:hover {
  z-index: 3;
}

.gantt-task-bar.is-dragging {
  z-index: 10;
  opacity: 0.8;
}

.task-bar-body {
  position: relative;
  width: 100%;
  height: 100%;
  border-radius: var(--radius-sm);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
}

.task-bar-body:hover {
  box-shadow: var(--shadow-md);
}

.task-progress {
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  background: rgba(255, 255, 255, 0.3);
  transition: width 0.2s ease;
}

.task-name {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-size: var(--text-sm);
  font-weight: 500;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 90%;
}

.resize-handle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 8px;
  cursor: ew-resize;
  z-index: 4;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.gantt-task-bar:hover .resize-handle {
  opacity: 1;
}

.resize-handle-left {
  left: 0;
  border-radius: var(--radius-sm) 0 0 var(--radius-sm);
}

.resize-handle-right {
  right: 0;
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
}

.resize-handle:hover {
  background: rgba(255, 255, 255, 0.3);
}

.drag-helper {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 1px;
  background: var(--primary);
  z-index: 11;
  pointer-events: none;
}

.drag-helper::before {
  content: '';
  position: absolute;
  top: -5px;
  left: -4px;
  width: 9px;
  height: 9px;
  background: var(--primary);
  border-radius: 50%;
}

.drag-helper::after {
  content: '';
  position: absolute;
  bottom: -5px;
  left: -4px;
  width: 9px;
  height: 9px;
  background: var(--primary);
  border-radius: 50%;
}
</style>