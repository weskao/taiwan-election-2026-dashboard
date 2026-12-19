import { expect, type Locator } from '@playwright/test'

export async function expectCoverage(scope: Locator, coverage: string, timeout?: number) {
  // CountUp paints one value and exposes a separate, stable screen-reader value.
  // Raw ancestor textContent joins both, so check each presentation independently.
  await expect.poll(async () => {
    const painted = await scope.evaluate(element => {
      const copy = element.cloneNode(true) as Element
      copy.querySelectorAll('.sr-only').forEach(node => node.remove())
      return copy.textContent?.replace(/\s+/g, ' ') ?? ''
    })
    const spoken = (await scope.ariaSnapshot()).replace(/\s+\/(?=\d)/g, '/')
    return { painted, spoken }
  }, { timeout }).toEqual({
    painted: expect.stringContaining(coverage),
    spoken: expect.stringContaining(coverage),
  })
}
