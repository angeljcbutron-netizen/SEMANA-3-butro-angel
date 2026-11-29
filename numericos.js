'use strict';

const N = {
	rk(f, y0, T, n, order) {
		const h = T / n;
		let y = [...y0];
		const rows = [{ t: 0, y: [...y] }];
		for (let i = 0; i < n; i++) {
			const t = i * h;
			const k1 = f(t, y);
			const add = (a, k, z) => a.map((v, j) => v + z * k[j]);
			const k2 = f(t + h / 2, add(y, k1, h / 2));
			let dy;
			if (order === 2) {
				dy = k2;
			} else {
				const k3 = f(t + h / 2, add(y, k2, h / 2));
				const k4 = f(t + h, add(y, k3, h));
				dy = k1.map((v, j) => (v + 2 * k2[j] + 2 * k3[j] + k4[j]) / 6);
			}
			y = add(y, dy, h);
			rows.push({ t: (i + 1) * h, y: [...y] });
		}
		return rows;
	},

	trap(y, h) {
		return h * (y.reduce((a, b) => a + b, 0) - (y[0] + y.at(-1)) / 2);
	},

	simpson(y, h) {
		const n = y.length - 1;
		if (n % 2) throw Error('Simpson 1/3 requiere subintervalos pares');
		let s = y[0] + y[n];
		for (let i = 1; i < n; i++) {
			s += (i % 2 ? 4 : 2) * y[i];
		}
		return s * h / 3;
	},

	romberg(f, a, b, levels = 5) {
		const R = [];
		for (let k = 0; k < levels; k++) {
			const n = 2 ** k;
			const h = (b - a) / n;
			let s = (f(a) + f(b)) / 2;
			for (let j = 1; j < n; j++) {
				s += f(a + j * h);
			}
			const row = [s * h];
			for (let j = 1; j <= k; j++) {
				row[j] = row[j - 1] + (row[j - 1] - R[k - 1][j - 1]) / (4 ** j - 1);
			}
			R.push(row);
		}
		return { value: R.at(-1).at(-1), rows: R };
	},

	root(f, df, a, b, tol = 1e-9, max = 100, method = 'Bisección') {
		let fa = f(a);
		let fb = f(b);
		const hist = [];
		if (fa * fb > 0) {
			throw Error('La raíz no está encerrada: f(a) y f(b) deben tener signos opuestos');
		}
		let x = (a + b) / 2;
		let prev = x;
		for (let k = 1; k <= max; k++) {
			const fx = f(x);
			hist.push({ k, x, r: Math.abs(fx) });
			if (Math.abs(fx) < tol || Math.abs(b - a) < tol) {
				return { x, hist, converged: true };
			}
			if (method === 'Bisección') {
				if (fa * fx <= 0) {
					b = x;
					fb = fx;
				} else {
					a = x;
					fa = fx;
				}
				x = (a + b) / 2;
			} else if (method === 'Newton-Raphson') {
				const d = df(x);
				if (Math.abs(d) < 1e-14) break;
				prev = x;
				x -= fx / d;
				if (!Number.isFinite(x)) break;
			} else {
				const den = fb - fa;
				if (Math.abs(den) < 1e-15) break;
				const nx = b - fb * (b - a) / den;
				a = b;
				fa = fb;
				b = nx;
				fb = f(b);
				x = b;
			}
			if (!Number.isFinite(x) || Math.abs(x) > 1e12) break;
		}
		return { x, hist, converged: false };
	},

	lagrange(xs, ys, t) {
		let s = 0;
		for (let i = 0; i < xs.length; i++) {
			let v = ys[i];
			for (let j = 0; j < xs.length; j++) {
				if (i !== j) v *= (t - xs[j]) / (xs[i] - xs[j]);
			}
			s += v;
		}
		return s;
	},

	newtonCoeffs(xs, ys) {
		const c = [...ys];
		for (let j = 1; j < xs.length; j++) {
			for (let i = xs.length - 1; i >= j; i--) {
				c[i] = (c[i] - c[i - 1]) / (xs[i] - xs[i - j]);
			}
		}
		return c;
	},

	newton(xs, c, t) {
		let s = c.at(-1);
		for (let i = c.length - 2; i >= 0; i--) {
			s = s * (t - xs[i]) + c[i];
		}
		return s;
	},

	spline(xs, ys) {
		const n = xs.length;
		const h = xs.slice(1).map((v, i) => v - xs[i]);
		const M = Array(n).fill(0);
		const a = [];
		const b = [];
		const c = [];
		const d = [];
		for (let i = 1; i < n - 1; i++) {
			a[i] = h[i - 1];
			b[i] = 2 * (h[i - 1] + h[i]);
			c[i] = h[i];
			d[i] = 6 * ((ys[i + 1] - ys[i]) / h[i] - (ys[i] - ys[i - 1]) / h[i - 1]);
		}
		for (let i = 2; i < n - 1; i++) {
			const w = a[i] / b[i - 1];
			b[i] -= w * c[i - 1];
			d[i] -= w * d[i - 1];
		}
		for (let i = n - 2; i >= 1; i--) {
			M[i] = (d[i] - (c[i] || 0) * M[i + 1]) / b[i];
		}
		return t => {
			let i = xs.findIndex((v, j) => j < n - 1 && t >= v && t <= xs[j + 1]);
			if (i < 0) i = t < xs[0] ? 0 : n - 2;
			const z = h[i];
			const A = (xs[i + 1] - t) / z;
			const B = (t - xs[i]) / z;
			return A * ys[i] + B * ys[i + 1] +
				((A ** 3 - A) * M[i] + (B ** 3 - B) * M[i + 1]) * z * z / 6;
		};
	}
};
