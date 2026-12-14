# Stability margins

`ctl.margins` · Automatic control · [Automatic control](logicstudio-control) · version 1

Says **how far a loop is from instability**. Given the open-loop system `L(s)`, it computes the **gain margin** and the **phase margin** and says whether the closed loop with negative unity feedback is stable. It is the «numbers only» part of the [Frequency response (Bode)](ctl.response) block.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The open-loop system (a model block or a connection, as for the [Frequency response](ctl.response)). A plain number is a static gain. If an empty value arrives, the block sends nothing. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **gain margin (dB)** (`gm`) | number | By how many dB the gain can be increased before instability. It is `Infinity` if the phase never crosses −180°. |
| **phase margin (°)** (`pm`) | number | By how many degrees more phase lag is allowed before instability. It is `Infinity` if the magnitude never crosses 0 dB. |
| **phase crossover (rad/s)** (`wcg`) | number | The angular frequency where the phase is −180°. `null` if there is none. Hidden by default: show it with the eye in Properties. |
| **gain crossover (rad/s)** (`wcp`) | number | The angular frequency where the magnitude is 0 dB. `null` if there is none. Hidden by default. |
| **closed loop stable** (`stable`) | yes/no | `true` if all the poles of the closed loop with negative unity feedback are stable. |

## Settings

The block has no settings.

## How it works

- The margins are computed as in the [Frequency response](ctl.response) block, on **2000 points** with the automatic range, then refined on the system itself. The gain margin is `−20·log10|L(jω)|` where the phase crosses −180° (plus whole 360° turns); the phase margin is the phase plus 180° where the magnitude crosses 0 dB, brought between −180° and 180°. When there are several crossings, the one with the smallest margin in absolute value wins.
- **`stable`** does not look at the margins: the closed loop `L/(1+L)` is formed (a delay is approximated with a Padé of order 6) and its poles are checked. In continuous time they must have a real part below −10⁻¹⁰, in discrete time a modulus below `1 − 10⁻¹⁰`. A pole at the origin (or on the unit circle) is not stable.
- A discrete system is analysed up to `π/Ts`; the angular frequencies are in rad/s all the same.
- Positive margins and a stable closed loop usually go together, but for an unstable open loop the sign of the margins is not enough to tell whether the closed loop is stable: to know, look at `stable`.

## A bit of theory

With negative unity feedback the closed loop becomes unstable when `L(jω) = −1`, that is magnitude 1 (0 dB) and phase −180°. The margins measure the distance from that critical point:

- **gain margin** `GM` (`margin` in MATLAB): the factor by which the gain can be multiplied before reaching −1, in dB. If `GM = 6 dB`, the gain can double.
- **phase margin** `PM`: how many more degrees of phase can be lost (for example by a delay) at the frequency where the magnitude is 1. Rule of thumb: a phase margin of 45°–60° gives a well damped response; with 25° the system oscillates a lot.

A pure delay `τ` takes `ω·τ` off the phase, so it takes off phase margin: the largest delay allowed is about `PM/ωcp` (with PM in radians).

## Examples

### 1. Three real poles

```
[Transfer function] system ──▶ system [Stability margins] phase margin (°) ──▶ value [Value]
```

With `30/((s+1)(s+2)(s+3))`: `gm = 6.02` dB, `wcg = 3.317` rad/s, `pm = 25.43` °, `wcp = 2.349` rad/s, `stable = true`. The gain can double (from 30 to 60) before instability. The step response of the closed loop has a 55 % overshoot (see [Step response characteristics](ctl.stepinfo)).

### 2. An integrator

With `10/(s(s+1)(s+5))`: `gm = 9.54` dB at `2.236` rad/s, `pm = 25.39` ° at `1.227` rad/s. With `1/(s(s+1))`: no crossing of −180°, so `gm = Infinity` and `wcg = null`; `pm = 51.83` ° at `0.786` rad/s.

### 3. A system always below 0 dB

With `1/(s+1)` the magnitude never exceeds 1: `gm = Infinity`, `pm = Infinity`, `wcg` and `wcp` are `null`, `stable = true`.

## Errors

| Message | When |
|---|---|
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The input is not a system. |
| Il sistema ha coefficienti che non sono numeri ("The system has coefficients that are not numbers") | `num` or `den` contain a non-numeric value. |
| Il denominatore è zero ("The denominator is zero") | The denominator of the system is the zero polynomial. |

## See also

- [Frequency response (Bode)](ctl.response) for the whole curve and the margins in a single object
- [Bode diagram](ctlc.bode), which marks the margins on the plot
- [Poles and zeros](ctl.poles) for the poles of the closed loop (after a [Feedback](ctl.feedback))
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
