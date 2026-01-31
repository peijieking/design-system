import { computed, ref } from 'vue'
import type { TimeScaleConfig, TimeScaleUnit } from '../types/gantt'

export function useTimeScale() {
  const config = ref<TimeScaleConfig>({
    unit: 'day',
    step: 1,
    widthPerUnit: 40
  })

  const setConfig = (newConfig: Partial<TimeScaleConfig>) => {
    config.value = { ...config.value, ...newConfig }
  }

  const getMillisecondsPerUnit = (unit: string): number => {
    const day = 24 * 60 * 60 * 1000
    switch (unit) {
      case 'day':
        return day
      case 'week':
        return day * 7
      case 'month':
        return day * 30
      default:
        return day
    }
  }

  const calculatePosition = (date: Date, timelineStart: Date): number => {
    const msPerUnit = getMillisecondsPerUnit(config.value.unit)
    const diffMs = date.getTime() - timelineStart.getTime()
    const units = diffMs / msPerUnit
    return Math.round(units * config.value.widthPerUnit * config.value.step)
  }

  const calculateWidth = (startDate: Date, endDate: Date): number => {
    const msPerUnit = getMillisecondsPerUnit(config.value.unit)
    const diffMs = endDate.getTime() - startDate.getTime()
    const units = diffMs / msPerUnit
    return Math.max(1, Math.round(units * config.value.widthPerUnit * config.value.step))
  }

  const calculateDateFromPosition = (position: number, timelineStart: Date): Date => {
    const msPerUnit = getMillisecondsPerUnit(config.value.unit)
    const units = position / (config.value.widthPerUnit * config.value.step)
    const ms = units * msPerUnit
    return new Date(timelineStart.getTime() + ms)
  }

  const snapToGrid = (position: number): number => {
    const gridSize = config.value.widthPerUnit * config.value.step
    return Math.round(position / gridSize) * gridSize
  }

  const snapDateToGrid = (date: Date, timelineStart: Date): Date => {
    const position = calculatePosition(date, timelineStart)
    const snappedPosition = snapToGrid(position)
    return calculateDateFromPosition(snappedPosition, timelineStart)
  }

  const generateTimeUnits = (startDate: Date, endDate: Date): TimeScaleUnit[] => {
    const units: TimeScaleUnit[] = []
    const msPerUnit = getMillisecondsPerUnit(config.value.unit)
    let current = new Date(startDate)

    while (current <= endDate) {
      units.push({
        unit: config.value.unit,
        value: config.value.step,
        label: formatDateLabel(current, config.value.unit),
        date: new Date(current)
      })
      current.setTime(current.getTime() + msPerUnit * config.value.step)
    }

    return units
  }

  const formatDateLabel = (date: Date, unit: string): string => {
    switch (unit) {
      case 'day':
        return `${date.getMonth() + 1}/${date.getDate()}`
      case 'week':
        return `W${getWeekNumber(date)}`
      case 'month':
        return `${date.getFullYear()}/${date.getMonth() + 1}`
      default:
        return date.toLocaleDateString()
    }
  }

  const getWeekNumber = (date: Date): number => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
  }

  const calculateTimelineRange = (tasks: { startDate: Date; endDate: Date }[]) => {
    if (tasks.length === 0) {
      const now = new Date()
      return {
        start: new Date(now.getFullYear(), now.getMonth(), 1),
        end: new Date(now.getFullYear(), now.getMonth() + 2, 0)
      }
    }

    const startDates = tasks.map(t => t.startDate.getTime())
    const endDates = tasks.map(t => t.endDate.getTime())

    const minStart = new Date(Math.min(...startDates))
    const maxEnd = new Date(Math.max(...endDates))

    minStart.setDate(minStart.getDate() - 7)
    maxEnd.setDate(maxEnd.getDate() + 7)

    return { start: minStart, end: maxEnd }
  }

  return {
    config,
    setConfig,
    calculatePosition,
    calculateWidth,
    calculateDateFromPosition,
    snapToGrid,
    snapDateToGrid,
    generateTimeUnits,
    calculateTimelineRange
  }
}
