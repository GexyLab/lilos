# Automatic control

`logicstudio-control` · needs the Logic Studio engine ([logicstudio-engine](logicstudio-engine))

The blocks for **automatic control**: describe a linear system (transfer function, zeros and poles, state space, PID controller), connect it to others (series, parallel, feedback, delay), discretise it, study it (frequency response, stability margins, poles, root locus) and simulate it in time (step, impulse, initial conditions, any input). The systems are **SISO** (one input, one output), **linear time-invariant** (LTI), continuous or discrete.

## How to install it

The package does not come with the IDE. An administrator installs it from the **AppStore**, **Kernel** tab: it is called `logicstudio-control` ("Automatic control"). If the engine is missing, the AppStore installs it too. After the installation the blocks appear in the **Blocks** tab of the IDE, in the **Automatic control** category, split into four subcategories: Models, Connections, Analysis, Time responses.

The blocks run in the engine and need no kernel actions. To **draw** the results you need the package "Control charts" (`logicstudio-controlcharts`), which needs **lilOS 1.66.0 or later** and brings six components: [Bode diagram](ctlc.bode), [Nyquist diagram](ctlc.nyquist), [Nichols chart](ctlc.nichols), [Pole-zero map](ctlc.pzmap), [Root locus](ctlc.rlocus) and [Time response](ctlc.time).

A project that uses these blocks on a lilOS without the package shows the blocks with **The package is missing**, and an active program waits until the package comes back.

## How to use it

The thread is always the same: **a Model block makes a system, the other blocks transform it or study it.**

1. Put a block of the **Models** subcategory ([Transfer function](ctl.tf), [Zeros, poles and gain](ctl.zpk), [State space](ctl.ss) or [PID controller](ctl.pid)) and write the system in the Properties.
2. If needed, combine it: [Series](ctl.series) (controller · plant), [Parallel](ctl.parallel), [Feedback](ctl.feedback) to close the loop, [Delay](ctl.delay), [Discretise](ctl.c2d).
3. Link the **system** output to an analysis or time-response block, and the result to a component of [Control charts](ctlc.bode).

**When they send the system.** A Model block sends its system **once when the program starts**, if none of its inputs is linked. Then it sends it again at each pulse on the **send** port (hidden by default), or at each value that arrives on an input (numerator, denominator, zeros, poles, gain, matrices, PID gains). The other blocks compute when the system arrives on their input.

**Hidden ports.** Many ports (**send**, the coefficients of the models, **as text**…) are hidden by default: show them with the eye in the block's Properties. By default the parameters are written in the Properties.

### How to write the data

**Polynomials** (numerator and denominator). Two ways:

- as an **expression** in `s` (or in `z` for a discrete system): `s^2 + 2*s + 5`, `(s+1)*(s+3)`. A decimal comma is accepted (`0,5*s + 1`). `s (s+2)` is read as a **product**, not as a function. `z` may be used in place of `s`, and the other way round;
- as **coefficients in descending powers**: `1 2 5`, `1; 2; 5` or `[1, 2, 5]` all mean `s² + 2s + 5`. With a decimal comma and spaces: `1,5 2` is two numbers (1.5 and 2).

An expression must be a polynomial: `1/s` or `sin(s)` give an error.

**Complex numbers** (zeros and poles). Separate them with `;` or with spaces: `-1; -2+3j; -2-3j`. `j` or `i` are accepted, and the form `-1±2j` stands for **two** roots, `-1+2j` and `-1-2j`. Complex roots must come **in conjugate pairs**: a real system has no others.

**Matrices** (state space). Rows separated by `;`, numbers separated by spaces: `0 1; -2 -3`. Or JSON: `[[0, 1], [-2, -3]]`.

### What a "system" object is

An object like this travels between the blocks:

```
{ kind: 'lti', num: [30], den: [1, 6, 11, 6], Ts: 0, delay: 0 }
```

- `num` and `den` are the coefficients in **descending powers** of `s` (or `z`); the denominator is **monic** (the first coefficient is 1) and there are no leading zeros.
- `Ts` is the **sampling time** in seconds: 0 means a **continuous** system, a number above 0 a **discrete** one.
- `delay` is the **pure delay** in seconds (continuous systems only; in a discrete system it becomes `z^−n`, with `n` whole samples, and `delay` stays 0).
- `ss` (only if the system comes from the [State space](ctl.ss) block): the matrices `{ A, B, C, D }`, needed by the [Initial condition response](ctl.initial).

The system comes out of the **system** port together with **as text** (hidden), for example `30 / (s^3 + 6 s^2 + 11 s + 6)`. Where a block wants a system, a plain **number** counts as a static gain.

The other objects that travel in the package: the **frequency response** `{ kind: 'response', w, f, mag, db, phase, re, im, margins }`, the **pole-zero map** `{ kind: 'roots', poles, zeros, Ts }`, the **root locus** `{ kind: 'locus', branches, gains, poles, zeros, Ts }` and the **time response** `{ kind: 'time', t, y }`. They link to the chart components.

## The blocks

### Models

| Block | What it does |
|---|---|
| [Transfer function](ctl.tf) | Numerator and denominator, in `s` or as coefficients; Ts and delay |
| [Zeros, poles and gain](ctl.zpk) | The form `k·(s−z)/(s−p)`, with complex roots in pairs |
| [State space](ctl.ss) | The matrices A, B, C, D of a one-input, one-output system |
| [PID controller](ctl.pid) | `Kp + Ki/s + Kd·s/(Tf·s+1)`, also discrete (Tustin) |

### Connections

| Block | What it does |
|---|---|
| [Series](ctl.series) | Two systems one after the other: the product of the transfer functions |
| [Parallel](ctl.parallel) | Two systems on the same input: sum or difference |
| [Feedback](ctl.feedback) | Closes the loop: `G / (1 + G·H)` (or `1 − G·H`) |
| [Delay](ctl.delay) | Adds a pure delay `e^(−sτ)`, exact or approximated with Padé |
| [Discretise (c2d)](ctl.c2d) | From continuous to discrete: ZOH, Tustin or matched poles and zeros |

### Analysis

| Block | What it does |
|---|---|
| [Frequency response (Bode)](ctl.response) | Magnitude, phase, real and imaginary part, margins |
| [Stability margins](ctl.margins) | Gain and phase margin, crossovers, stability of the closed loop |
| [Poles and zeros](ctl.poles) | Poles, zeros, damping, DC gain, stability |
| [Root locus](ctl.rlocus) | How the closed-loop poles move as k grows |

### Time responses

| Block | What it does |
|---|---|
| [Step response](ctl.step) | The output to a unit step input |
| [Impulse response](ctl.impulse) | The output to a unit impulse |
| [Initial condition response](ctl.initial) | The free evolution from an initial state (needs state space) |
| [Response to an input (lsim)](ctl.simulate) | The output to any input: a list, a signal or `{ t, u }` |
| [Step response characteristics](ctl.stepinfo) | Rise time, overshoot, settling time, peak |

## A first example

A plant `30 / ((s+1)(s+2)(s+3))` with unity feedback: the DC gain of the closed loop is 0.8333.

```
[Transfer function] system ──▶ system [Feedback] system ──▶ system [Step response] response ──▶ data [Time response]
```

In the Properties of the [Transfer function](ctl.tf): numerator `30`, denominator `(s+1)*(s+2)*(s+3)`. The [Feedback](ctl.feedback) block with **feedback path not linked** closes the loop with H = 1: the result is `30 / (s^3 + 6 s^2 + 11 s + 36)`.

## Errors

Errors (invalid system, different sampling times, matrices of the wrong shape, roots without their conjugate…) come out of the block's **Exception** port, or go to the main console if it is not linked. The messages are in the page of each block, in Italian.

## See also

- [Control charts](ctlc.bode): [Bode](ctlc.bode), [Nyquist](ctlc.nyquist), [Nichols](ctlc.nichols), [pole-zero map](ctlc.pzmap), [root locus](ctlc.rlocus), [time response](ctlc.time)
- [Signals](logicstudio-signals), for signals and discrete-time filters
- [Charts](logicstudio-charts), for general-purpose charts
- [Lists and matrices](logicstudio-collections), to prepare the inputs
- [How a block works](ide/blocks)
