# Array pattern (beamforming)

`sig.arrayPattern` · Signals · [Signals](logicstudio-signals) · version 1

Computes the **radiation pattern** of a linear array of antennas or microphones (N elements in a row, equally spaced): how much power arrives from each direction, with the beam pointed where you want. It gives the curve for the [Polar chart](cart.polar), the **−3 dB beam width** and the **highest side lobe**.

## Inputs

| Port | Type | Description |
|---|---|---|
| **steering angle (°)** (`steer`) | number | Where to point the beam, from −90° to 90° (0° is in front of the array). When it is not linked the **Steering angle** setting is used. The block waits if it is linked but nothing has arrived yet. |
| **weights (empty: the taper)** (`weights`) | list | The weights (amplitudes) of the single elements, 2 to 256 numbers. If present, it **replaces** the **Taper** and also the number **Elements** (there are as many elements as weights). Hidden by default: show it with the eye in Properties. |

## Outputs

| Port | Type | Description |
|---|---|---|
| **pattern (for the Polar chart)** (`pattern`) | object | The pattern: `{ kind: 'pattern', angle, db, zero: 'top', direction: 'cw', elements, spacing, steer }`. `angle` are the angles in degrees, from −180° to 180° (one step like **Angle step**), and `db` the level in dB of each angle relative to the maximum (0 dB at the centre of the beam). `zero: 'top'` and `direction: 'cw'` tell the chart that 0° is at the top and the angles grow clockwise (the antenna habit). Link it to the [Polar chart](cart.polar), which reads `zero`, `direction` and that the values are in dB by itself. |
| **−3 dB width (°)** (`beamwidth`) | number | The opening of the main beam at half power (−3 dB), in degrees, computed in the front half (−90° to 90°). `null` if the beam reaches the edge (±90°). |
| **highest side lobe (dB)** (`sidelobe`) | number | The highest of the side lobes in front of the array, in dB relative to the main lobe (a negative number: −13 dB is a lobe 13 dB lower). Near 0 if there are grating lobes (the spacing is more than half a wavelength, see below); `null` if there are none (for example with 2 elements). |
| **weights** (`weights`) | list | The weights used, one per element (rounded to 12 significant digits). Hidden by default: show it with the eye in Properties. |
| **Exception** (`error`) | object | The error of the block, with one of the messages of the **Errors** section. Hidden by default: show it with the eye in Properties. |

## Settings

| Setting | Values | Default | What it does |
|---|---|---|---|
| **Elements (N)** (`elements`) | integer from 2 to 256 | 8 | How many elements the array has. It does not count if the **weights** input is linked. |
| **Spacing (wavelengths, d/λ)** (`spacing`) | number from 0.05 to 10 | 0.5 | The distance between two neighbouring elements, in wavelengths. Half a wavelength (0.5) is the classic value. |
| **Steering angle (°, when steer is not linked)** (`steer`) | number from −90 to 90 | 0 | Where to point the beam (from 0°, in front, to ±90°, along the array). |
| **Taper (weights of the elements)** (`taper`) | Uniform (none) / Hann / Hamming / Blackman / Kaiser / Dolph–Chebyshev (side lobes all at one level) | Uniform (none) | How to weight the elements: a taper (window) lowers the side lobes and widens the beam. |
| **Kaiser β** (`beta`) | from 0 to 50 | 8.6 | Shown only with **Kaiser**. |
| **Side lobes (dB below the main one)** (`sll`) | from 10 to 120 | 30 | Shown only with **Dolph–Chebyshev**: how many dB below the main lobe all the side lobes are. |
| **Element** (`element`) | Isotropic (the same all round) / Cosine (front only) | Isotropic | The pattern of the single element, multiplied by that of the array. **Cosine** is `cos θ` in front and 0 behind. |
| **Angle step** (`step`) | from 0.05 to 5 (degrees) | 0.5 | Every how many degrees a point of the curve (0.5 gives 721 points). |
| **Lowest dB** (`floor`) | from −300 to −10 | −100 | Levels below this value are brought up to it (to avoid −∞ in the nulls). |

## How it works

The block waits until all the linked inputs have a value; with nothing linked it computes once when the schema starts, with the settings.

- Angles are measured **from the direction in front** of the array (0° = in front, ±90° = along the row). The steering goes from −90° to 90°.
- The pattern is `|Σ wₙ · e^(j·2π·d/λ·(n − centre)·(sin θ − sin θ₀))|`, normalised to its maximum and in dB (20·log₁₀), where `wₙ` are the weights, `d/λ` the spacing and `θ₀` the steering angle.
- An isotropic array does not tell front from back: the curve is symmetric (the mirror). That is why **width** and **side lobe** are measured only in the front half, from −90° to 90°. With the **Cosine** element nothing arrives from behind.
- The **taper** weights the elements: the windows are symmetric, and those that end at zero at the edges (Hann, Blackman) in effect leave out the two end elements. **Dolph–Chebyshev** puts all the side lobes at the same **Side lobes** level (30 dB gives exactly −30 dB) with the narrowest beam possible for that level.
- **−3 dB width**: the angle between the two −3 dB points of the main lobe, interpolated between the points of the curve.
- **Highest side lobe**: the highest local maximum outside the main lobe (between its first two nulls), in front of the array, in dB.
- If the **spacing is more than half a wavelength**, **grating lobes** appear: other lobes as high as the main one, pointing in wrong directions. In that case the side lobe is about 0 dB. With a spacing of one wavelength (or with the steering at ±90°) the beam reaches the edge and the width is `null`.
- The beam widens when pointed to the side: with 8 elements at half a wavelength the width is 12.8° at 0° and 28.8° at 60°.

## Examples

### 1. Eight elements at half a wavelength

The default settings (8 elements, 0.5, steering 0°, uniform):

```
[Array pattern (beamforming)] pattern ──▶ data [Polar chart]
```

**−3 dB width** is `12.77` degrees and **highest side lobe** `−12.8` dB. In the [Polar chart](cart.polar) the beam points up; to see only the front half choose **Angles shown: Front half**.

### 2. A beam pointed to the side

**Steering angle** 30°: the beam is at 30° and the width is `14.8` degrees; the side lobes stay at −12.8 dB.

```
[Constant · Variable: 30] ──▶ steering angle [Array pattern (beamforming)] pattern ──▶ data [Polar chart]
```

### 3. Lowering the side lobes

With 8 elements and half a wavelength:

| Taper | −3 dB width | Highest side lobe |
|---|---|---|
| Uniform | 12.8° | −12.8 dB |
| Hamming | 20.4° | −33.6 dB |
| Dolph–Chebyshev 30 dB | 16.4° | −30.0 dB |
| Dolph–Chebyshev 40 dB | 18.1° | −40.0 dB |

Lower side lobes cost a wider beam; Dolph–Chebyshev is the best compromise for a given level.

### 4. Weights chosen by hand

Link the list `[1, 1, 1, 1]` to the **weights** input: the array has 4 elements (whatever **Elements** says), the width is `26.3` degrees and the side lobe `−11.3` dB.

### 5. Grating lobes

**Spacing** 1.5: the highest side lobe is about `0` dB, that is there are lobes as high as the main one (at about ±42°).

## Errors

| Message | When |
|---|---|
| Elementi: da 2 a 256 ("Elements: from 2 to 256") | **Elements** is not an integer between 2 and 256. |
| Distanza: più di 0 e al massimo 10 lunghezze d'onda ("Spacing: more than 0 and at most 10 wavelengths") | **Spacing** is not between 0 (excluded) and 10. |
| Angolo di puntamento: da −90° a 90° ("Steering angle: from −90° to 90°") | The steering (input or setting) is not between −90 and 90. |
| I pesi: il valore N non è un numero ("The weights: value N is not a number") | Weight N (from 1) is not a number. |
| Pesi: al massimo 256 elementi ("Weights: at most 256 items") | More than 256 weights. |
| Pesi: servono almeno 2 elementi ("Weights: at least 2 items are needed") | Fewer than 2 weights. |
| Passo dell'angolo: da 0,05° a 5° ("Angle step: from 0.05° to 5°") | **Angle step** is outside 0.05 … 5. |

## See also

- [Polar chart](cart.polar) to draw the pattern
- [Window (scipy.signal.get_window)](sig.window) for the Hann, Hamming, Blackman and Kaiser windows
- [FFT (np.fft.fft)](sig.fft) for the spectrum: the same windows lower the side lobes there too
- [Signals](logicstudio-signals), all the blocks of the package
- [How a block works](ide/blocks)
