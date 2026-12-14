# Root locus

`ctl.rlocus` · Automatic control · [Automatic control](logicstudio-control) · version 1

Shows **how the closed-loop poles move** as the gain `k` grows from 0 towards infinity. Given the open-loop system `G(s)`, it follows the roots of `1 + k·G(s) = 0`: they start at the poles of `G` (for `k = 0`) and end on the zeros (or go to infinity). The result is drawn with the [Root locus](ctlc.rlocus) chart. If a gain `k` is given, the block also gives the closed-loop poles at that gain.

## Inputs

| Port | Type | Description |
|---|---|---|
| **system** (`system`) | object | The open-loop system `G(s)` (a model block or a connection). A plain number is a static gain. If an empty value arrives, the block sends nothing. |
| **gain k** (`k`) | number | A gain `k` (0 or more) whose poles you want. Hidden by default: show it with the eye in Properties. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **locus** (`locus`) | object | `{ kind: 'locus', branches, gains, poles, zeros, Ts }`. `branches` is a list of **branches**, one for each pole of `G`; each branch is the list of the points `{ re, im }` of that root, one for each value of `gains`. `gains` are the values of `k` (the first is always 0, then they grow). `poles` and `zeros` are the poles and zeros of `G`; `Ts` the sampling time. It links to the [Root locus](ctlc.rlocus) chart. |
| **closed-loop poles at k** (`poles`) | list | Only if `k` has a value: the closed-loop poles at that gain, as a list of `{ re, im }` (12 significant digits). Hidden by default. |
| **stable at k** (`stable`) | yes/no | Only if `k` has a value: `true` if all those poles are stable (real part below 0 in continuous time, modulus below 1 in discrete time, with no tolerance). Hidden by default. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Largest gain** (`kmax`) | 0 or more | 0 | The highest value of `k` in the locus. With 0 it is chosen automatically. |
| **Points** (`points`) | 20 to 2000 | 300 | How many values of `k` to compute. A value outside the range is brought into it. |

## How it works

- For each `k` the roots of `den + k·num` are computed and assigned to the branches **continuously** with the previous points (the closest pairs first). A branch that vanishes (the root goes to infinity) may have `NaN` in the remaining points.
- The `gains` are `0` and then `points` **logarithmic** values from `kmax·10⁻⁶` to `kmax`. Where a root jumps by more than 3 % of the «size» of the map between two points, intermediate points are added (up to 12 bisections per step, at most 6000 extra points): that is why `gains` usually has **more** values than `points` (with 300 points, 485 for the example below). The size is the largest distance of a pole or zero from the origin, but at least 1.
- **Automatic `kmax`.** A far point `s₀ = R·(−0.7 + 0.7j)` is taken, with `R = 5 × size`, and `kmax = 10·|den(s₀)| / |num(s₀)|`: the gain at which, far from the origin, `|k·G| = 1`, times 10. If the result is not a positive number, `kmax = 1000`.
- A **delay** in the system is replaced by a Padé approximant of order **3** (fixed).
- **The `k` port.** The locus is recomputed every time the system (or a setting) changes. When the block is triggered **only by the `k` port**, the locus is **not recomputed**: only `poles` and `stable` come out. So a slider linked to `k` is fast and the chart does not redraw the locus. With `k` linked and a new system, all three outputs come out.

## A bit of theory

With negative feedback and a gain `k` on the forward path, the closed-loop poles are the roots of `1 + k·G(s) = 0`, that is `den(s) + k·num(s) = 0`. The **root locus** (`rlocus` in MATLAB) is the set of these roots for `k ≥ 0`. Useful rules:

- there are as many branches as poles (`n`); `m` of them end on the zeros, the other `n − m` go to infinity along **asymptotes** with angles `(2q+1)·180°/(n − m)`, starting from the point `σ = (Σpoles − Σzeros)/(n − m)` on the real axis;
- on the real axis the locus occupies the stretches with an **odd** number of poles and zeros to the right;
- the branches leave the real axis at the **breakaway** points, where `dk/ds = 0`;
- instability begins where the locus crosses the imaginary axis: the critical gain is read there.

The locus shows at a glance how damping and speed of the response change with the gain.

## Examples

### 1. Three poles: `1/(s(s+2)(s+4))`

```
[Transfer function] system ──▶ system [Root locus] locus ──▶ locus (Root locus) [Root locus (chart)]
```

The locus has 3 branches starting at `0`, `−2` and `−4` (the `poles` of the locus). With automatic `kmax` (about `62810`) and 300 points, `gains` has 485 values. The asymptotes start at `σ = −2` with angles ±60° and 180°. The two branches that start at `0` and `−2` leave the real axis at `s ≈ −0.845` (with `k ≈ 3.08`) and head to the right; they cross the imaginary axis at `k = 48`. You can see the crossing from the `k` port:

| `k` | closed-loop poles | `stable` |
|---|---|---|
| 10 | `−4.761`, `−0.6196 ± 1.3102j` | `true` |
| 48 | `−6`, `0 ± 2.828j` | `false` (two poles on the imaginary axis) |
| 100 | `−6.929`, `0.4643 ± 3.7706j` | `false` |

For `k = 48` the closed-loop denominator is `s³ + 6s² + 8s + 48`, with roots `−6` and `±j√8 = ±2.83j`: the critical gain is `k = 6 × 8` (Routh criterion).

### 2. Choosing `k` on the chart

The [Root locus](ctlc.rlocus) chart has a **picked gain k** output: click a point of the locus and that port sends its `k`. Linked to the `k` port of the block, it gives the poles of that closed loop without recomputing the locus.

```
[Root locus (chart)] picked gain k ──▶ gain k [Root locus] closed-loop poles at k ──▶ value [Value]
```

### 3. A slider for `k`

A slider (see [Slider](ui.slider)) linked both to the `k` port of the block and to the **gain k (its poles are marked)** port of the chart: the chart marks with a square the poles at that gain and the block sends `poles` and `stable`.

## Errors

| Message | When |
|---|---|
| Il luogo delle radici vuole un sistema proprio ("The root locus needs a proper system") | The numerator has a higher degree than the denominator (only checked when the locus is recomputed). |
| k non è un numero ("k is not a number") | The value of `k` is not a number. |
| Il sistema deve essere un sistema (da un blocco Funzione di trasferimento, Zeri e poli o Spazio degli stati) ("The system must be a system") | The input is not a system. |
| Il sistema ha coefficienti che non sono numeri ("The system has coefficients that are not numbers") | `num` or `den` contain a non-numeric value. |
| Il denominatore è zero ("The denominator is zero") | The denominator of the system is the zero polynomial. |

## See also

- [Root locus](ctlc.rlocus), the chart that draws the locus
- [Poles and zeros](ctl.poles) for the poles and zeros of a system
- [Feedback](ctl.feedback) to really close the loop with a gain
- [Stability margins](ctl.margins) for the same question in the frequency domain
- [Transfer function](ctl.tf), [Zeros, poles and gain](ctl.zpk) to build the system
- [Automatic control](logicstudio-control), all the blocks of the package
- [How a block works](ide/blocks)
