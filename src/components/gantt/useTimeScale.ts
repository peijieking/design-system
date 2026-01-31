import type { GanttTimeScale, TimeScaleOptions, GanttGridLine } from './types';

export function useTimeScale(options: TimeScaleOptions) {
  // 非响应式数据
  let startDate = new Date(options.startDate);
  let endDate = new Date(options.endDate);
  let width = options.width;
  let snapToGrid = options.snapToGrid !== false;
  let gridUnit = options.gridUnit || 'day';
  let minGridWidth = options.minGridWidth || 20;

  // 计算时间范围（毫秒）
  const getTimeRange = () => {
    return endDate.getTime() - startDate.getTime();
  };

  // 计算每毫秒对应的像素数
  const getPixelsPerMs = () => {
    return width / getTimeRange();
  };

  // 计算每像素对应的时间（毫秒）
  const getMsPerPixel = () => {
    return getTimeRange() / width;
  };

  // 计算每天对应的像素数
  const getPixelsPerDay = () => {
    return 24 * 60 * 60 * 1000 * getPixelsPerMs();
  };

  // 计算每小时对应的像素数
  const getPixelsPerHour = () => {
    return 60 * 60 * 1000 * getPixelsPerMs();
  };

  // 获取时间轴对象
  const getTimeScale = (): GanttTimeScale => ({
    start: startDate,
    end: endDate,
    pixelWidth: width,
    pixelsPerDay: getPixelsPerDay(),
    pixelsPerHour: getPixelsPerHour()
  });

  // 将日期转换为像素位置
  const dateToPosition = (date: Date): number => {
    const timeDiff = date.getTime() - startDate.getTime();
    return timeDiff * getPixelsPerMs();
  };

  // 将像素位置转换为日期
  const positionToDate = (position: number): Date => {
    const timeDiff = position * getMsPerPixel();
    return new Date(startDate.getTime() + timeDiff);
  };

  // 计算任务条的宽度和位置
  const getTaskPosition = (taskStart: Date, taskEnd: Date) => {
    const left = dateToPosition(taskStart);
    const width = dateToPosition(taskEnd) - left;
    return { left, width };
  };

  // 磁吸附功能
  const snapToGridFunc = (date: Date): Date => {
    if (!snapToGrid) return date;

    const roundedDate = new Date(date);
    
    // 获取当前的网格单位
    const currentGridUnit = gridUnit;
    
    switch (currentGridUnit) {
      case 'hour':
        roundedDate.setMinutes(0, 0, 0);
        break;
      case 'day':
        roundedDate.setHours(0, 0, 0, 0);
        break;
      case 'week':
        const dayOfWeek = roundedDate.getDay();
        const diff = roundedDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
        roundedDate.setDate(diff);
        roundedDate.setHours(0, 0, 0, 0);
        break;
      case 'month':
        roundedDate.setDate(1);
        roundedDate.setHours(0, 0, 0, 0);
        break;
    }
    
    return roundedDate;
  };

  // 生成网格线
  const generateGridLines = (viewWidth: number, scrollLeft: number = 0): GanttGridLine[] => {
    const gridLines: GanttGridLine[] = [];
    const viewStart = positionToDate(scrollLeft);
    const viewEnd = positionToDate(scrollLeft + viewWidth);
    
    // 获取当前的网格单位
    const currentGridUnit = gridUnit;
    
    // 根据网格单位生成不同的网格线
    switch (currentGridUnit) {
      case 'hour':
        generateHourGridLines(viewStart, viewEnd, gridLines);
        break;
      case 'day':
        generateDayGridLines(viewStart, viewEnd, gridLines);
        break;
      case 'week':
        generateWeekGridLines(viewStart, viewEnd, gridLines);
        break;
      case 'month':
        generateMonthGridLines(viewStart, viewEnd, gridLines);
        break;
      case 'year':
        generateYearGridLines(viewStart, viewEnd, gridLines);
        break;
    }
    
    return gridLines;
  };

  // 生成小时网格线
  const generateHourGridLines = (start: Date, end: Date, lines: GanttGridLine[]) => {
    const current = new Date(start);
    current.setMinutes(0, 0, 0);
    
    while (current <= end) {
      const position = dateToPosition(current);
      lines.push({
        date: new Date(current),
        position,
        type: current.getHours() === 0 ? 'major' : 'minor'
      });
      current.setHours(current.getHours() + 1);
    }
  };

  // 生成日网格线
  const generateDayGridLines = (start: Date, end: Date, lines: GanttGridLine[]) => {
    const current = new Date(start);
    current.setHours(0, 0, 0, 0);
    
    while (current <= end) {
      const position = dateToPosition(current);
      lines.push({
        date: new Date(current),
        position,
        type: 'major'
      });
      current.setDate(current.getDate() + 1);
    }
  };

  // 生成周网格线
  const generateWeekGridLines = (start: Date, end: Date, lines: GanttGridLine[]) => {
    const current = new Date(start);
    current.setHours(0, 0, 0, 0);
    
    // 找到本周的第一天（周一）
    const dayOfWeek = current.getDay();
    const diff = current.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    current.setDate(diff);
    
    while (current <= end) {
      const position = dateToPosition(current);
      lines.push({
        date: new Date(current),
        position,
        type: 'major'
      });
      current.setDate(current.getDate() + 7);
    }
  };

  // 生成月网格线
  const generateMonthGridLines = (start: Date, end: Date, lines: GanttGridLine[]) => {
    const current = new Date(start);
    current.setDate(1);
    current.setHours(0, 0, 0, 0);
    
    while (current <= end) {
      const position = dateToPosition(current);
      lines.push({
        date: new Date(current),
        position,
        type: 'major'
      });
      current.setMonth(current.getMonth() + 1);
    }
  };

  // 生成年网格线
  const generateYearGridLines = (start: Date, end: Date, lines: GanttGridLine[]) => {
    const current = new Date(start);
    current.setMonth(0, 1);
    current.setHours(0, 0, 0, 0);
    
    while (current <= end) {
      const position = dateToPosition(current);
      lines.push({
        date: new Date(current),
        position,
        type: 'major'
      });
      current.setFullYear(current.getFullYear() + 1);
    }
  };

  // 更新时间轴配置
  const updateTimeScale = (newOptions: Partial<TimeScaleOptions>) => {
    if (newOptions.startDate) startDate = new Date(newOptions.startDate);
    if (newOptions.endDate) endDate = new Date(newOptions.endDate);
    if (newOptions.width) width = newOptions.width;
    if (newOptions.snapToGrid !== undefined) snapToGrid = newOptions.snapToGrid;
    if (newOptions.gridUnit) gridUnit = newOptions.gridUnit;
    if (newOptions.minGridWidth) minGridWidth = newOptions.minGridWidth;
  };

  // 自动调整时间范围以适应指定宽度
  const fitToWidth = (targetWidth: number, minDaysVisible: number = 7) => {
    const minTimeRange = minDaysVisible * 24 * 60 * 60 * 1000;
    const currentRange = endDate.getTime() - startDate.getTime();
    
    if (currentRange < minTimeRange) {
      const centerTime = startDate.getTime() + currentRange / 2;
      startDate = new Date(centerTime - minTimeRange / 2);
      endDate = new Date(centerTime + minTimeRange / 2);
    }
    
    width = targetWidth;
  };

  return {
    // 方法
    dateToPosition,
    positionToDate,
    getTaskPosition,
    snapToPosition: snapToGridFunc,
    generateGridLines,
    updateTimeScale,
    fitToWidth,
    getTimeScale,
    
    // 获取器函数
    getTimeRange,
    getPixelsPerMs,
    getMsPerPixel,
    getPixelsPerDay,
    getPixelsPerHour,
    
    // 响应式属性（为了兼容性）
    startDate: { value: startDate },
    endDate: { value: endDate },
    width: { value: width },
    snapToGrid: { value: snapToGrid },
    gridUnit: { value: gridUnit },
    minGridWidth: { value: minGridWidth },
    
    // 计算属性（为了兼容性）
    timeScale: { value: getTimeScale() },
    timeRange: { value: getTimeRange() },
    pixelsPerMs: { value: getPixelsPerMs() },
    msPerPixel: { value: getMsPerPixel() },
    pixelsPerDay: { value: getPixelsPerDay() },
    pixelsPerHour: { value: getPixelsPerHour() }
  };
}