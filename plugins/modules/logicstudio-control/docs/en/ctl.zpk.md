# Zeros, poles and gain

`ctl.zpk` · Automatic control · [Automatic control](logicstudio-control) · version 1

Defines a system from its **zeros**, its **poles** and the **gain** `k`, like MATLAB's `zpk`: `G(s) = k · (s − z₁)(s − z₂)… / ((s − p₁)(s − p₂)…)`. It is handy when you think about where to put the poles. The result is the same "system" object as the [Transfer function](ctl.tf).

## Inputs

| Port | Type | Description |
|---|---|---|
| **send** (`send`) | pulse | A pulse makes the system be sent again. Hidden by default. |
| **zeros** (`zeros`) | any | The zeros in place of those in the Properties: a text, a number or a list (also of `{ re, im }` or `[re, im]`). Hidden by default. |
| **poles** (`poles`) | any | The poles in place of those in the Properties. Hidden by default. |
| **gain** (`gain`) | number | The gain `k` in place of the one in the Properties. Hidden by default. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The system `{ kind: 'lti', num, den, Ts, delay }`. |
| **as text** (`text`) | text | The system written out. Hidden by default. |
| **Exception** (`error`) | object | Invalid roots or roots without a conjugate, invalid gain, invalid Ts or delay. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Zeros (-1; -2+3j; -2-3j)** (`zeros`) | text | (empty) | The zeros, separated by `;` or spaces. Empty: no zeros. |
| **Poles** (`poles`) | text | -1; -2 | The poles, written the same way. |
| **Gain k** (`gain`) | number | 1 | The coefficient `k` in front of the ratio. |
| **Sampling time Ts (s, 0: continuous)** (`Ts`) | 0 or more | 0 | 0 for a continuous system; above 0 for a discrete one. |
| **Delay (s)** (`delay`) | 0 or more | 0 | A pure delay `e^(−sτ)`. |

## How it works

- As in the other model blocks, the system is sent **once at start** if none of the ports **send**, **zeros**, **poles** and **gain** is linked; then at each pulse on **send** or each value on an input.
- How roots are written: `-1; -2+3j; -2-3j`, or with spaces (`-1 -2+3j -2-3j`). `j` or `i` both work. The form **`-1±2j`** stands for **two** roots, `-1+2j` and `-1-2j`. The decimal comma is accepted (`-0,5+2j`).
- Complex roots must have **their conjugate** in the same list (poles and zeros are checked separately), because the system is real.
- The numerator polynomial is `k · Π(s − zᵢ)`, the denominator `Π(s − pᵢ)`. With no zeros the numerator is the constant `k`.

## A bit of theory

The zero-pole-gain form shows the dynamics at once: the **poles** tell how the system evolves (the real part how it grows or decays, the imaginary part how it oscillates), the **zeros** where the signal is blocked. The gain `k` here is the **high-frequency** one (the leading coefficient), different from the DC gain `G(0)`. For a real system complex roots come in conjugate pairs `σ ± jω`, which correspond to a factor `s² − 2σs + σ² + ω²`.

## Examples

### 1. A pair of complex poles

Empty zeros, poles `-1; -2+3j; -2-3j`, `k = 10`: the system is `10 / (s^3 + 5 s^2 + 17 s + 13)`.

```
[Zeros, poles and gain] system ──▶ system [Root locus]
```

### 2. With a zero

Zero `-1`, poles `-1±2j`, `k = 2`: the system is `(2 s + 2) / (s^2 + 2 s + 5)`.

### 3. Discrete

Zero `0,5`, pole `0,8`, `Ts = 0,1`, `k = 1`: `(z − 0.5) / (z − 0.8)`.

## Errors

| Message | When |
|---|---|
| I poli: -2+3j non ha il suo coniugato (un sistema reale ha le radici complesse in coppie) ("… has no conjugate (a real system has complex roots in pairs)") | A complex root has no partner `-2-3j`. For the zeros: "Gli zeri: …". |
| I poli: «…» non è un numero (complesso: -2+3j) ("… is not a number") | An element of the list cannot be read as a number. For the zeros: "Gli zeri: …". |
| I poli: c'è un valore che non è un numero ("there is a value that is not a number") | A list has a non-numeric element. |
| Il guadagno non è un numero ("The gain is not a number") | **Gain** is not a number. |
| Il sistema ha coefficienti che non sono numeri ("The system has coefficients that are not numbers") | A resulting coefficient is not finite. |
| Il tempo di campionamento deve essere 0 (continuo) o positivo ("The sampling time must be 0 (continuous) or positive") | **Ts** is negative. |
| Il ritardo deve essere positivo o zero ("The delay must be positive or zero") | **Delay** is negative. |

## See also

- [Transfer function](ctl.tf) and [State space](ctl.ss), the other ways to define a system
- [Poles and zeros](ctl.poles) to read the poles and zeros of any system
- [Root locus](ctl.rlocus) to see how the poles move
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
