<template>
  <div class="task-table-wrapper" ref="wrapperRef">
    <div class="task-table-header">
      <div class="task-table-row">
        <div class="task-table-cell" style="width: 200px;">任务名称</div>
        <div class="task-table-cell" style="width: 100px;">开始时间</div>
        <div class="task-table-cell" style="width: 100px;">结束时间</div>
        <div class="task-table-cell" style="width: 80px;">进度</div>
      </div>
    </div>
    <div
      class="task-table-body"
      ref="bodyRef"
      @scroll="handleScroll"
    >
      <div
        class="task-table-phantom"
        :style="{ height: totalHeight + 'px' }"
      ></div>
      <div
        class="task-table-content"
        :style="{ transform: `translateY(${offsetY}px)` }"
      >
        <div
          v-for="task in visibleItems"
          :key="task.id"
          class="task-table-row"
          :style="{ height: itemHeight + 'px', lineHeight: itemHeight + 'px' }"
        >
          <div class="task-table-cell task-name" style="width: 200px;">
            <span class="task-name-text">{{ task.name }}</span>
          </div>
          <div class="task-table-cell" style="width: 100px;">
            {{ formatDate(task.startDate) }}
          </div>
          <div class="task-table-cell" style="width: 100px;">
            {{ formatDate(task.endDate) }}
          </div>
          <div class="task-table-cell" style="width: 80px;">
            {{ (task.progress || 0) * 100 }}%
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import type { GanttTask } from '../types/gantt'

const props = defineProps<{
  tasks: GanttTask[]
  itemHeight: number
  scrollTop: number
}>()

const emit = defineEmits<{
  (e: 'scroll', scrollTop: number): void
}>()

const wrapperRef = ref<HTMLElement | null>(null)
const bodyRef = ref<HTMLElement | null>(null)
const containerHeight = ref(0)
const localScrollTop = ref(0)
const bufferSize = 5

const totalHeight = computed(() => props.tasks.length * props.itemHeight)

const visibleCount = computed(() => {
  return Math.ceil(containerHeight.value / props.itemHeight)
})

const startIndex = computed(() => {
  const index = Math.floor(localScrollTop.value / props.itemHeight)
  return Math.max(0, index - bufferSize)
})

const endIndex = computed(() => {
  const index = Math.ceil((localScrollTop.value + containerHeight.value) / props.itemHeight)
  return Math.min(props.tasks.length, index + bufferSize)
})

const visibleItems = computed(() => {
  return props.tasks.slice(startIndex.value, endIndex.value)
})

const offsetY = computed(() => startIndex.value * props.itemHeight)

const formatDate = (date: Date): string => {
  const d = new Date(date)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const handleScroll = (event: Event) => {
  const target = event.target as HTMLElement
  localScrollTop.value = target.scrollTop
  emit('scroll', target.scrollTop)
}

const updateContainerHeight = () => {
  if (bodyRef.value) {
    containerHeight.value = bodyRef.value.clientHeight
  }
}

onMounted(() => {
  updateContainerHeight()
  window.addEventListener('resize', updateContainerHeight)
})

watch(() => props.scrollTop, (newTop) => {
  if (bodyRef.value && Math.abs(bodyRef.value.scrollTop - newTop) > 1) {
    bodyRef.value.scrollTop = newTop
  }
  localScrollTop.value = newTop
})
</script>

<style scoped>
.task-table-wrapper {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #fff;
  border-right: 1px solid #e0e0e0;
}

.task-table-header {
  background: #f5f5f5;
  border-bottom: 1px solid #e0e0e0;
  flex-shrink: 0;
}

.task-table-row {
  display: flex;
  border-bottom: 1px solid #f0f0f0;
}

.task-table-body {
  flex: 1;
  overflow: auto;
  position: relative;
}

.task-table-body::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

.task-table-body::-webkit-scrollbar-track {
  background: #f1f1f1;
}

.task-table-body::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 4px;
}

.task-table-body::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}

.task-table-phantom {
  position: absolute;
  left: 0;
  top: 0;
  right: 0;
  pointer-events: none;
}

.task-table-content {
  position: relative;
}

.task-table-cell {
  padding: 0 12px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.task-table-header .task-table-cell {
  font-weight: 600;
  color: #333;
  height: 40px;
  line-height: 40px;
}

.task-name {
  font-weight: 500;
  color: #1890ff;
}

.task-name-text {
  cursor: pointer;
}

.task-name-text:hover {
  text-decoration: underline;
}
</style>
