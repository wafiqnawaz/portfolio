import gsap from 'gsap'
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
export const seg = (p: number, a: number, b: number) => clamp01((p - a) / Math.max(b - a, 1e-6))
export const easeInOut = gsap.parseEase('power2.inOut')
export const easeOut = gsap.parseEase('power3.out')
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
