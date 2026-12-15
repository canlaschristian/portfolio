import { NgOptimizedImage } from '@angular/common';
import { Component, signal } from '@angular/core';
import { ORBIT, SKILL_GROUPS, TECH, TechKey, iconUrl } from '../../content/stack';
import { Decode } from '../../shared/decode';
import { Reveal } from '../../shared/reveal';
import { Section } from '../../shared/section-tracker';

/** Where logo number `index` of `count` sits on its ring, as CSS `left` and `top`. */
export function satellitePosition(
  index: number,
  count: number,
  offset: number,
): { left: string; top: string } {
  const angle = (index / count) * Math.PI * 2 + offset;
  return {
    left: `${(50 + 50 * Math.cos(angle)).toFixed(3)}%`,
    top: `${(50 + 50 * Math.sin(angle)).toFixed(3)}%`,
  };
}

/**
 * The skills list beside an orbit of logos. Pointing at a skill, focusing it or tapping
 * it lights up its logo; pointing at a logo lights up its skill.
 */
@Component({
  selector: 'app-stack',
  imports: [Decode, NgOptimizedImage, Reveal, Section],
  templateUrl: './stack.html',
  styleUrl: './stack.css',
})
export class Stack {
  protected readonly groups = SKILL_GROUPS;
  protected readonly core = { key: ORBIT.core, icon: iconUrl(ORBIT.core) };
  protected readonly iconUrl = iconUrl;

  /** Outermost ring first, so the inner rings are drawn on top and stay within reach. */
  protected readonly rings = ORBIT.rings
    .map((ring, index) => ({
      // r1 is the innermost ring; stack.css gives each its size and speed.
      className: `r${index + 1}`,
      satellites: ring.logos.map((key, position) => ({
        key,
        label: TECH[key],
        icon: iconUrl(key),
        ...satellitePosition(position, ring.logos.length, ring.offset),
      })),
    }))
    .reverse();

  /** Technologies lit up right now: those of one skill, or the one logo pointed at. */
  protected readonly lit = signal<readonly TechKey[]>([]);

  protected isLit(keys: readonly TechKey[]): boolean {
    return keys.some((key) => this.lit().includes(key));
  }

  protected light(keys: readonly TechKey[]): void {
    this.lit.set(keys);
  }

  protected dim(): void {
    this.lit.set([]);
  }
}
