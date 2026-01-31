import { ref, computed, Ref } from 'vue'
import type { VirtualScrollState } from '../types/gantt'

export function useVirtualScroll(
  containerRef: Ref<HTMLElement | null>,
  items: Ref<any[]>,
  options: {
    itemHeight: number
    bufferSize?: number
  }
) {
  const { itemHeight, bufferSize = 5 } = options

  const scrollTop = ref(0)
  const scrollLeft = ref(0)
  const containerHeight = ref(0)

  const totalHeight = computed(() => items.value.length * itemHeight)

  const visibleCount = computed(() => {
    return Math.ceil(containerHeight.value / itemHeight)
  })

  const startIndex = computed(() => {
    const index = Math.floor(scrollTop.value / itemHeight)
    return Math.max(0, index - bufferSize)
  })

  const endIndex = computed(() => {
    const index = Math.ceil((scrollTop.value + containerHeight.value) / itemHeight)
    return Math.min(items.value.length, index + bufferSize)
  })

  const visibleItems = computed(() => {
    return items.value.slice(startIndex.value, endIndex.value)
  })

  const offsetY = computed(() => startIndex.value * itemHeight)

  const state = computed<VirtualScrollState>(() => ({
    scrollTop: scrollTop.value,
    startIndex: startIndex.value,
    endIndex: endIndex.value,
    visibleCount: visibleCount.value,
    bufferSize
  }))

  const handleScroll = (event: Event) => {
    const target = event.target as HTMLElement
    scrollTop.value = target.scrollTop
    scrollLeft.value = target.scrollLeft
  }

  const updateContainerHeight = () => {
    if (containerRef.value) {
      containerHeight.value = containerRef.value.clientHeight
    }
  }

  const scrollToItem = (index: number) => {
    const targetScrollTop = index * itemHeight
    if (containerRef.value) {
      containerRef.value.scrollTop = targetScrollTop
    }
    scrollTop.value = targetScrollTop
  }

  const scrollTo = (top: number) => {
    if (containerRef.value) {
      containerRef.value.scrollTop = top
    }
    scrollTop.value = top
  }

  return {
    scrollTop,
    scrollLeft,
    containerHeight,
    totalHeight,
    visibleCount,
    startIndex,
    endIndex,
    visibleItems,
    offsetY,
    state,
    itemHeight,
    handleScroll,
    updateContainerHeight,
    scrollToItem,
    scrollTo
  }
}
