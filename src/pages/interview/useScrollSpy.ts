import { useEffect, type RefObject } from 'react'
import type { DocGroup } from '../../store/interviewStore'

type ActiveChange = (blockId: string, groupId: string | null) => void

export function useScrollSpy(
  containerRef: RefObject<HTMLDivElement | null>,
  groups: DocGroup[],
  onActive: ActiveChange
) {
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let frame = 0
    const updateActive = () => {
      const containerTop = container.getBoundingClientRect().top
      const nodes = Array.from(container.querySelectorAll<HTMLElement>('[data-block-anchor]'))
      let current: string | null = null
      let currentGroup: string | null = null
      for (const node of nodes) {
        if (node.getBoundingClientRect().top - containerTop <= 140) {
          current = node.dataset.blockId ?? null
          currentGroup = node.dataset.groupId ?? null
        } else {
          break
        }
      }
      if (!current && nodes.length) {
        current = nodes[0].dataset.blockId ?? null
        currentGroup = nodes[0].dataset.groupId ?? null
      }
      if (current) onActive(current, currentGroup)
    }
    const onScroll = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(updateActive)
    }
    container.addEventListener('scroll', onScroll, { passive: true })
    updateActive()
    return () => {
      container.removeEventListener('scroll', onScroll)
      window.cancelAnimationFrame(frame)
    }
  }, [containerRef, groups, onActive])
}
