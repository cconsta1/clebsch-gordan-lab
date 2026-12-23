# Coupling Angular Momenta: Clebsch–Gordan Coefficients, 3j Symbols, and How to Compute Them Exactly

**Video lesson script, about 58 minutes.**
Roughly 85% physics and math, 15% app demo (Clebsch–Gordan Lab).

- **Audience:** physics students who have met the Schrödinger equation and basic linear algebra.
- **Format:** each segment has **Say** (spoken bullets, short sentences) and **Show** (what goes on screen).
- **Units:** ħ = 1 from Segment 4 on, unless stated otherwise.
- **Convention:** Condon–Shortley phases throughout (same as Griffiths, Sakurai, Edmonds, PDG tables).

---

## Running order

| # | Segment | Start | Length |
|---|---|---|---|
| 0 | Cold open and roadmap | 0:00 | 1.5 min |
| 1 | Angular momentum in quantum mechanics | 1:30 | 5 min |
| 2 | Orbital angular momentum and spherical harmonics | 6:30 | 4 min |
| 3 | Spin | 10:30 | 4 min |
| 4 | Coupling two angular momenta | 14:30 | 7 min |
| 5 | Properties of the CG coefficients | 21:30 | 4 min |
| 6 | Wigner 3j symbols | 25:30 | 4 min |
| 7 | The Racah formula, worked by hand | 29:30 | 5 min |
| 8 | Why floating point fails | 34:30 | 3 min |
| 9 | Exact evaluation by prime factorisation | 37:30 | 7 min |
| 10 | Physics applications | 44:30 | 3 min |
| 11 | App demo | 47:30 | 9 min |
| 12 | Recap and outro | 56:30 | 1.5 min |

---

## 0. Cold open and roadmap (0:00, 1.5 min)

**Say**

- An electron in hydrogen has orbital angular momentum and spin.
- A nucleus has many nucleons, each with its own angular momentum.
- Nature only cares about the total.
- So how do we add two angular momenta?
- The answer is a table of numbers: the Clebsch–Gordan coefficients.
- Today we derive them, understand them, and compute them exactly, even for huge j.
- At the end I'll show a free web app that does all of it.

**Show**

- Title card.
- A quick flash of a textbook CG table next to the app's table.

**Roadmap (on screen)**

1. Angular momentum algebra.
2. Spherical harmonics and spin.
3. Coupling, and the CG coefficients.
4. 3j symbols.
5. The Racah formula.
6. Why computers get it wrong, and how to get it exactly right.
7. Applications, then the demo.

---

## 1. Angular momentum in quantum mechanics (1:30, 5 min)

**Say**

- Angular momentum is defined by its commutation relations.
- Not by $\mathbf r \times \mathbf p$. That's one example.
- Any three operators obeying these relations are an angular momentum.

**Show**

$$
[J_x, J_y] = i\hbar J_z,\qquad [J_y, J_z] = i\hbar J_x,\qquad [J_z, J_x] = i\hbar J_y
$$

$$
[J_i, J_j] = i\hbar\,\varepsilon_{ijk} J_k
$$

**Say**

- The components don't commute with each other.
- So we can't know $J_x$, $J_y$ and $J_z$ all at once.
- But the total $J^2 = J_x^2 + J_y^2 + J_z^2$ commutes with every component.
- So we pick $J^2$ and $J_z$ as our compatible pair.

**Show**

$$
[J^2, J_z] = 0
$$

$$
J^2 |j\,m\rangle = \hbar^2\, j(j+1)\, |j\,m\rangle,\qquad
J_z |j\,m\rangle = \hbar\, m\, |j\,m\rangle
$$

**Say**

- Now the key tool: ladder operators.

**Show**

$$
J_\pm = J_x \pm i J_y,\qquad [J_z, J_\pm] = \pm\hbar J_\pm,\qquad [J^2, J_\pm] = 0
$$

**Say**

- $J_+$ raises $m$ by one. $J_-$ lowers it by one.
- They don't change $j$.
- We can find the size of the step.

**Show (derivation)**

$$
J_\mp J_\pm = J^2 - J_z^2 \mp \hbar J_z
$$

$$
\big\| J_\pm |j\,m\rangle \big\|^2
= \langle j\,m| J_\mp J_\pm |j\,m\rangle
= \hbar^2\,[\,j(j+1) - m(m\pm 1)\,]
$$

$$
\boxed{\,J_\pm |j\,m\rangle = \hbar\sqrt{(j \mp m)(j \pm m + 1)}\;|j\,m\pm1\rangle\,}
$$

**Say**

- Choosing this square root to be real and positive is the **Condon–Shortley convention**.
- Remember it. It fixes every sign later.
- The ladder must stop at both ends.
- At the top, $J_+|j\,j\rangle = 0$. At the bottom, $J_-|j\,{-j}\rangle = 0$.
- So $m$ runs from $-j$ to $+j$ in integer steps.
- That means $2j$ is a whole number.
- So $j$ is an integer or a half-integer. Only those two options.

**Show**

$$
m = -j,\,-j+1,\,\dots,\,j-1,\,j \qquad (2j+1 \text{ states}),\qquad j \in \{0, \tfrac12, 1, \tfrac32, 2, \dots\}
$$

**Example (on screen)**

- For $j = 1$: states $|1\,1\rangle, |1\,0\rangle, |1\,{-1}\rangle$.
- $J_-|1\,1\rangle = \hbar\sqrt{(1+1)(1-1+1)}\,|1\,0\rangle = \sqrt2\,\hbar\,|1\,0\rangle$.

---

## 2. Orbital angular momentum and spherical harmonics (6:30, 4 min)

**Say**

- The first example: $\mathbf L = \mathbf r \times \mathbf p$.
- In spherical coordinates, $L_z$ is just a derivative in $\varphi$.

**Show**

$$
L_z = -i\hbar\,\frac{\partial}{\partial\varphi},\qquad
L^2 = -\hbar^2\left[\frac{1}{\sin\theta}\frac{\partial}{\partial\theta}\Big(\sin\theta\,\frac{\partial}{\partial\theta}\Big) + \frac{1}{\sin^2\theta}\frac{\partial^2}{\partial\varphi^2}\right]
$$

**Say**

- The eigenfunctions are the spherical harmonics $Y_\ell^m(\theta, \varphi)$.
- The $\varphi$ part is $e^{im\varphi}$.
- Going once around must give back the same function.
- So $m$ is an integer. Therefore $\ell$ is an integer.
- Orbital angular momentum never gives half-integers.

**Show**

$$
Y_\ell^m(\theta, \varphi) \propto P_\ell^m(\cos\theta)\, e^{im\varphi},\qquad e^{im(\varphi+2\pi)} = e^{im\varphi} \Rightarrow m \in \mathbb Z
$$

**Show (the first few, Condon–Shortley signs)**

$$
Y_0^0 = \frac{1}{\sqrt{4\pi}}
$$

$$
Y_1^0 = \sqrt{\frac{3}{4\pi}}\cos\theta,\qquad
Y_1^{\pm1} = \mp\sqrt{\frac{3}{8\pi}}\,\sin\theta\, e^{\pm i\varphi}
$$

**Say**

- Notice the minus sign on $Y_1^{+1}$.
- That minus sign is exactly the Condon–Shortley phase.
- Two more facts we'll need.
- They are orthonormal on the sphere.
- And they have definite parity under $\mathbf r \to -\mathbf r$.

**Show**

$$
\int Y_\ell^{m*}\, Y_{\ell'}^{m'}\, d\Omega = \delta_{\ell\ell'}\,\delta_{mm'}
$$

$$
Y_\ell^m(-\hat{\mathbf r}) = (-1)^\ell\, Y_\ell^m(\hat{\mathbf r})
$$

**Say**

- Keep parity in mind. It explains a strange zero in Segment 5.

---

## 3. Spin (10:30, 4 min)

**Say**

- Stern–Gerlach, 1922: silver atoms split into **two** beams.
- Two beams means $2j + 1 = 2$, so $j = \tfrac12$.
- No orbital state can do that. This is intrinsic angular momentum: **spin**.
- Spin has no $\varphi$ wavefunction, so nothing forbids half-integers.

**Show: spin ½ as matrices**

$$
\mathbf S = \frac{\hbar}{2}\boldsymbol\sigma,\qquad
\sigma_x = \begin{pmatrix}0&1\\1&0\end{pmatrix},\;
\sigma_y = \begin{pmatrix}0&-i\\i&0\end{pmatrix},\;
\sigma_z = \begin{pmatrix}1&0\\0&-1\end{pmatrix}
$$

$$
|{\uparrow}\rangle = |\tfrac12\,\tfrac12\rangle = \begin{pmatrix}1\\0\end{pmatrix},\qquad
|{\downarrow}\rangle = |\tfrac12\,{-\tfrac12}\rangle = \begin{pmatrix}0\\1\end{pmatrix}
$$

$$
S_+ = \hbar\begin{pmatrix}0&1\\0&0\end{pmatrix},\qquad S_- = \hbar\begin{pmatrix}0&0\\1&0\end{pmatrix}
$$

**Say**

- Check: $S^2 = \tfrac34\hbar^2 = \hbar^2\,\tfrac12(\tfrac12+1)$. It works.
- Check the ladder formula: $S_+|{\downarrow}\rangle = \hbar\sqrt{(\tfrac12+\tfrac12)(\tfrac12-\tfrac12+1)}\,|{\uparrow}\rangle = \hbar|{\uparrow}\rangle$. It matches.
- One famous oddity: rotate a spin ½ by 360°.

**Show**

$$
e^{-i\,2\pi S_z/\hbar} = e^{-i\pi\sigma_z} = -\mathbb 1
$$

**Say**

- A full turn gives a minus sign. You need 720° to come back.
- Other spins: protons and neutrons have spin ½, the photon has spin 1, the deuteron spin 1.
- Also isospin: proton and neutron as "up" and "down" of one nucleon. Same mathematics.

---

## 4. Coupling two angular momenta (14:30, 7 min)

**Say**

- Now two angular momenta, $\mathbf J_1$ and $\mathbf J_2$.
- They act on different parts of the system, so they commute.
- The total is their sum.

**Show**

$$
\mathbf J = \mathbf J_1 + \mathbf J_2,\qquad [J_{1i}, J_{2k}] = 0
$$

**Say**

- $\mathbf J$ obeys the angular momentum algebra too.
- There are two natural bases for the combined system.

**Show: two bases**

- **Uncoupled** $|j_1 m_1\rangle|j_2 m_2\rangle$: eigenstates of $J_1^2, J_{1z}, J_2^2, J_{2z}$.
- **Coupled** $|j_1 j_2; J\,M\rangle$: eigenstates of $J_1^2, J_2^2, J^2, J_z$.
- Both have $(2j_1+1)(2j_2+1)$ states.

**Say**

- The Clebsch–Gordan coefficients are the change-of-basis matrix.

**Show (definition)**

$$
\boxed{\;|J\,M\rangle = \sum_{m_1, m_2} \langle j_1 m_1\, j_2 m_2 | J\,M\rangle\; |j_1 m_1\rangle\,|j_2 m_2\rangle\;}
$$

**Say**

- Two rules follow immediately.
- First, $J_z = J_{1z} + J_{2z}$, so the $m$'s add.
- Second, the triangle rule: $J$ goes from $|j_1 - j_2|$ to $j_1 + j_2$ in steps of one.

**Show**

$$
\langle j_1 m_1\, j_2 m_2 | J\,M\rangle = 0 \quad\text{unless}\quad m_1 + m_2 = M
$$

$$
|j_1 - j_2| \le J \le j_1 + j_2
$$

**Say**

- Count the states to check the triangle rule.

**Show**

$$
\sum_{J = |j_1 - j_2|}^{j_1 + j_2} (2J+1) = (2j_1+1)(2j_2+1)
$$

- Example: $1 \otimes \tfrac12$: $3 \times 2 = 6 = 4 + 2$ (J = 3/2 and 1/2).
- Example: $2 \otimes 1$: $5 \times 3 = 15 = 7 + 5 + 3$ (J = 3, 2, 1).

### Worked example A: two spin-½ particles

**Say**

- Start at the top. Only one product state has $M = 1$.

**Show**

$$
|1\,1\rangle = |{\uparrow}{\uparrow}\rangle
$$

**Say**

- Apply $J_- = J_{1-} + J_{2-}$ to both sides.
- Left side: $J_-|1\,1\rangle = \sqrt{2}\,|1\,0\rangle$.
- Right side: $J_-|{\uparrow}{\uparrow}\rangle = |{\downarrow}{\uparrow}\rangle + |{\uparrow}{\downarrow}\rangle$.

**Show**

$$
|1\,0\rangle = \frac{1}{\sqrt2}\big(|{\uparrow}{\downarrow}\rangle + |{\downarrow}{\uparrow}\rangle\big),\qquad
|1\,{-1}\rangle = |{\downarrow}{\downarrow}\rangle
$$

**Say**

- One state left with $M = 0$. It must be orthogonal to $|1\,0\rangle$.
- That fixes it up to a sign.
- Condon–Shortley picks the sign: the coefficient with the largest $m_1$ is positive.

**Show**

$$
|0\,0\rangle = \frac{1}{\sqrt2}\big(|{\uparrow}{\downarrow}\rangle - |{\downarrow}{\uparrow}\rangle\big)
$$

**Say**

- The triplet is symmetric under exchange. The singlet is antisymmetric.
- Hold on to that. It matters for identical particles.

### Worked example B: $\ell = 1$ with spin ½

**Say**

- This is a p electron with its spin. Top state first.

**Show**

$$
|\tfrac32\,\tfrac32\rangle = |1\,1\rangle|{\uparrow}\rangle
$$

**Say**

- Lower once. Use the ladder formula on each piece.
- $J_-|\tfrac32\,\tfrac32\rangle = \sqrt{3}\,|\tfrac32\,\tfrac12\rangle$.
- $J_{1-}|1\,1\rangle = \sqrt2\,|1\,0\rangle$ and $J_{2-}|{\uparrow}\rangle = |{\downarrow}\rangle$.

**Show**

$$
\sqrt3\,|\tfrac32\,\tfrac12\rangle = \sqrt2\,|1\,0\rangle|{\uparrow}\rangle + |1\,1\rangle|{\downarrow}\rangle
$$

$$
|\tfrac32\,\tfrac12\rangle = \sqrt{\tfrac23}\,|1\,0\rangle|{\uparrow}\rangle + \sqrt{\tfrac13}\,|1\,1\rangle|{\downarrow}\rangle
$$

**Say**

- Now the $J = \tfrac12$ partner: orthogonal, with a positive coefficient on $m_1 = 1$.

**Show**

$$
|\tfrac12\,\tfrac12\rangle = \sqrt{\tfrac23}\,|1\,1\rangle|{\downarrow}\rangle - \sqrt{\tfrac13}\,|1\,0\rangle|{\uparrow}\rangle
$$

**Say**

- Read off the coefficients. This is the textbook table for $1 \otimes \tfrac12$.

**Show (table, M = 1/2 block)**

| $m_1$ | $m_2$ | $J = 3/2$ | $J = 1/2$ |
|---|---|---|---|
| $1$ | $-\tfrac12$ | $\sqrt{1/3}$ | $\sqrt{2/3}$ |
| $0$ | $+\tfrac12$ | $\sqrt{2/3}$ | $-\sqrt{1/3}$ |

**Say**

- This method works for any $j_1, j_2$.
- But by hand it gets long fast. We'll want a closed formula.

---

## 5. Properties of the CG coefficients (21:30, 4 min)

**Say**

- With Condon–Shortley phases, every CG coefficient is **real**.
- The table is a real orthogonal matrix. Two consequences:

**Show**

$$
\sum_{m_1, m_2} \langle j_1 m_1\, j_2 m_2 | J\,M\rangle \langle j_1 m_1\, j_2 m_2 | J'\,M'\rangle = \delta_{JJ'}\,\delta_{MM'}
$$

$$
\sum_{J, M} \langle j_1 m_1\, j_2 m_2 | J\,M\rangle \langle j_1 m_1'\, j_2 m_2' | J\,M\rangle = \delta_{m_1 m_1'}\,\delta_{m_2 m_2'}
$$

**Say**

- Check it on our table: $(\sqrt{1/3})^2 + (\sqrt{2/3})^2 = 1$.
- And the columns are orthogonal: $\sqrt{\tfrac13}\sqrt{\tfrac23} - \sqrt{\tfrac23}\sqrt{\tfrac13} = 0$.
- Two symmetry relations save half the work.

**Show**

$$
\text{Exchange:}\quad \langle j_2 m_2\, j_1 m_1 | J\,M\rangle = (-1)^{j_1 + j_2 - J}\,\langle j_1 m_1\, j_2 m_2 | J\,M\rangle
$$

$$
\text{Reflection:}\quad \langle j_1\,{-m_1}\; j_2\,{-m_2} | J\,{-M}\rangle = (-1)^{j_1 + j_2 - J}\,\langle j_1 m_1\, j_2 m_2 | J\,M\rangle
$$

**Say**

- Check exchange on the spin singlet.
- $j_1 + j_2 - J = \tfrac12 + \tfrac12 - 0 = 1$. The sign flips.
- That's why the singlet is antisymmetric.

**Say: a surprising zero**

- Some coefficients vanish even though every rule allows them.
- Famous example: $\langle 1\,0\; 1\,0 | 1\,0\rangle = 0$.
- General rule:

**Show**

$$
\langle j_1\,0\; j_2\,0 | J\,0\rangle = 0 \quad \text{when } j_1 + j_2 + J \text{ is odd}
$$

**Say**

- Why? Parity.
- Products of spherical harmonics expand in CG coefficients with all $m = 0$.
- Parity of $Y_{\ell_1} Y_{\ell_2}$ is $(-1)^{\ell_1 + \ell_2}$. It can only contain $Y_L$ with the same parity.
- So odd $\ell_1 + \ell_2 + L$ is forbidden.

**Show**

$$
Y_{\ell_1}^{m_1} Y_{\ell_2}^{m_2} = \sum_{L, M} \sqrt{\frac{(2\ell_1+1)(2\ell_2+1)}{4\pi(2L+1)}}\;
\langle \ell_1 0\, \ell_2 0 | L\,0\rangle\,\langle \ell_1 m_1\, \ell_2 m_2 | L\,M\rangle\; Y_L^M
$$

---

## 6. Wigner 3j symbols (25:30, 4 min)

**Say**

- CG coefficients treat the three angular momenta unequally.
- $J$ is special. It's the "result".
- Wigner's 3j symbol puts all three on the same footing.

**Show (definition)**

$$
\begin{pmatrix} j_1 & j_2 & j_3 \\ m_1 & m_2 & m_3 \end{pmatrix}
= \frac{(-1)^{j_1 - j_2 - m_3}}{\sqrt{2j_3+1}}\;\langle j_1 m_1\, j_2 m_2 | j_3,\,{-m_3}\rangle
$$

**Say**

- Now the rule is $m_1 + m_2 + m_3 = 0$. Symmetric.
- The inverse, which we'll use later:

**Show**

$$
\langle j_1 m_1\, j_2 m_2 | J\,M\rangle = (-1)^{j_1 - j_2 + M}\sqrt{2J+1}\begin{pmatrix} j_1 & j_2 & J \\ m_1 & m_2 & -M \end{pmatrix}
$$

**Say: the symmetries are beautiful**

- Cyclic (even) column permutations: nothing changes.
- Swap two columns (odd permutation): multiply by $(-1)^{j_1 + j_2 + j_3}$.
- Flip all $m$'s: also multiply by $(-1)^{j_1 + j_2 + j_3}$.

**Show**

$$
\begin{pmatrix} j_1 & j_2 & j_3 \\ m_1 & m_2 & m_3 \end{pmatrix}
= \begin{pmatrix} j_2 & j_3 & j_1 \\ m_2 & m_3 & m_1 \end{pmatrix}
= (-1)^{j_1+j_2+j_3}\begin{pmatrix} j_2 & j_1 & j_3 \\ m_2 & m_1 & m_3 \end{pmatrix}
$$

**Say: where 3j symbols show up**

- The Gaunt integral: three spherical harmonics integrated over the sphere.

**Show**

$$
\int Y_{\ell_1}^{m_1} Y_{\ell_2}^{m_2} Y_{\ell_3}^{m_3}\, d\Omega =
\sqrt{\frac{(2\ell_1+1)(2\ell_2+1)(2\ell_3+1)}{4\pi}}
\begin{pmatrix} \ell_1 & \ell_2 & \ell_3 \\ 0 & 0 & 0 \end{pmatrix}
\begin{pmatrix} \ell_1 & \ell_2 & \ell_3 \\ m_1 & m_2 & m_3 \end{pmatrix}
$$

**Say**

- This is the heart of every atomic transition calculation.
- The first 3j symbol gives the parity rule. The second gives the $m$ rule.
- More generally, the Wigner–Eckart theorem:

**Show**

$$
\langle j\,m | T^{k}_{q} | j'\,m'\rangle = (-1)^{j - m}
\begin{pmatrix} j & k & j' \\ -m & q & m' \end{pmatrix}\langle j \| T^{k} \| j'\rangle
$$

**Say**

- All the geometry is in the 3j symbol.
- All the physics is in one reduced number.
- Example: dipole transitions ($k = 1$) need $\Delta j = 0, \pm1$ and $\Delta m = 0, \pm1$. It comes straight from the triangle rule.

---

## 7. The Racah formula, worked by hand (29:30, 5 min)

**Say**

- Racah found a closed formula in 1942.
- No ladder operators needed. Just factorials.

**Show (CG form)**

$$
\langle j_1 m_1\, j_2 m_2 | J\,M\rangle = \delta_{m_1+m_2,\,M}\,\sqrt{A}\; S
$$

$$
A = \frac{(2J+1)\,(J+j_1-j_2)!\,(J-j_1+j_2)!\,(j_1+j_2-J)!}{(j_1+j_2+J+1)!}
\times (J+M)!\,(J-M)!\,(j_1-m_1)!\,(j_1+m_1)!\,(j_2-m_2)!\,(j_2+m_2)!
$$

$$
S = \sum_k \frac{(-1)^k}{k!\,(j_1+j_2-J-k)!\,(j_1-m_1-k)!\,(j_2+m_2-k)!\,(J-j_2+m_1+k)!\,(J-j_1-m_2+k)!}
$$

**Say**

- The sum runs over every integer $k$ where all six factorial arguments are $\ge 0$.
- Usually only a few terms.

### Example 1: $\langle 1\,1\; \tfrac12\,{-\tfrac12} | \tfrac32\,\tfrac12\rangle$

**Say**

- We already know the answer: $\sqrt{1/3}$. Let's check it.

**Show: the prefactor**

- $2J+1 = 4$
- $(J+j_1-j_2)! = 2! = 2$, $(J-j_1+j_2)! = 1! = 1$, $(j_1+j_2-J)! = 0! = 1$
- $(J+M)! = 2! = 2$, $(J-M)! = 1! = 1$
- $(j_1-m_1)! = 0! = 1$, $(j_1+m_1)! = 2! = 2$
- $(j_2-m_2)! = 1! = 1$, $(j_2+m_2)! = 0! = 1$
- $(j_1+j_2+J+1)! = 4! = 24$

$$
A = \frac{4 \cdot 2 \cdot 1 \cdot 1 \cdot 2 \cdot 1 \cdot 1 \cdot 2 \cdot 1 \cdot 1}{24} = \frac{32}{24} = \frac43
$$

**Show: the sum**

- $(j_1+j_2-J-k)! = (-k)!$ forces $k \le 0$. So only $k = 0$.

$$
S = \frac{1}{0!\,0!\,0!\,0!\,2!\,1!} = \frac12
$$

$$
\langle 1\,1\; \tfrac12\,{-\tfrac12} | \tfrac32\,\tfrac12\rangle = \sqrt{\tfrac43}\cdot\tfrac12 = \frac{1}{\sqrt3} = \sqrt{\tfrac13}\;\checkmark
$$

### Example 2: the parity zero $\langle 1\,0\; 1\,0 | 1\,0\rangle$

**Show**

$$
A = \frac{3 \cdot 1!\,1!\,1!}{4!}\cdot 1!\,1!\,1!\,1!\,1!\,1! = \frac{3}{24} = \frac18
$$

- Allowed $k$: $0$ and $1$.
- $k = 0$: $+\dfrac{1}{0!\,1!\,1!\,1!\,0!\,0!} = +1$
- $k = 1$: $-\dfrac{1}{1!\,0!\,0!\,0!\,1!\,1!} = -1$

$$
S = 1 - 1 = 0
$$

**Say**

- Every rule is satisfied, and yet the sum cancels exactly.
- Cancellation is the theme of the next segment.

---

## 8. Why floating point fails (34:30, 3 min)

**Say**

- The Racah sum alternates in sign.
- For large $j$, the terms are astronomically large.
- The answer is always between $-1$ and $1$.
- So huge terms cancel down to something small.
- A double-precision number keeps about 16 significant digits.
- Once the terms exceed the answer by $10^{16}$, nothing correct is left.

**Show: the precision experiment** $\langle j\,m\; j\,{-m} | j\,0\rangle$, $m = \lfloor j/2\rfloor$

| $j$ | exact value | naive float | absolute error |
|---|---|---|---|
| 5 | −0.320256307610174… | −0.320256307610173… | $4\times10^{-16}$ |
| 50 | −0.098151872304495… | −0.098151898… | $3\times10^{-8}$ |
| 100 | +0.011180149509847… | about −0.35 | 0.36 |
| 200 | −0.064555143448682… | about $-9\times10^{14}$ | $10^{15}$ |
| 500 | +0.028001802227761… | about $-7\times10^{58}$ | $10^{58}$ |

**Say**

- At $j = 100$ even the sign is wrong.
- At $j = 500$ the "coefficient" is $10^{58}$. It's bounded by 1!
- Fix number one: exact integer arithmetic.
- Multiply the sum by a common factor $M_c$ so each term is an integer.
- Then everything is a ratio of integers, and $C^2 = p/q$ exactly.

**Show**

$$
S = \frac{I}{M_c},\qquad I \in \mathbb Z,\qquad
C = \operatorname{sign}(I)\sqrt{\frac{p}{q}},\quad \frac{p}{q} = \frac{A\,I^2}{M_c^2}\ \text{(reduced)}
$$

**Say**

- This is exact. But it multiplies and divides enormous factorials.
- $1000!$ has 2568 digits. That's slow.
- Can we be exact and fast? Yes.

---

## 9. Exact evaluation by prime factorisation (37:30, 7 min)

**Say**

- The method is by Johansson and Forssén, SIAM J. Sci. Comput. 38 (2016), arXiv:1504.08329.
- Key observation: every coefficient has the form

**Show**

$$
\boxed{\,W = \frac{n\sqrt{s}}{q}\,}\qquad n, s, q \in \mathbb Z,\quad s \text{ square-free},\quad q > 0
$$

- Example: $-\dfrac{1}{\sqrt{10}} = \dfrac{-1\cdot\sqrt{10}}{10}$, so $n = -1$, $s = 10$, $q = 10$.

### Step 1: factorials as prime exponents

**Say**

- Write each factorial as a product of primes.
- Store only the exponents.

**Show**

$$
12! = 2^{10}\cdot 3^{5}\cdot 5^{2}\cdot 7\cdot 11 \;\longrightarrow\; (10,\,5,\,2,\,1,\,1)
$$

- Legendre's formula gives each exponent: $\displaystyle e_p(n!) = \sum_{i\ge1}\Big\lfloor \frac{n}{p^i}\Big\rfloor$
- For $p = 2$: $\lfloor 12/2\rfloor + \lfloor 12/4\rfloor + \lfloor 12/8\rfloor = 6 + 3 + 1 = 10$.

**Say**

- Multiplying numbers adds their exponent lists.
- Dividing subtracts them. Just small integers.

**Show**

$$
\frac{12!}{5!\,7!}:\quad (10,5,2,1,1) - (7,3,2,1,0) = (3,2,0,0,1) = 2^3\cdot3^2\cdot11 = 792
$$

- ($5! = 2^3\,3\,5 \to (3,1,1,0,0)$ and $7! = 2^4\,3^2\,5\,7 \to (4,2,1,1,0)$.)

### Step 2: the sum, with a common factor pulled out

**Say**

- Each term of the Racah sum becomes an exponent list.
- Take the smallest exponent of each prime over all terms.
- That's the common factor. It contains the least common denominator.
- Divide it out. What's left of every term is a whole number.
- Add those whole numbers exactly.

**Show: the paper's own example (Table I)**

| term | sign | exponents of $(2,3,5,7)$ | minus common factor | integer |
|---|---|---|---|---|
| $k=6$ | $+$ | $(1,2,1,1)$ | $(0,0,0,0)$ | $1$ |
| $k=7$ | $-$ | $(7,2,1,1)$ | $(6,0,0,0)$ | $-64$ |
| $k=8$ | $+$ | $(3,4,1,1)$ | $(2,2,0,0)$ | $36$ |
| **common factor** | | $(1,2,1,1)$ | | **sum $= -27$** |

**Say**

- $2^6 = 64$ and $2^2 3^2 = 36$. So $1 - 64 + 36 = -27$.
- Tiny integers, not thousand-digit ones.
- (That example is a 6j symbol. The same machinery handles 3j and CG.)

### Step 3: the square root without any rounding

**Say**

- Everything under the root is also an exponent list.
- Odd exponent? Move one copy of that prime into $s$.
- Now every exponent is even. Halve it. That's the exact square root.

**Show**

$$
p^{e} = p^{e-1}\cdot p \qquad (e \text{ odd; also for negative } e,\ \text{e.g. } p^{-3} = p^{-4}\cdot p)
$$

### Step 4: a full 3j example, by hand

**Show**

$$
\begin{pmatrix} \tfrac32 & \tfrac32 & 1 \\ \tfrac32 & -\tfrac12 & -1 \end{pmatrix}
$$

**Say**

- The 3j Racah formula has the same structure as the CG one:

**Show**

$$
\begin{pmatrix} j_1 & j_2 & j_3 \\ m_1 & m_2 & m_3 \end{pmatrix}
= (-1)^{j_1-j_2-m_3}\sqrt{\Delta\,\prod_i (j_i+m_i)!\,(j_i-m_i)!}\;
\sum_k \frac{(-1)^k}{k!\,(j_3-j_2+k+m_1)!\,(j_3-j_1+k-m_2)!\,(j_1+j_2-j_3-k)!\,(j_1-k-m_1)!\,(j_2-k+m_2)!}
$$

$$
\Delta(a,b,c) = \frac{(a+b-c)!\,(a-b+c)!\,(-a+b+c)!}{(a+b+c+1)!}
$$

**Show: the sum** (primes 2, 3, 5)

- Only $k = 0$ survives.
- Term $= \dfrac{1}{0!\,1!\,0!\,2!\,0!\,1!} = \dfrac12 \to (-1, 0, 0)$.
- Common factor $= (-1, 0, 0)$. Reduced term $= 1$. Sum $= 1$.

**Show: the root**

- $\Delta = \dfrac{2!\,1!\,1!}{5!} = \dfrac{1}{60}$
- $(j+m)!(j-m)!$ products: $3!\,0!\cdot 1!\,2!\cdot 0!\,2! = 24$
- Under the root: $\dfrac{24}{60} = \dfrac25 \to (1, 0, -1)$
- Odd exponents on 2 and 5: $s = 2\cdot5 = 10$. Half of the rest: $(0, 0, -1)$.

**Show: assemble**

- Half plus common factor: $(0,0,-1) + (-1,0,0) = (-1, 0, -1)$, so $q = 2\cdot5 = 10$.
- Phase: $(-1)^{j_1-j_2-m_3} = (-1)^{1} = -1$, so $n = -1$.

$$
\begin{pmatrix} \tfrac32 & \tfrac32 & 1 \\ \tfrac32 & -\tfrac12 & -1 \end{pmatrix} = -\frac{\sqrt{10}}{10} = -\frac{1}{\sqrt{10}}
$$

### Step 5: only the last step rounds

**Say**

- Up to here, everything is exact integers.
- Only $n\sqrt s/q$ is turned into a decimal at the very end.
- Three conversions, one square root, one multiply, one divide: six roundings.
- Each costs at most half a unit in the last place.

**Show**

$$
\frac{|W_{\text{computed}} - W|}{|W|} \le 6\,\epsilon = 6 \times 2^{-53} \approx 6.7\times10^{-16}
$$

**Say: how fast?** (timings in JavaScript, one coefficient)

**Show**

| $j$ | BigInt factorials | prime factorisation | speedup |
|---|---|---|---|
| 50 | 26 µs | 30 µs | 0.8× |
| 200 | 0.77 ms | 0.11 ms | 7× |
| 2000 | 390 ms | 11 ms | 36× |

**Say**

- For tiny $j$ it's a wash. For large $j$ it wins big.
- The price is memory: a table of factorial exponents.
- About 3 MB at $j = 1000$ and 10 MB at $j = 2000$.

---

## 10. Physics applications (44:30, 3 min)

### Spin–orbit coupling in hydrogen

**Say**

- Couple $\ell$ with spin ½. You get $j = \ell \pm \tfrac12$.
- The general CG result:

**Show**

$$
|\ell\,\tfrac12;\ j=\ell+\tfrac12,\ m\rangle = \sqrt{\frac{\ell+m+\frac12}{2\ell+1}}\,|m-\tfrac12\rangle|{\uparrow}\rangle + \sqrt{\frac{\ell-m+\frac12}{2\ell+1}}\,|m+\tfrac12\rangle|{\downarrow}\rangle
$$

$$
|\ell\,\tfrac12;\ j=\ell-\tfrac12,\ m\rangle = -\sqrt{\frac{\ell-m+\frac12}{2\ell+1}}\,|m-\tfrac12\rangle|{\uparrow}\rangle + \sqrt{\frac{\ell+m+\frac12}{2\ell+1}}\,|m+\tfrac12\rangle|{\downarrow}\rangle
$$

- Set $\ell = 1$, $m = \tfrac12$: you get Segment 4's result back. Check it on screen.
- This is why the 2p level splits into $2p_{3/2}$ and $2p_{1/2}$.

### Identical particles: the exchange phase

**Show**

$$
\langle j\,m_2\; j\,m_1 | J\,M\rangle = (-1)^{2j - J}\,\langle j\,m_1\; j\,m_2 | J\,M\rangle
$$

**Say**

- Two electrons in the same p shell ($\ell = 1$).
- The spatial part has symmetry $(-1)^{2\ell - L} = (-1)^L$.
- The spin part: $S = 1$ symmetric, $S = 0$ antisymmetric.
- Pauli: the total must be antisymmetric.
- So even $L$ goes with $S = 0$, and odd $L$ with $S = 1$.

**Show**

$$
p^2:\quad {}^1S,\ {}^3P,\ {}^1D \qquad\quad d^2:\quad {}^1S,\ {}^3P,\ {}^1D,\ {}^3F,\ {}^1G
$$

**Say**

- Two nucleons in a $j = \tfrac72$ shell: the same logic with isospin.
- $T = 1$ (symmetric isospin) allows $J = 0, 2, 4, 6$.
- $T = 0$ (antisymmetric isospin) allows $J = 1, 3, 5, 7$.

---

## 11. App demo (47:30, 9 min)

**Say**

- Everything so far lives in one free web app: Clebsch–Gordan Lab.
- It runs entirely in your browser. There's no server.
- It uses exact arithmetic throughout, and computes in the background so the page never freezes.

**Demo steps** (screen recording; keep the cursor slow)

1. **Calculator, CG mode** (1.5 min)
   - Type `1, 1, 1/2, -1/2, 3/2, 1/2`. Result: $\sqrt{1/3}$. "That's Example 1 from the Racah segment."
   - Under Zeros, click **parity zero**. Read the reason under the equation: the selection rules are satisfied, but the sum cancels.
   - Click **m₁ + m₂ ≠ M**. Point out the amber fields and the reason text.
   - Press the browser's Back button twice to return to $\sqrt{1/3}$. Set **Decimal places** to 60. "Every digit is correct. It's truncated, not rounded."
   - Point at the line under the result: "Computed in … by prime factorisation". That's the Johansson–Forssén method.
2. **Calculator, 3j mode** (1.5 min)
   - Switch to **Wigner 3j symbol**. The numbers carry over: same coupling, 3j notation, with $m_3 = -M$.
   - Under Values, click **(3/2 3/2 1)**. That's our hand example: $-\tfrac{1}{10}\sqrt{10}$.
   - Tick **Show the equivalent Clebsch–Gordan coefficient**: $\tfrac{1}{10}\sqrt{30}$, which is $\sqrt{3/10}$. Read out the relation.
   - Under From the paper, click **(15 30 40)**. The **As a double** value matches the paper's printed value to the last digit.
   - Under Large j, click **j = 1000**. Open the line with the digit counts of $n$, $s$ and $q$. Instant.
   - Go back to **(3/2 3/2 1)**. Click **Value (LaTeX)** in both forms, $\tfrac{n}{q}\sqrt{s}$ and $\sqrt{p/q}$, and paste them into a document.
3. **Full table** (1.5 min)
   - $j_1 = 1$, $j_2 = 1/2$: the textbook blocks. Point at the M = 1/2 block: same as our derivation.
   - Switch to **J (state expansions)**: $|\tfrac32\,\tfrac12\rangle = \sqrt{\tfrac13}\,|1\rangle|{-\tfrac12}\rangle + \sqrt{\tfrac23}\,|0\rangle|\tfrac12\rangle$. The same state as Segment 4, listed with $m_1$ descending.
   - Try $1 \otimes 1$ and find $\langle 1\,0\,1\,0|1\,0\rangle = 0$ in the table.
   - Download the LaTeX export.
4. **Precision lab** (2 min)
   - The error chart: machine ε at the bottom, the red "meaningless" band above 1.
   - Hover $j = 100$: the float has the wrong sign.
   - Scroll to **Speed of the two exact methods**. Click **Run benchmark**. Watch the two lines separate.
   - Scroll to **How prime factorisation works**: $12!$ as bars, then subtracting the $5!\,7!$ bars leaves 792.
5. **Coupling demos** (1 min)
   - Nucleons, $j = 7/2$: $T = 1 \to J$ even, $T = 0 \to J$ odd.
   - Electrons: switch to $d^2$. Read off ${}^1S, {}^3P, {}^1D, {}^3F, {}^1G$.
6. **Share and theory** (1 min)
   - Click **Copy link**. Paste the URL in a new tab: same inputs come back.
   - Toggle dark mode.
   - Scroll the Theory tab: all formulas from this video, with references.
7. **Bonus: command line** (0.5 min)
   - `node bin/wigxj.js --3j=1.5,1.5,1,1.5,-0.5,-1`
   - `node bin/wigxj.js --cg=1.5,0.5,1,0,2.5,0.5`

---

## 12. Recap and outro (56:30, 1.5 min)

**Say**

- Angular momentum is defined by its algebra. $2j$ must be a whole number.
- Orbital: integer $\ell$ only. Spin: half-integers allowed.
- Coupling two of them: CG coefficients change between two bases.
- Rules: $m$'s add, triangle rule, and a parity zero for all-$m = 0$.
- 3j symbols: the symmetric version. They're everywhere in atomic and nuclear physics.
- The Racah formula gives any coefficient in closed form.
- Floating point destroys it through cancellation.
- Prime factorisation keeps it exact and fast: $W = n\sqrt s/q$, rounding only at the end.
- Try the app. Break it with big $j$. Tell me what you find.

**Show**

- Summary card with the four boxed formulas:

$$
J_\pm|j\,m\rangle = \sqrt{(j\mp m)(j\pm m+1)}\,|j\,m\pm1\rangle
\qquad
|J\,M\rangle = \sum \langle j_1 m_1 j_2 m_2|JM\rangle\,|j_1m_1\rangle|j_2m_2\rangle
$$

$$
\langle j_1 m_1 j_2 m_2|JM\rangle = (-1)^{j_1-j_2+M}\sqrt{2J+1}\begin{pmatrix} j_1 & j_2 & J \\ m_1 & m_2 & -M\end{pmatrix}
\qquad
W = \frac{n\sqrt s}{q}
$$

---

## YouTube description (copy-paste)

**Chapters**

```
0:00 What we'll build
1:30 Angular momentum in quantum mechanics
6:30 Spherical harmonics
10:30 Spin
14:30 Coupling two angular momenta
21:30 Properties of Clebsch–Gordan coefficients
25:30 Wigner 3j symbols
29:30 The Racah formula by hand
34:30 Why floating point fails
37:30 Exact evaluation by prime factorisation
44:30 Applications: spin–orbit, p², nucleons
47:30 App demo
56:30 Recap
```

**References**

- H. T. Johansson and C. Forssén, *Fast and accurate evaluation of Wigner 3j, 6j, and 9j symbols using prime factorisation and multi-word integer arithmetic*, SIAM J. Sci. Comput. 38 (2016) A376, arXiv:1504.08329.
- G. Racah, *Theory of Complex Spectra II*, Phys. Rev. 62 (1942) 438.
- A. R. Edmonds, *Angular Momentum in Quantum Mechanics*, Princeton University Press (1957).
- D. J. Griffiths, *Introduction to Quantum Mechanics*, chapter on angular momentum.
- J. J. Sakurai, *Modern Quantum Mechanics*, chapter 3.
