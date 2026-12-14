# Frequency response (Bode)

`ctl.response` · Automatic control · [Automatic control](logicstudio-control) · version 1

Computes the **frequency response** of a system: for each frequency, by how much the system amplifies a sine wave (magnitude) and by how much it delays it (phase). The result is an object ready for the [Bode diagram](ctlc.bode), the [Nyquist diagram](ctlc.nyquist) and the [Nichols chart](ctlc.nichols). It also carries the **stability margins**.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system, from a [Transfer function](ctl.tf), [Zeros, poles and gain](ctl.zpk), [State space](ctl.ss) or [PID controller](ctl.pid) block, or from a connection ([Series](ctl.series), [Feedback](ctl.feedback)…). A plain number is taken as a static gain. If an empty value arrives, the block sends nothing. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **response** (`response`) | object | `{ kind: 'response', w, f, mag, db, phase, re, im, margins }`. `w` are the angular frequencies in rad/s (log-spaced), `f` the same in Hz, `mag` the magnitude (ratio), `db` the magnitude in dB (20·log10, at least −300 where the magnitude is 0), `phase` the phase in **degrees**, `re` and `im` the real and imaginary part of H (`mag·cos(phase)` and `mag·sin(phase)`, for the Nyquist). `margins` is the margins object (see below). It links to [Bode](ctlc.bode), [Nyquist](ctlc.nyquist) and [Nichols](ctlc.nichols). |
| **margins** (`margins`) | object | `{ gm, wcg, pm, wcp }`: the same object as `response.margins`. `gm` is the gain margin in dB, `wcg` the phase crossover frequency (rad/s), `pm` the phase margin in degrees, `wcp` the gain crossover frequency (rad/s). A value is `null` where there is no crossing. Hidden by default: show it with the eye in Properties. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Points** (`points`) | 8 to 20000 | 400 | How many frequencies to compute. A value outside the range is brought into it. |
| **Lowest frequency (rad/s)** (`wmin`) | 0 or more | 0 | The angular frequency where the calculation starts. With 0 it is chosen automatically. |
| **Highest frequency (rad/s)** (`wmax`) | 0 or more | 0 | The angular frequency where the calculation ends. With 0 it is chosen automatically; if it is less than or equal to the lowest, the automatic value is used. |

## How it works

- For a continuous system `H(jω)` is computed; for a discrete one `H(e^(jω·Ts))`. The pure delay `e^(−sτ)` is **exact**: it leaves the magnitude alone and takes `ω·τ` radians off the phase.
- **Automatic range.** The distances from the origin of the poles and zeros are looked at (the ones at the origin are ignored; a delay counts as `1/τ`). The lowest frequency is the power of 10 below the smallest distance, one more decade down; the highest is the power of 10 above the largest, one more decade up. With no poles and zeros the range goes from 0.1 to 10 rad/s. With a delay the highest frequency does not exceed the power of 10 above `100/τ`. For a discrete system the highest frequency is `π/Ts`, **half the sampling frequency**.
- The frequencies are `wmin · (wmax/wmin)^(i/(points−1))`: the spacing is logarithmic, as in a Bode diagram.
- The **phase is continuous**: the angles of zeros and poles are added, so it makes no 360° jumps. If the first point falls below −180° or above 180° by whole turns, the whole curve is moved so that the first point is between −180° and 180°. If the gain of the system (leading coefficient) is negative, −180° is added to the phase.
- The **margins** are searched on the grid of points and then refined on the system itself (60 bisection steps). The gain margin is `−20·log10|H|` where the phase crosses −180° (plus whole turns); the phase margin is the phase plus 180° where the magnitude crosses 0 dB, brought between −180° and 180°. When there are several crossings, the one with the smallest margin in absolute value wins.

## A bit of theory

If a stable linear system is given `u(t) = sin(ωt)`, at steady state the output is `|H(jω)|·sin(ωt + ∠H(jω))`. The function `H(jω)` is the **frequency response** (`bode` in MATLAB). The magnitude is drawn in dB (`20·log10|H|`) and the frequency on a logarithmic scale: products become sums and a real pole or zero behaves like two half-lines (asymptotic Bode diagram): a pole at `ω = a` makes the magnitude fall by 20 dB per decade above `a` and takes up to 90° off the phase.

From the frequency response of the open loop `L(s)` the stability of the closed loop with unity feedback can be judged: the **gain and phase margins** (block [Stability margins](ctl.margins)) say how far the system is from instability.

## Examples

### 1. Three real poles

```
[Transfer function] system ──▶ system [Frequency response (Bode)] response ──▶ responses (Frequency response) [Bode diagram]
```

With numerator `30` and denominator `(s+1)(s+2)(s+3)`, 8 points and the automatic range (0.1 to 100 rad/s):

| `w` (rad/s) | 0.1 | 0.268 | 0.72 | 1.931 | 5.179 | 13.89 | 37.28 | 100 |
|---|---|---|---|---|---|---|---|---|
| `db` | 13.92 | 13.57 | 11.40 | 2.87 | −15.33 | −39.34 | −64.79 | −90.46 |
| `phase` (°) | −10.5 | −27.8 | −69 | −139.4 | −207.9 | −245.5 | −260.8 | −266.6 |

The static gain is 5 (13.98 dB); the final phase is −270° (three poles). The `margins` output is `{ gm: 6.02, wcg: 3.317, pm: 25.43, wcp: 2.349 }`. With the 400 default points `w` goes from `0.1` to `100`.

### 2. A delay

A 0.5 s [Delay](ctl.delay) after `1/(s+1)` leaves the magnitude equal to the one without the delay and makes the phase fall very fast: at 100 rad/s the phase is −2954.2°: −89.4° from the pole and −2864.8° from the delay (`100·0.5 = 50` rad). The gain margin comes out as `11.61` dB at `3.673` rad/s.

```
[Transfer function] system ──▶ system [Delay] system ──▶ system [Frequency response (Bode)]
```

### 3. A chosen band

With **Lowest frequency** 1, **highest** 100 and 8 points, `w` is `1, 1.931, 3.728, 7.197, 13.89, 26.83, 51.79, 100`.

## Errors

| Message | When |
|---|---|
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The input is not a system: neither an object with `num` and `den`, nor a number, nor a JSON text containing one. |
| Il sistema ha coefficienti che non sono numeri ("The system has coefficients that are not numbers") | `num` or `den` contain a non-numeric value. |
| Il denominatore è zero ("The denominator is zero") | The denominator of the system is the zero polynomial. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo ("The sampling time must be 0 (continuous) or positive") | The system's `Ts` is negative. |
| Il ritardo deve essere positivo o zero ("The delay must be positive or zero") | The system's delay is negative. |

## See also

- [Bode diagram](ctlc.bode), [Nyquist diagram](ctlc.nyquist) and [Nichols chart](ctlc.nichols) to draw the response
- [Stability margins](ctl.margins) to get only the margins
- [Poles and zeros](ctl.poles) and [Root locus](ctl.rlocus) for the same analysis in the complex plane
- [Transfer function](ctl.tf), [Feedback](ctl.feedback) and [Delay](ctl.delay) to build the system
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
