// Epicyclic (planetary) gear train — pure kinematics, no THREE dependency.
// The sun gear drives the planets; the planets roll around the sun and their
// carrier orbits. All rotations are coupled by tooth counts (Willis equation),
// so the "orbital" motion is a consequence of the gear ratios, not a free spin.

export interface PlanetarySpec {
  sunTeeth: number;
  planetTeeth: number;
  planetCount: number;
}

export class PlanetaryGear {
  readonly sunTeeth: number;
  readonly planetTeeth: number;
  readonly planetCount: number;
  /** Ring gear teeth implied by the geometry: N_r = N_s + 2 * N_p. */
  readonly ringTeeth: number;

  constructor(spec: PlanetarySpec) {
    this.sunTeeth = spec.sunTeeth;
    this.planetTeeth = spec.planetTeeth;
    this.planetCount = spec.planetCount;
    this.ringTeeth = spec.sunTeeth + 2 * spec.planetTeeth;
  }

  /** True when the planets can be evenly spaced around the sun. */
  get isAssemblable(): boolean {
    return (this.sunTeeth + this.ringTeeth) % this.planetCount === 0;
  }

  /** Carrier (orbital) angle for a given sun angle, ring gear held fixed. */
  carrierAngle(sunAngle: number): number {
    return (sunAngle * this.sunTeeth) / (this.sunTeeth + this.ringTeeth);
  }

  /**
   * Planet spin about its own axis, expressed in the carrier frame (which is
   * what a planet mesh parented to the carrier needs). Ring gear is fixed, so
   * the planet rolls on the sun: (ω_p - ω_c) = -(N_s / N_p) * (ω_s - ω_c).
   */
  planetSpin(sunAngle: number): number {
    const carrier = this.carrierAngle(sunAngle);
    return -((sunAngle - carrier) * this.sunTeeth) / this.planetTeeth;
  }

  /** Orbit angle of planet `index` (carrier angle + its mounting offset). */
  orbitAngle(sunAngle: number, index: number): number {
    return this.carrierAngle(sunAngle) + (index * Math.PI * 2) / this.planetCount;
  }
}

/** Pitch radius of a gear with `teeth` teeth and the given module. */
export function pitchRadius(teeth: number, module: number): number {
  return (teeth * module) / 2;
}
