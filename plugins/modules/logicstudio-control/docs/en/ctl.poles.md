# Poles and zeros

`ctl.poles` · Automatic control · [Automatic control](logicstudio-control) · version 1

Finds the **poles** and **zeros** of a system, the **static gain**, and says whether the system is **stable**. For each pole it also gives the damping `ζ` and the natural frequency `ωn`. The `roots` output goes straight to the [Pole-zero map](ctlc.pzmap).

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system (a model block or a connection). A plain number is a static gain. If an empty value arrives, the block sends nothing. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **poles and zeros (map)** (`roots`) | object | `{ kind: 'roots', poles, zeros, Ts }`: `poles` and `zeros` are lists of `{ re, im }`, `Ts` is the sampling time (0 for a continuous system). It links to the [Pole-zero map](ctlc.pzmap). |
| **poles** (`poles`) | list | The poles as a list of `{ re, im }`, rounded to 12 significant digits. Hidden by default: show it with the eye in Properties. |
| **zeros** (`zeros`) | list | The zeros, in the same format. Hidden by default. |
| **damping of the poles** (`damping`) | list | For each pole `{ re, im, zeta, wn }`: the damping `ζ` and the natural frequency `ωn` (rad/s). Hidden by default. |
| **DC gain** (`dcGain`) | number | The value of `H` at frequency 0 (`s = 0`, or `z = 1` for a discrete system). Hidden by default. |
| **stable** (`stable`) | yes/no | `true` if all the poles are stable. |

## Settings

The block has no settings.

## How it works

- The poles are the roots of the denominator, the zeros those of the numerator (computed numerically; a complex pair is always given with both its conjugates). The pure delay has no poles or zeros: it does not appear.
- **Damping.** For a continuous pole `p`, `ωn = |p|` and `ζ = −Re(p)/|p|`. For a discrete pole `z` the equivalent `s`-plane pole is taken first: `s = ln(z)/Ts`, then it is computed as above. A pole with `ζ > 0` is damped; with `ζ < 0` it grows. A pole at the origin has `ωn = 0` and `ζ = −1` (a conventional value).
- **Stable** means real part below −10⁻¹⁰ in continuous time, modulus below `1 − 10⁻¹⁰` in discrete time. A pole at the origin (an integrator) or on the imaginary axis is **not** stable.
- **DC gain** `numerator(0)/denominator(0)`; if the denominator is 0 (an integrator) the result is `Infinity` (with the sign of the numerator), or not-a-number if the numerator is 0 too.

## A bit of theory

The **poles** are the natural frequencies of the system: each pole `p` gives a response mode `e^(pt)`. The **real part** tells the speed: negative, the mode dies out (settling time about `4/|Re p|`); positive, it grows. The **imaginary part** tells the oscillation. A system is (BIBO) stable if **all** the poles are in the left half plane (`Re < 0`), or inside the unit circle for a discrete system.

The **zeros** are the frequencies the system blocks: they do not change stability, but they change the shape of the response. For a complex pair of poles, `ζ = cos φ` where `φ` is the angle from the negative real axis, and the step overshoot of a second-order system is `100·exp(−πζ/√(1−ζ²)) %`. In MATLAB: `pole`, `zero`, `pzmap`, `damp`, `dcgain`, `isstable`.

## Examples

### 1. A second-order system

```
[Transfer function] system ──▶ system [Poles and zeros] poles and zeros (map) ──▶ poles and zeros (Poles and zeros) [Pole-zero map]
```

With `4/(s^2 + 1.2 s + 4)`: the poles are `−0.6 ± 1.908j`; `zeta = 0.3` and `wn = 2` for both; `dcGain = 1`; `stable = true`.

### 2. An integrator with a zero

With `(s+1)/(s(s+2))`: poles `−2` and `0`, zero `−1`. The pole `0` has `zeta = −1` and `wn = 0`; `dcGain = Infinity`; `stable = false`.

### 3. A discrete system

A [Discretise (c2d)](ctl.c2d) of `1/(s+1)` with `Ts = 0.5` and the ZOH method gives `0.3935/(z − 0.6065)`: pole `0.6065` (inside the unit circle), `wn = 1`, `zeta = 1`, `stable = true`, `Ts = 0.5` in the `roots` object.

## Errors

| Message | When |
|---|---|
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The input is not a system. |
| Il sistema ha coefficienti che non sono numeri ("The system has coefficients that are not numbers") | `num` or `den` contain a non-numeric value. |
| Il denominatore è zero ("The denominator is zero") | The denominator of the system is the zero polynomial. |

## See also

- [Pole-zero map](ctlc.pzmap) to draw the poles and zeros
- [Root locus](ctl.rlocus) to see how the poles move as the gain changes
- [Step response](ctl.step) and [Step response characteristics](ctl.stepinfo) for the effect of the poles over time
- [Transfer function](ctl.tf), [Zeros, poles and gain](ctl.zpk) to build the system
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
