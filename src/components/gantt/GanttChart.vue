<template>
  <div class="gantt-chart" ref="ganttContainer">
    <!-- 控制栏 -->
    <div class="gantt-controls">
      <div class="control-group">
        <label>时间刻度：</label>
        <select v-model="currentGridUnit" @change="updateGridUnit">
          <option value="year">按年</option>
          <option value="month">按月</option>
          <option value="week">按周</option>
          <option value="day">按日</option>
          <option value="hour">按小时</option>
        </select>
      </div>
      <div class="control-group">
        <button class="btn btn-primary btn-sm" @click="resetView">重置视图</button>
      </div>
    </div>
    
    <!-- 头部区域 -->
    <div class="gantt-header">
      <!-- 左侧任务表头 -->
      <div class="task-table-header" :style="{ width: tableWidth + 'px' }">
        <div class="header-cell">任务名称</div>
        <div class="header-cell">负责人</div>
        <div class="header-cell">进度</div>
      </div>
      
      <!-- 右侧时间轴头部 -->
      <div class="timeline-header" ref="timelineHeader">
        <div class="timeline-container" :style="{ width: timelineWidth + 'px' }">
          <!-- 时间刻度 -->
          <div class="time-scale" ref="timeScale">
            <div 
              v-for="gridLine in gridLines" 
              :key="gridLine.date.getTime()"
              class="grid-line"
              :class="gridLine.type"
              :style="{ left: gridLine.position + 'px' }"
            >
              <div class="grid-label" v-if="gridLine.type === 'major'">
                {{ formatGridLabel(gridLine.date) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- 主体区域 -->
    <div class="gantt-body" ref="ganttBody">
      <!-- 左侧任务表格 -->
      <div 
        class="task-table" 
        :style="{ width: tableWidth + 'px' }"
        ref="taskTable"
      >
        <div 
          v-for="(task, index) in visibleTasks" 
          :key="task.id"
          class="task-row"
          :style="{ height: rowHeight + 'px' }"
        >
          <div class="task-cell">{{ task.name }}</div>
          <div class="task-cell">{{ task.assignee || '-' }}</div>
          <div class="task-cell">
            <div class="progress-container">
              <div class="progress-bar">
                <div 
                  class="progress-fill" 
                  :style="{ width: (task.progress || 0) + '%' }"
                ></div>
              </div>
              <span class="progress-text">{{ task.progress || 0 }}%</span>
            </div>
          </div>
        </div>
      </div>
      
      <!-- 右侧时间轴画布 -->
      <div 
        class="timeline-canvas" 
        ref="timelineCanvas"
      >
        <div 
          class="timeline-container" 
          :style="{ 
            width: timelineWidth + 'px',
            height: totalHeight + 'px'
          }"
        >
          <!-- 网格背景 -->
          <div class="grid-background" ref="gridBackground">
            <div 
              v-for="gridLine in gridLines" 
              :key="'bg-' + gridLine.date.getTime()"
              class="grid-line-bg"
              :class="gridLine.type"
              :style="{ left: gridLine.position + 'px' }"
            ></div>
          </div>
          
          <!-- 任务条容器 -->
          <div class="tasks-container">
            <GanttTaskBar
              v-for="(task, index) in visibleTasks"
              :key="task.id"
              :task="task"
              :time-scale="timeScaleData"
              :row-index="index"
              :row-height="rowHeight"
              :grid-unit="currentGridUnit"
              :style="{ top: index * rowHeight + 'px' }"
              @update-task="handleTaskUpdate"
            />
          </div>
          
          <!-- 今日标记线 -->
          <div 
            class="today-marker" 
            :style="{ left: todayPosition + 'px' }"
          ></div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, nextTick, watch } from 'vue';
import { useTimeScale } from './useTimeScale';
import GanttTaskBar from './GanttTaskBar.vue';
import type { GanttTask } from './types';

// Props定义
interface Props {
  tasks: GanttTask[];
  startDate?: Date;
  endDate?: Date;
  rowHeight?: number;
  tableWidth?: number;
  timelineWidth?: number;
  visibleRows?: number;
  gridUnit?: 'year' | 'month' | 'week' | 'day' | 'hour';
}

const props = withDefaults(defineProps<Props>(), {
  rowHeight: 40,
  tableWidth: 300,
  timelineWidth: 2000,
  visibleRows: 20,
  gridUnit: 'day'
});

// 组件引用
const ganttContainer = ref<HTMLElement>();
const ganttBody = ref<HTMLElement>();
const taskTable = ref<HTMLElement>();
const timelineCanvas = ref<HTMLElement>();
const timelineHeader = ref<HTMLElement>();
const timeScale = ref<HTMLElement>();
const gridBackground = ref<HTMLElement>();

// 当前时间刻度单位
const currentGridUnit = ref(props.gridUnit);

// 初始任务数据（用于重置）
const initialTasks = ref([...props.tasks]);

// 时间轴配置
const timeScaleOptions = ref({
  startDate: props.startDate || new Date(),
  endDate: props.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 默认30天
  width: props.timelineWidth,
  snapToGrid: true,
  gridUnit: currentGridUnit.value,
  minGridWidth: 20
});

// 使用时间轴Hook
const {
  dateToPosition,
  generateGridLines,
  positionToDate,
  updateTimeScale,
  getTimeScale
} = useTimeScale(timeScaleOptions.value);

// 获取时间轴对象
const timeScaleData = ref(getTimeScale());

// 计算总高度
const totalHeight = computed(() => props.tasks.length * props.rowHeight);

// 可见任务起始索引
const visibleStartIndex = ref(0);

// 计算可见任务
const visibleTasks = computed(() => {
  const startIndex = visibleStartIndex.value;
  const endIndex = Math.min(
    startIndex + props.visibleRows + 5, // 多渲染几项作为缓冲
    props.tasks.length
  );
  return props.tasks.slice(startIndex, endIndex);
});

// 计算今日位置
const todayPosition = computed(() => {
  return dateToPosition(new Date());
});

// 网格线数据
const gridLines = ref(generateGridLines(props.timelineWidth, 0));

// 格式化网格标签
const formatGridLabel = (date: Date): string => {
  const options = timeScaleOptions.value;
  switch (options.gridUnit) {
    case 'hour':
      return date.toLocaleDateString() + ' ' + date.getHours() + ':00';
    case 'day':
      return date.toLocaleDateString();
    case 'week':
      return 'Week ' + Math.ceil((date.getDate() - date.getDay() + 1) / 7);
    case 'month':
      return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short' });
    case 'year':
      return date.getFullYear().toString();
    default:
      return date.toLocaleDateString();
  }
};

// 更新网格单位
const updateGridUnit = () => {
  // 更新时间轴配置
  timeScaleOptions.value.gridUnit = currentGridUnit.value;
  
  // 更新时间轴
  updateTimeScale(timeScaleOptions.value);
  
  // 获取更新后的时间轴对象
  timeScaleData.value = getTimeScale();
  
  // 重新生成网格线
  gridLines.value = generateGridLines(props.timelineWidth, timelineCanvas.value?.scrollLeft || 0);
  
  // 强制更新视图
  nextTick(() => {
    if (timelineCanvas.value) {
      // 重新计算滚动位置
      const scrollLeft = timelineCanvas.value.scrollLeft;
      gridLines.value = generateGridLines(props.timelineWidth, scrollLeft);
    }
  });
};

// 处理任务更新
const handleTaskUpdate = (updatedTask: GanttTask) => {
  emit('update-task', updatedTask);
};

// 滚动处理函数
let scrollTimeout: number | null = null;
const handleTimelineScroll = () => {
  if (!timelineCanvas.value) return;
  
  // 更新网格线
  gridLines.value = generateGridLines(props.timelineWidth, timelineCanvas.value.scrollLeft);
  
  // 更新可见任务起始索引
  const scrollTop = timelineCanvas.value.scrollTop;
  const newStartIndex = Math.floor(scrollTop / props.rowHeight);
  
  if (newStartIndex !== visibleStartIndex.value) {
    visibleStartIndex.value = Math.max(0, newStartIndex);
  }
  
  // 同步左侧任务表格的滚动位置
  if (taskTable.value) {
    taskTable.value.scrollTop = scrollTop;
  }
};

// 事件定义
const emit = defineEmits<{
  (e: 'update-task', task: GanttTask): void;
  (e: 'reset-tasks', tasks: GanttTask[]): void;
}>();

// 重置视图
const resetView = () => {
  // 触发重置事件
  emit('reset-tasks', initialTasks.value);
  
  // 重置滚动位置
  if (timelineCanvas.value) {
    // 滚动到今天的位置
    const todayPos = todayPosition.value;
    const containerWidth = timelineCanvas.value.clientWidth;
    const initialScrollLeft = Math.max(0, todayPos - containerWidth / 2);
    timelineCanvas.value.scrollLeft = initialScrollLeft;
    timelineCanvas.value.scrollTop = 0;
  }
};

// 初始化
onMounted(() => {
  // 设置初始滚动位置
  if (timelineCanvas.value) {
    // 滚动到今天的位置
    const todayPos = todayPosition.value;
    const containerWidth = timelineCanvas.value.clientWidth;
    const initialScrollLeft = Math.max(0, todayPos - containerWidth / 2);
    timelineCanvas.value.scrollLeft = initialScrollLeft;
    
    // 添加滚动事件监听
    timelineCanvas.value.addEventListener('scroll', handleTimelineScroll, { passive: true });
  }
  
  // 监听props变化
  watch([() => props.startDate, () => props.endDate, () => props.timelineWidth], () => {
    timeScaleOptions.value = {
      startDate: props.startDate || new Date(),
      endDate: props.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      width: props.timelineWidth,
      snapToGrid: true,
      gridUnit: currentGridUnit.value,
      minGridWidth: 20
    };
    updateTimeScale(timeScaleOptions.value);
    // 更新timeScale引用
    timeScaleData.value = getTimeScale();
  });
});

// 清理事件监听器
onUnmounted(() => {
  if (timelineCanvas.value) {
    timelineCanvas.value.removeEventListener('scroll', handleTimelineScroll);
  }
  
  if (scrollTimeout) {
    clearTimeout(scrollTimeout);
  }
});
</script>

<style scoped>
.gantt-chart {
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow: hidden;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  background: white;
}

.gantt-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-md);
  background: var(--gray-50);
  border-bottom: 1px solid var(--gray-200);
}

.control-group {
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

.control-group label {
  font-weight: 500;
  color: var(--gray-700);
}

.control-group select {
  padding: var(--space-xs) var(--space-sm);
  border: 1px solid var(--gray-300);
  border-radius: var(--radius-sm);
  background: white;
}

.gantt-header {
  display: flex;
  border-bottom: 1px solid var(--gray-200);
  position: sticky;
  top: 0;
  z-index: 10;
  background: white;
}

.task-table-header {
  display: flex;
  border-right: 1px solid var(--gray-200);
  background: var(--gray-50);
}

.header-cell {
  flex: 1;
  padding: var(--space-md);
  font-weight: 600;
  color: var(--gray-700);
  border-right: 1px solid var(--gray-200);
}

.timeline-header {
  flex: 1;
  overflow: hidden;
  position: relative;
}

.timeline-container {
  position: relative;
}

.time-scale {
  height: 60px;
  position: relative;
  border-bottom: 1px solid var(--gray-200);
}

.grid-line {
  position: absolute;
  top: 0;
  bottom: 0;
  border-left: 1px solid var(--gray-300);
}

.grid-line.major {
  border-left: 2px solid var(--gray-400);
}

.grid-label {
  position: absolute;
  top: 5px;
  left: 5px;
  font-size: var(--text-sm);
  color: var(--gray-600);
  white-space: nowrap;
}

.gantt-body {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.task-table {
  border-right: 1px solid var(--gray-200);
  overflow-y: auto;
  overflow-x: hidden;
}

.task-row {
  display: flex;
  border-bottom: 1px solid var(--gray-100);
}

.task-cell {
  flex: 1;
  padding: var(--space-md);
  display: flex;
  align-items: center;
  border-right: 1px solid var(--gray-100);
  font-size: var(--text-sm);
  color: var(--gray-700);
}

.progress-container {
  display: flex;
  align-items: center;
  width: 100%;
  gap: var(--space-sm);
}

.progress-bar {
  flex: 1;
  height: 8px;
  background: var(--gray-200);
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: var(--primary);
  transition: width 0.2s ease;
}

.progress-text {
  font-size: var(--text-xs);
  color: var(--gray-600);
  white-space: nowrap;
  min-width: 35px;
  text-align: right;
}

.timeline-canvas {
  flex: 1;
  overflow: auto;
  position: relative;
}

.grid-background {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
}

.grid-line-bg {
  position: absolute;
  top: 0;
  bottom: 0;
  border-left: 1px solid var(--gray-100);
}

.grid-line-bg.major {
  border-left: 1px solid var(--gray-200);
}

.tasks-container {
  position: relative;
  width: 100%;
}

.today-marker {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: var(--danger);
  z-index: 5;
  pointer-events: none;
}

.today-marker::before {
  content: '今天';
  position: absolute;
  top: -20px;
  left: -20px;
  font-size: var(--text-xs);
  color: var(--danger);
  white-space: nowrap;
}
</style>