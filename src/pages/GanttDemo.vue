<template>
  <div class="gantt-demo-page">
    <div class="container">
      <div class="page-header">
        <h1>甘特图组件</h1>
        <p>基于原生Vue 3+TypeScript实现的轻量级甘特图组件</p>
      </div>

      <div class="demo-section">
        <h2>基础甘特图</h2>
        <div class="gantt-container">
          <GanttChart 
            :tasks="tasks"
            :start-date="startDate"
            :end-date="endDate"
            :row-height="50"
            :table-width="350"
            :timeline-width="3000"
            :visible-rows="15"
            @update-task="handleTaskUpdate"
          />
        </div>
      </div>

      <div class="controls-section">
        <h2>控制面板</h2>
        <div class="control-group">
          <button class="btn btn-primary" @click="addTask">添加任务</button>
          <button class="btn btn-secondary" @click="randomizeProgress">随机进度</button>
          <button class="btn btn-outline" @click="resetTasks">重置任务</button>
        </div>
      </div>

      <div class="code-section">
        <h2>使用示例</h2>
        <div class="code-example">
          <pre><code>&lt;template&gt;
  &lt;GanttChart 
    :tasks="tasks"
    :start-date="startDate"
    :end-date="endDate"
    :row-height="50"
    :table-width="350"
    :timeline-width="3000"
    :visible-rows="15"
    @update-task="handleTaskUpdate"
  /&gt;
&lt;/template&gt;

&lt;script setup&gt;
import { ref } from 'vue';
import { GanttChart } from '@/components/gantt';

const tasks = ref([
  {
    id: 1,
    name: '项目规划',
    startDate: new Date('2025-01-01'),
    endDate: new Date('2025-01-05'),
    progress: 100,
    assignee: '张三'
  },
  // 更多任务...
]);

const handleTaskUpdate = (updatedTask) => {
  const index = tasks.value.findIndex(t => t.id === updatedTask.id);
  if (index !== -1) {
    tasks.value[index] = updatedTask;
  }
};
&lt;/script&gt;</code></pre>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import { GanttChart } from '../components/gantt';
import type { GanttTask } from '../components/gantt/types';

// 示例任务数据
const initialTasks: GanttTask[] = [
  {
    id: 1,
    name: '项目规划',
    startDate: new Date('2025-01-01'),
    endDate: new Date('2025-01-05'),
    progress: 100,
    assignee: '张三',
    color: '#3b82f6'
  },
  {
    id: 2,
    name: '需求分析',
    startDate: new Date('2025-01-03'),
    endDate: new Date('2025-01-08'),
    progress: 100,
    assignee: '李四',
    color: '#10b981'
  },
  {
    id: 3,
    name: 'UI设计',
    startDate: new Date('2025-01-06'),
    endDate: new Date('2025-01-12'),
    progress: 80,
    assignee: '王五',
    color: '#f59e0b'
  },
  {
    id: 4,
    name: '前端开发',
    startDate: new Date('2025-01-10'),
    endDate: new Date('2025-01-20'),
    progress: 60,
    assignee: '赵六',
    color: '#8b5cf6'
  },
  {
    id: 5,
    name: '后端开发',
    startDate: new Date('2025-01-10'),
    endDate: new Date('2025-01-22'),
    progress: 50,
    assignee: '钱七',
    color: '#ef4444'
  },
  {
    id: 6,
    name: '数据库设计',
    startDate: new Date('2025-01-08'),
    endDate: new Date('2025-01-15'),
    progress: 90,
    assignee: '孙八',
    color: '#06b6d4'
  },
  {
    id: 7,
    name: 'API开发',
    startDate: new Date('2025-01-15'),
    endDate: new Date('2025-01-25'),
    progress: 30,
    assignee: '周九',
    color: '#ec4899'
  },
  {
    id: 8,
    name: '测试',
    startDate: new Date('2025-01-20'),
    endDate: new Date('2025-01-30'),
    progress: 10,
    assignee: '吴十',
    color: '#14b8a6'
  },
  {
    id: 9,
    name: '部署上线',
    startDate: new Date('2025-01-28'),
    endDate: new Date('2025-02-02'),
    progress: 0,
    assignee: '郑十一',
    color: '#f97316'
  },
  {
    id: 10,
    name: '文档编写',
    startDate: new Date('2025-01-15'),
    endDate: new Date('2025-01-25'),
    progress: 40,
    assignee: '王十二',
    color: '#84cc16'
  }
];

const tasks = ref<GanttTask[]>([...initialTasks]);
const startDate = ref(new Date('2025-01-01'));
const endDate = ref(new Date('2025-02-05'));

// 处理任务更新
const handleTaskUpdate = (updatedTask: GanttTask) => {
  const index = tasks.value.findIndex(t => t.id === updatedTask.id);
  if (index !== -1) {
    tasks.value[index] = updatedTask;
  }
};

// 添加新任务
const addTask = () => {
  const newId = Math.max(...tasks.value.map(t => typeof t.id === 'number' ? t.id : 0)) + 1;
  const randomStart = new Date(startDate.value.getTime() + Math.random() * (endDate.value.getTime() - startDate.value.getTime() - 10 * 24 * 60 * 60 * 1000));
  const randomEnd = new Date(randomStart.getTime() + (5 + Math.random() * 10) * 24 * 60 * 60 * 1000);
  
  const newTask: GanttTask = {
    id: newId,
    name: `新任务 ${newId}`,
    startDate: randomStart,
    endDate: randomEnd,
    progress: 0,
    assignee: `用户${newId}`,
    color: `#${Math.floor(Math.random()*16777215).toString(16)}`
  };
  
  tasks.value.push(newTask);
};

// 随机更新进度
const randomizeProgress = () => {
  tasks.value = tasks.value.map(task => ({
    ...task,
    progress: Math.floor(Math.random() * 101)
  }));
};

// 重置任务
const resetTasks = () => {
  tasks.value = [...initialTasks];
};
</script>

<style scoped>
.gantt-demo-page {
  padding: var(--space-3xl) 0;
}

.page-header {
  text-align: center;
  margin-bottom: var(--space-3xl);
}

.page-header h1 {
  font-size: var(--text-4xl);
  font-weight: 700;
  margin-bottom: var(--space-md);
  color: var(--gray-900);
}

.page-header p {
  font-size: var(--text-xl);
  color: var(--gray-600);
}

.demo-section {
  margin-bottom: var(--space-3xl);
  padding: var(--space-2xl);
  background: white;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
}

.demo-section h2 {
  font-size: var(--text-2xl);
  margin-bottom: var(--space-xl);
  color: var(--gray-900);
  padding-bottom: var(--space-md);
  border-bottom: 2px solid var(--gray-200);
}

.gantt-container {
  height: 600px;
  border: 1px solid var(--gray-200);
  border-radius: var(--radius-md);
  overflow: hidden;
}

.controls-section {
  margin-bottom: var(--space-3xl);
  padding: var(--space-2xl);
  background: white;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
}

.controls-section h2 {
  font-size: var(--text-2xl);
  margin-bottom: var(--space-xl);
  color: var(--gray-900);
  padding-bottom: var(--space-md);
  border-bottom: 2px solid var(--gray-200);
}

.control-group {
  display: flex;
  gap: var(--space-md);
  flex-wrap: wrap;
}

.code-section {
  padding: var(--space-2xl);
  background: white;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow);
}

.code-section h2 {
  font-size: var(--text-2xl);
  margin-bottom: var(--space-xl);
  color: var(--gray-900);
  padding-bottom: var(--space-md);
  border-bottom: 2px solid var(--gray-200);
}

.code-example {
  background: var(--gray-50);
  border-radius: var(--radius-md);
  padding: var(--space-lg);
  border: 1px solid var(--gray-200);
  overflow-x: auto;
}

.code-example pre {
  margin: 0;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  color: var(--gray-700);
  white-space: pre;
  min-width: 600px;
}

@media (max-width: 768px) {
  .control-group {
    flex-direction: column;
  }
  
  .gantt-container {
    height: 400px;
  }
}
</style>